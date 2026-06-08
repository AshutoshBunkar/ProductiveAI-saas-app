import { useState, useRef, useCallback } from 'react';

// For buffer conversions
function floatTo16BitPCM(input: Float32Array) {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToArrayBuffer(base64: string) {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

export type ToolCallHandler = (name: string, args: any) => Promise<any> | any;

export function useAssemblyAIVoice({
  onToolCall
}: {
  onToolCall?: ToolCallHandler
} = {}) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState('');
  
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  const connect = useCallback(async (systemPrompt: string = "You are a helpful assistant.", tools: any[] = []) => {
    if (wsRef.current) return;
    setIsConnecting(true);
    setTranscript('');
    try {
      // 1. Get Token
      const res = await fetch('/api/assemblyai/agent-token');
      const data = await res.json();
      if (!data.token) throw new Error(data.error || 'No token returned');

      // 2. Connect WebSocket
      const wsUrl = `wss://agents.assemblyai.com/v1/ws?token=${data.token}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // 3. Setup Output Audio Context
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextPlayTimeRef.current = outputAudioContextRef.current.currentTime;

      ws.onopen = () => {
        // Send session.update
        ws.send(JSON.stringify({
          type: "session.update",
          session: {
            system_prompt: systemPrompt,
            input: {
              format: { encoding: "audio/pcm" },
            },
            output: {
              voice: "ivy",
              format: { encoding: "audio/pcm" }
            },
            tools: tools
          }
        }));
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        
        if (msg.type === "session.ready") {
          setIsConnected(true);
          setIsConnecting(false);
          // Start recording
          await startRecording(ws);
        } else if (msg.type === "transcript.user") {
          setTranscript(prev => prev + (prev ? " " : "") + msg.transcript);
        } else if (msg.type === "transcript.agent") {
          // optionally store agent transcript
        } else if (msg.type === "reply.audio") {
          // Play audio
          playAudio(msg.data);
        } else if (msg.type === "reply.done") {
          if (msg.status === "interrupted") {
            // Stop playback on user barge-in
            stopPlayback();
          }
        } else if (msg.type === "tool.call") {
          // Handle tool call
          try {
            let result = { success: true, message: "Done" };
            if (onToolCall) {
              result = await onToolCall(msg.name, msg.arguments);
            }
            
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: "tool.result",
                call_id: msg.call_id,
                result: JSON.stringify(result)
              }));
            }
          } catch (error) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({
                type: "tool.result",
                call_id: msg.call_id,
                result: JSON.stringify({ error: String(error) })
              }));
            }
          }
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket error:", e);
        disconnect();
      };
      
      ws.onclose = () => {
        disconnect();
      };

    } catch (err) {
      console.error("Failed to connect:", err);
      disconnect();
    }
  }, [onToolCall]);

  const startRecording = async (ws: WebSocket) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      // Force 24kHz sample rate for STT matching AssemblyAI requirements
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      // Deprecated but widely supported and easier without serving external file
      const processor = audioContext.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(audioContext.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16Buffer = floatTo16BitPCM(inputData);
        const base64Audio = arrayBufferToBase64(pcm16Buffer);

        ws.send(JSON.stringify({
          type: "input.audio",
          audio: base64Audio
        }));
      };
    } catch (err) {
      console.error("Error accessing microphone", err);
    }
  };

  const playAudio = (base64Data: string) => {
    const ctx = outputAudioContextRef.current;
    if (!ctx) return;

    const arrayBuffer = base64ToArrayBuffer(base64Data);
    const int16Array = new Int16Array(arrayBuffer);
    
    // Convert Int16 back to Float32 for Web Audio API
    const float32Array = new Float32Array(int16Array.length);
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768.0;
    }

    const audioBuffer = ctx.createBuffer(1, float32Array.length, 24000);
    audioBuffer.copyToChannel(float32Array, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const currentTime = ctx.currentTime;
    if (nextPlayTimeRef.current < currentTime) {
      nextPlayTimeRef.current = currentTime;
    }

    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += audioBuffer.duration;
  };

  const stopPlayback = () => {
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextPlayTimeRef.current = outputAudioContextRef.current.currentTime;
    }
  };

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      // Send termination as per rules (though for Voice Agent API, simple close might suffice, but we can explicitly close)
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "Terminate" }));
        wsRef.current.close();
      }
      wsRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, []);

  return {
    isConnected,
    isConnecting,
    transcript,
    connect,
    disconnect
  };
}
