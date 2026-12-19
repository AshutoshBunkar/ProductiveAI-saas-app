"use client";

import { useRef, useEffect } from "react";
import { Button } from "./Button";
import { SendHorizontal, Loader2 } from "lucide-react";
import { useDictation } from "../lib/useDictation";
import { Mic, Square } from "lucide-react";
import { cn } from "../lib/utils";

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
    {busy && <p role="status" className="mb-2 text-sm">{label} {livePreview}</p>}
    {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
    <form onSubmit={e => busy ? e.preventDefault() : handleSubmit(e)} className="relative flex items-end gap-3 bg-transparent">
      <div className="relative flex-1 bg-background/80 backdrop-blur-xl border border-border/50 shadow-lg rounded-[28px] overflow-hidden focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all duration-300">
        <textarea aria-label="Message" maxLength={8000}
          ref={textareaRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={onKeyDown}
          placeholder="Ask AI Assistant anything..."
          className="w-full max-h-[200px] min-h-[60px] py-4 pl-6 pr-14 bg-transparent resize-none outline-none text-[15px] disabled:opacity-50 placeholder:text-muted-foreground/60"
          disabled={isLoading}
          rows={1}
        />
        <div className="absolute right-3 bottom-3">
          <Button type="button" size="icon" variant="ghost"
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
        className={cn(
          "h-[60px] w-[60px] rounded-[28px] shrink-0 transition-all duration-300 shadow-lg hover:scale-105 active:scale-95",
          input.trim() ? "bg-gradient-to-br from-primary to-primary/80 hover:shadow-primary/25" : "bg-muted text-muted-foreground shadow-none"
        )}
        disabled={!input.trim() || input.length > 8000 || isLoading || busy}
      >
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <SendHorizontal className="w-6 h-6" />}
      </Button>
    </form>
    {input.length > 8000 && <p role="alert">Shorten your message to 8000 characters.</p>}
    </>
  );
}
