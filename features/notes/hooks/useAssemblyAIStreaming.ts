'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface TurnEvent {
  type: 'Turn';
  turn_order: number;
  end_of_turn: boolean;
  transcript: string;
  words?: Array<{ text: string; start: number; end: number; confidence: number }>;
}

type AaiMessage =
  | { type: 'Begin'; id: string; expires_at: string }
  | { type: 'SpeechStarted'; timestamp: number; confidence: number }
  | TurnEvent
  | { type: 'Termination'; audio_duration_seconds: number; session_duration_seconds: number }
  | { type: string }; // catch-all for unknown messages

// ─── Hook ──────────────────────────────────────────────────────────────────────

/**
 * useAssemblyAIStreaming
 *
 * Manages the full AssemblyAI Universal Streaming lifecycle:
 * - Fetches a server-minted temp token (API key stays on server)
 * - Opens an AudioWorklet to capture PCM16 mono at 16 kHz
 * - Streams audio to AssemblyAI via WebSocket
 * - Fires partial updates as `livePreview` (not inserted into editor)
 * - Inserts finalized transcript turns directly into the Tiptap editor
 * - Triggers save after each insertion
 * - Gracefully terminates the session on stopRecording()
 */
export function useAssemblyAIStreaming(
  saveFn: (content: string) => void
) {
  const [isRecording, setIsRecording] = useState(false);
  const [livePreview, setLivePreview] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Refs so callbacks always see the latest values without re-creating effects
  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const saveFnRef = useRef(saveFn);

  // Keep saveFn ref fresh
  useEffect(() => {
    saveFnRef.current = saveFn;
  }, [saveFn]);

  // ── Cleanup helper ─────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    // Stop worklet and source
    workletRef.current?.disconnect();
    workletRef.current = null;
    sourceRef.current?.disconnect();
    sourceRef.current = null;

    // Stop mic tracks
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    // Close AudioContext
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  }, []);

  // ── Stop recording (exported) ──────────────────────────────────────────────
  const stopRecording = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      // Graceful termination — required to avoid billable abandoned sessions
      wsRef.current.send(JSON.stringify({ type: 'Terminate' }));
    }
    wsRef.current?.close();
    wsRef.current = null;

    cleanup();
    setIsRecording(false);
    setLivePreview('');
  }, [cleanup]);

  // ── Start recording ────────────────────────────────────────────────────────
  const startRecording = useCallback(
    async (editor: Editor) => {
      if (isRecording) return;
      setError(null);
      editorRef.current = editor;

      // 1. Create AudioContext synchronously inside the user click handler
      // to bind its initialization directly to the user gesture.
      let audioCtx: AudioContext;
      try {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
          sampleRate: 16000,
        });
        audioCtxRef.current = audioCtx;
      } catch (err) {
        console.error('[AAI streaming] Failed to create AudioContext:', err);
        setError('Could not initialize audio system.');
        return;
      }

      try {
        // 2. Fetch a short-lived token from our server (never expose API key)
        const tokenRes = await fetch('/api/assemblyai/token');
        if (!tokenRes.ok) {
          const body = (await tokenRes.json()) as { error?: string };
          throw new Error(body.error ?? `Token fetch failed: ${tokenRes.status}`);
        }
        const { token } = (await tokenRes.json()) as { token: string };

        // 3. Request mic permission
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        streamRef.current = stream;

        // 4. Ensure AudioContext is resumed
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }

        // 5. Load the AudioWorklet processor (served from /public)
        await audioCtx.audioWorklet.addModule('/worklets/pcm-processor.js');

        // 6. Wire up mic → worklet BEFORE opening WebSocket.
        // This avoids constructing the AudioWorkletNode inside the async ws.onopen callback,
        // which runs outside the user-gesture activation context and throws.
        const source = audioCtx.createMediaStreamSource(stream);
        sourceRef.current = source;

        const worklet = new AudioWorkletNode(audioCtx, 'pcm-processor');
        workletRef.current = worklet;

        // Worklet posts Int16 PCM chunks; we forward them as binary WS frames
        worklet.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(e.data);
          }
        };

        source.connect(worklet);
        worklet.connect(audioCtx.destination); // required for worklet to run

        // 7. Open WebSocket — token passed as query param (no Auth header in browser)
        const wsUrl =
          `wss://streaming.assemblyai.com/v3/ws` +
          `?sample_rate=16000` +
          `&encoding=pcm_s16le` +
          `&speech_model=universal-streaming-english` +
          `&token=${encodeURIComponent(token)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;
        ws.binaryType = 'arraybuffer';

        ws.onopen = () => {
          setIsRecording(true);
        };

        ws.onmessage = (evt) => {
          let msg: AaiMessage;
          try {
            msg = JSON.parse(evt.data as string) as AaiMessage;
          } catch {
            return;
          }

          if (msg.type !== 'Turn') return;
          const turn = msg as TurnEvent;

          if (!turn.end_of_turn) {
            // Partial — show as live preview only, never insert into doc
            setLivePreview(turn.transcript);
            return;
          }

          // Finalized turn — insert into editor
          const transcript = turn.transcript.trim();
          if (!transcript) return;

          setLivePreview('');

          const ed = editorRef.current;
          if (!ed) return;

          // Insert at current cursor position, or append to end
          const { from } = ed.state.selection;
          const insertPos =
            typeof from === 'number' ? from : ed.state.doc.content.size;

          ed.chain()
            .focus()
            .insertContentAt(insertPos, transcript + ' ')
            .run();

          // Trigger auto-save with the updated doc
          const json = JSON.stringify(ed.getJSON());
          saveFnRef.current(json);
        };

        ws.onerror = (e) => {
          console.error('[AAI streaming] WebSocket error', e);
          setError('WebSocket error — check console for details.');
          stopRecording();
        };

        ws.onclose = (e) => {
          // Codes 1000/1001 are normal closure; anything else is unexpected
          if (e.code !== 1000 && e.code !== 1001 && e.code !== 1005) {
            const knownCodes: Record<number, string> = {
              1008: 'Unauthorized — check your API key.',
              3005: 'Session cancelled by server.',
              3006: 'Invalid message sent to AssemblyAI.',
              3007: 'Audio chunk size out of range (50–1000 ms).',
              3008: 'Session expired (3-hour cap).',
              3009: 'Too many concurrent sessions.',
            };
            const msg = knownCodes[e.code] ?? `Connection closed (code ${e.code})`;
            setError(msg);
          }
          cleanup();
          setIsRecording(false);
          setLivePreview('');
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error starting recording.';
        console.error('[AAI streaming] start error:', err);
        setError(msg);
        cleanup();
        setIsRecording(false);
      }
    },
    [isRecording, cleanup, stopRecording]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'Terminate' }));
        wsRef.current.close();
      }
      cleanup();
    };
  }, [cleanup]);

  return { isRecording, livePreview, error, startRecording, stopRecording };
}
