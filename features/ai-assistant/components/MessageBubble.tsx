"use client";

import { UIMessage } from "@ai-sdk/react";
import { cn } from "../lib/utils";
import { Sparkles, User, CheckCircle2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MessageBubbleProps {
  message: UIMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  // Check if there are tool invocations (using Vercel AI SDK format)
  // For standard messages it just renders text
  // toolInvocations array has objects with `toolName`, `args`, `result` etc.

  const textParts = message.parts?.filter((p: any) => p.type === 'text') || [];
  const content = textParts.map((p: any) => p.text).join('') || (message as any).text || (message as any).content || '';
  const toolInvocations = message.parts?.filter((p: any) => p.type === 'tool-invocation').map((p: any) => p.toolInvocation) || (message as any).toolInvocations || [];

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
            <div className="prose prose-sm dark:prose-invert max-w-none break-words">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="text-sm italic opacity-70">Processing...</div>
          )}
        </div>

        {/* Display Tool Actions / Feedback if any */}
        {toolInvocations && toolInvocations.length > 0 && (
          <div className="mt-3 space-y-2">
            {toolInvocations.map((toolCall: any, idx: number) => {
              if (toolCall.state === "result") {
                return (
                  <div key={idx} className="flex items-center gap-2 bg-green-500/10 text-green-600 dark:text-green-400 p-2.5 rounded-lg border border-green-500/20 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {toolCall.toolName === "createTask" && "Task created successfully"}
                      {toolCall.toolName === "deleteTask" && "Task deleted"}
                      {toolCall.toolName === "createBoard" && "Board created"}
                      {toolCall.toolName === "deleteBoard" && "Board deleted"}
                      {!["createTask", "deleteTask", "createBoard", "deleteBoard"].includes(toolCall.toolName) && "Action completed successfully"}
                    </span>
                  </div>
                );
              }
              return null;
            })}
          </div>
        )}
      </div>


    </div>
  );
}
