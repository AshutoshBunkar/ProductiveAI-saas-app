"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "idle" | "connecting" | "listening" | "finishing";

export function useDictation(target?: string | number | null) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [livePreview, preview] = useState("");
  const [error, setError] = useState("");
  const active = useRef<((discard: boolean) => void) | null>(null);
  const stopRecording = useCallback(() => active.current?.(false), []);
  useEffect(() => () => active.current?.(true), [target]);

  const startRecording = useCallback(async (onText: (text: string) => void) => {
    if (active.current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError("Microphone input needs a supported browser on HTTPS or localhost.");
      return;
    }
    const controller = new AbortController();
    let audio: AudioContext | undefined;
    let stream: MediaStream | undefined;
    let socket: WebSocket | undefined;
    let node: AudioWorkletNode | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let listening = false;
    let finishing = false;
    let partial = "";
    const turns = new Set<number>();

    function releaseMic() {
      if (node) {
        node.port.onmessage = null;
        node.disconnect();
      }
      stream?.getTracks().forEach(track => track.stop());
      void audio?.close().catch(() => {});
      audio = undefined;
    }

    function close(reason = "", discard = false) {
      if (active.current !== stop) return;
      active.current = null;
      clearTimeout(timer);
      controller.abort();
      releaseMic();
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "Terminate" }));
      socket?.close();
      if (discard) { setPhase("idle"); preview(""); return; }
      if (partial) onText(partial);
      setError(reason);
      setPhase("idle");
      preview("");
    }

    function stop(discard: boolean) {
      if (discard || !listening || socket?.readyState !== WebSocket.OPEN) return close("", discard);
      if (finishing) return;
      finishing = true;
      releaseMic();
      setPhase("finishing");
      socket.send(JSON.stringify({ type: "ForceEndpoint" }));
      timer = setTimeout(() => close(), 1500);
    }

    active.current = stop;
    setPhase("connecting");
    setError("");
    timer = setTimeout(() => close("Voice connection timed out. Please try again."), 30000);
    try {
      audio = new AudioContext({ sampleRate: 16000 });
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      if (controller.signal.aborted) {
        mic.getTracks().forEach(track => track.stop());
        return;
      }
      stream = mic;
      mic.getAudioTracks()[0].onended = () => close("Microphone disconnected.");
      await Promise.all([audio.resume(), audio.audioWorklet.addModule("/worklets/pcm-processor.js")]);
      if (controller.signal.aborted) return;
      const response = await fetch("/api/assemblyai/token", { signal: controller.signal, cache: "no-store" });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok || !data.token) {
        close(response.status === 429 && data.error ? data.error : response.status === 401 ? "Sign in again to dictate." : "Voice transcription is unavailable. Check AssemblyAI settings.");
        return;
      }
      const source = audio.createMediaStreamSource(stream);
      node = new AudioWorkletNode(audio, "pcm-processor");
      const params = new URLSearchParams({
        sample_rate: String(audio.sampleRate), encoding: "pcm_s16le",
        speech_model: "universal-streaming-english", token: data.token,
      });
      const ws = new WebSocket("wss://streaming.assemblyai.com/v3/ws?" + params);
      socket = ws;
      node.port.onmessage = event => {
        if (listening && !finishing && ws.readyState === WebSocket.OPEN) ws.send(event.data);
      };
      source.connect(node);
      node.connect(audio.destination);
      ws.onerror = () => close("Could not connect to AssemblyAI.");
      ws.onclose = () => close(finishing ? "" : "Voice connection ended. Start again to continue.");
      ws.onmessage = event => {
        if (controller.signal.aborted) return;
        let message;
        try { message = JSON.parse(event.data); } catch { return; }
        if (message?.type === "Begin") {
          clearTimeout(timer);
          listening = true;
          setPhase("listening");
        } else if (message?.type === "Turn" && typeof message.transcript === "string") {
          if (turns.has(message.turn_order)) return;
          partial = message.transcript.trim();
          if (!message.end_of_turn) return preview(partial);
          turns.add(message.turn_order);
          if (partial) onText(partial);
          partial = "";
          preview("");
          if (finishing) close();
        } else if (message?.type === "Termination") close();
        else if (message?.type === "Error") close("Transcription failed. Please try again.");
      };
    } catch (err) {
      close(err instanceof DOMException && err.name === "NotAllowedError"
        ? "Allow microphone access in your browser to dictate."
        : "Could not start dictation. Check your microphone and network.");
    }
  }, []);
  return { phase, livePreview, error, startRecording, stopRecording };
}
