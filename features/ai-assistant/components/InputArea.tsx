"use client";

import { useRef, useEffect } from "react";
import { Button } from "./Button";
import { SendHorizontal, Loader2 } from "lucide-react";
import { VoiceAgent } from "./VoiceAgent";
import { cn } from "../lib/utils";

interface InputAreaProps {
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  append: (message: any) => void;
}

export function InputArea({ input, handleInputChange, handleSubmit, isLoading, append }: InputAreaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        // Trigger submit event
        const formEvent = new Event("submit", { bubbles: true, cancelable: true });
        e.currentTarget.form?.dispatchEvent(formEvent);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex items-end gap-3 bg-transparent">
      <div className="relative flex-1 bg-background/80 backdrop-blur-xl border border-border/50 shadow-lg rounded-[28px] overflow-hidden focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all duration-300">
        <textarea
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
          <VoiceAgent onTranscribe={(text) => append({ role: "user", content: text })} disabled={isLoading} />
        </div>
      </div>
      <Button
        type="submit"
        size="icon"
        className={cn(
          "h-[60px] w-[60px] rounded-[28px] shrink-0 transition-all duration-300 shadow-lg hover:scale-105 active:scale-95",
          input.trim() ? "bg-gradient-to-br from-primary to-primary/80 hover:shadow-primary/25" : "bg-muted text-muted-foreground shadow-none"
        )}
        disabled={!input.trim() || isLoading}
      >
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <SendHorizontal className="w-6 h-6" />}
      </Button>
    </form>
  );
}
