"use client";

import { ActivityDots } from "@/app/components/Loading";
import { Glass } from "@/app/components/Glass";

import { useRef, useEffect } from "react";
import { Button } from "./Button";
import { SendHorizontal, Mic, Square } from "lucide-react";
import { useDictation } from "../lib/useDictation";

interface InputAreaProps {
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  onTranscribe: (text: string) => void;
}

export function InputArea({ input, handleInputChange, handleSubmit, isLoading, onTranscribe }: InputAreaProps) {
  const { phase, startRecording, stopRecording, livePreview, error } = useDictation();
  const busy = phase !== "idle";
  const label = phase === "connecting" ? "Connecting…" : phase === "finishing" ? "Finishing…" : "Listening…";
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!busy && !isLoading) e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <>
      {busy && <p role="status" className="ai-transcript mb-2 max-h-[20dvh] overflow-y-auto rounded-2xl bg-card px-4 py-2 text-sm wrap-anywhere"><ActivityDots /> {label} {livePreview}</p>}
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <form onSubmit={e => busy ? e.preventDefault() : handleSubmit(e)} className="glass-host ai-input relative flex items-end gap-1 rounded-[28px] p-2">
        <Glass />
        <div className="relative min-w-0 flex-1">
          <textarea aria-label="Message" maxLength={8000}
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            placeholder="Ask AI Assistant anything..."
            className="block max-h-[min(200px,30dvh)] min-h-11 w-full resize-none bg-transparent py-2.5 pl-3 pr-12 text-base leading-6 outline-none placeholder:text-muted-foreground disabled:opacity-65"
            disabled={isLoading}
            rows={1}
          />
          <div className="absolute right-0 bottom-0">
            <Button type="button" size="icon" variant="ghost" aria-pressed={busy} className="ai-mic"
              aria-label={busy ? "Stop dictation" : "Dictate in English with AssemblyAI"}
              title={busy ? "Stop dictation" : "Dictate in English with AssemblyAI"}
              disabled={isLoading || phase === "finishing"}
              onClick={() => busy ? stopRecording() : startRecording(onTranscribe)}>
              {busy ? <Square className="size-4 text-red-500" /> : <Mic className="size-5" />}
            </Button>
          </div>
        </div>
        <Button
          type="submit" aria-label="Send message"
          size="icon"
          className="ai-send"
          disabled={!input.trim() || input.length > 8000 || isLoading || busy}
        >
          {isLoading ? <ActivityDots /> : <SendHorizontal className="w-6 h-6" />}
        </Button>
      </form>
      {input.length > 8000 && <p role="alert">Shorten your message to 8000 characters.</p>}
    </>
  );
}
