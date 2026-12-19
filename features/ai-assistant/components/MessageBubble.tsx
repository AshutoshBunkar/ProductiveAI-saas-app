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
        "flex gap-4 w-full animate-in fade-in slide-in-from-bottom-2 duration-300",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-md border",
          isUser ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground border-primary/20" : "bg-gradient-to-br from-muted to-background text-primary border-border"
        )}
      >
        {isUser ? <User className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          "flex flex-col gap-2 max-w-[85%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "px-6 py-4 rounded-3xl shadow-sm text-[15px] leading-relaxed",
            isUser ? "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-tr-sm border border-primary/20" : "bg-card/50 backdrop-blur-sm rounded-tl-sm border shadow-sm"
          )}
        >
          {content ? (
            <div className="prose prose-sm dark:prose-invert max-w-none break-words [&_pre]:overflow-auto">
              <ReactMarkdown components={{ img: () => null }} remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="text-sm italic opacity-70">{actions.length ? "Workspace action" : "Waiting for a reply…"}</div>
          )}
        </div>

        {!isUser && content && (
          <button className="flex items-center gap-1 text-xs text-muted-foreground" onClick={() => {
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
            <div key={action.toolCallId} className="flex items-center gap-2 text-xs">
              {success && <CheckCircle2 className="size-4 text-green-600" />}
              {action.type.slice(5).replace(/([A-Z])/g, " $1")} · {success ? "Completed" : failed ? "Failed" : "Working…"}
            </div>
          );
        })}
      </div>
    </div>
  );
}
