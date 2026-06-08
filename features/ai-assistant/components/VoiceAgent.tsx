"use client";

import { useState, useRef, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../lib/utils";

interface VoiceAgentProps {
  onTranscribe: (text: string) => void;
  disabled?: boolean;
}

export function VoiceAgent({ onTranscribe, disabled }: VoiceAgentProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcript, setTranscript] = useState("");
  const socketRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    return () => stopRecording();
  }, []);

  const startRecording = async () => {
    try {
      setIsConnecting(true);
      const res = await fetch("/api/assemblyai/token");
      if (!res.ok) throw new Error("Failed to get token");
      const { token } = await res.json();

      const socket = new WebSocket(`wss://api.assemblyai.com/v2/realtime/ws?sample_rate=16000&token=${token}`);
      socketRef.current = socket;

      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.message_type === "PartialTranscript") {
          setTranscript(message.text);
        } else if (message.message_type === "FinalTranscript") {
          setTranscript(message.text);
          if (message.text.trim()) {
            onTranscribe(message.text);
            stopRecording();
          }
        }
      };

      socket.onopen = async () => {
        setIsConnecting(false);
        setIsRecording(true);

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = async (e) => {
          if (e.data.size > 0 && socket.readyState === WebSocket.OPEN) {
            // Convert Blob to Base64
            const buffer = await e.data.arrayBuffer();
            const base64data = btoa(String.fromCharCode(...new Uint8Array(buffer)));
            socket.send(JSON.stringify({ audio_data: base64data }));
          }
        };

        // Fire ondataavailable every 250ms
        mediaRecorder.start(250);
      };

      socket.onerror = (error) => {
        console.error("AssemblyAI WebSocket error:", error);
        stopRecording();
      };
      
      socket.onclose = () => {
        stopRecording();
      };

    } catch (err) {
      console.error("Failed to start recording:", err);
      setIsConnecting(false);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setIsConnecting(false);
    setTranscript("");
    
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      mediaRecorderRef.current = null;
    }

    if (socketRef.current) {
      if (socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ terminate_session: true }));
      }
      socketRef.current.close();
      socketRef.current = null;
    }
  };

  return (
    <div className="relative flex items-center">
      {isRecording && transcript && (
        <div className="absolute right-12 bottom-0 w-64 p-2 bg-background/80 backdrop-blur border rounded-lg text-xs shadow-sm truncate pointer-events-none">
          {transcript}
        </div>
      )}
      
      <Button
        type="button"
        size="icon"
        variant="ghost"
        disabled={disabled || isConnecting}
        onClick={isRecording ? stopRecording : startRecording}
        className={cn(
          "h-10 w-10 transition-colors",
          isRecording && "text-destructive hover:text-destructive hover:bg-destructive/10 animate-pulse",
          isConnecting && "text-muted-foreground"
        )}
      >
        {isConnecting ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : isRecording ? (
          <MicOff className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}
