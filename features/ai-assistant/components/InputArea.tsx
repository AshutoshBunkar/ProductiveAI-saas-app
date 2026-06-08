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
    <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-background">
      <div className="relative flex-1 bg-muted/50 border rounded-2xl overflow-hidden focus-within:ring-1 focus-within:ring-ring focus-within:border-primary transition-all">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={onKeyDown}
          placeholder="Message AI Assistant..."
          className="w-full max-h-[200px] min-h-[56px] py-4 pl-4 pr-12 bg-transparent resize-none outline-none text-sm disabled:opacity-50"
          disabled={isLoading}
          rows={1}
        />
        <div className="absolute right-2 bottom-2">
          <VoiceAgent onTranscribe={(text) => append({ role: "user", content: text })} disabled={isLoading} />
        </div>
      </div>
      <Button
        type="submit"
        size="icon"
        className={cn("h-14 w-14 rounded-2xl shrink-0 transition-all", input.trim() ? "bg-primary" : "bg-muted text-muted-foreground")}
        disabled={!input.trim() || isLoading}
      >
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <SendHorizontal className="w-5 h-5" />}
      </Button>
    </form>
  );
}
