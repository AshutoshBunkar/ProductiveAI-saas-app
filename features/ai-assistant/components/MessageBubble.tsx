"use client";

import { isToolUIPart, type UIMessage } from "ai";
import { cn } from "../lib/utils";
import { useEffect, useState } from "react";
import { Volume2, Sparkles, User, CheckCircle2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MessageBubbleProps {
  message: UIMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [reading, setReading] = useState(false);
  useEffect(() => () => {
    if (reading) window.speechSynthesis.cancel();
  }, [reading]);
  const isUser = message.role === "user";

  const content = message.parts.filter(p => p.type === "text").map(p => p.text).join("");
  const actions = message.parts.filter(isToolUIPart);

  return (
    <div
      className={cn(
        "flex w-full gap-2 sm:gap-3",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "size-9 rounded-full hidden sm:flex items-center justify-center shrink-0 mt-1",
          isUser ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
        )}
      >
        {isUser ? <User className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          "flex min-w-0 max-w-[95%] flex-col gap-1 sm:max-w-[86%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "max-w-full rounded-[24px] px-4 py-3 text-[15px] leading-relaxed shadow-sm sm:px-6 sm:py-4",
            isUser ? "bg-primary text-primary-foreground rounded-tr-lg" : "bg-card rounded-tl-lg border border-border"
          )}
        >
          {content ? (
            <div className="ai-markdown">
              <ReactMarkdown components={{ img: () => null }} remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="text-sm italic opacity-70">{actions.length ? "Workspace action" : "Waiting for a reply…"}</div>
          )}
        </div>

        {!isUser && content && (
          <button className="flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-secondary" onClick={() => {
            if (!window.speechSynthesis) return;
            window.speechSynthesis.cancel();
            if (reading) return setReading(false);
            const speech = new SpeechSynthesisUtterance(content);
            speech.onend = speech.onerror = () => setReading(false);
            setReading(true);
            window.speechSynthesis.speak(speech);
          }}>
            <Volume2 size={14} /> {reading ? "Stop reading" : "Read aloud"}
          </button>
        )}
        {actions.map(action => {
          const done = action.state === "output-available";
          const success = done && (action.output as { success?: boolean })?.success === true;
          const failed = action.state === "output-error" || (done && !success);
          return (
            <div key={action.toolCallId} className="flex items-center gap-2 rounded-full bg-secondary px-3 py-2 text-xs">
              {success && <CheckCircle2 className="size-4 text-primary" />}
              {action.type.slice(5).replace(/([A-Z])/g, " $1")} · {success ? "Completed" : failed ? "Failed" : "Working…"}
            </div>
          );
        })}
      </div>
    </div>
  );
}
