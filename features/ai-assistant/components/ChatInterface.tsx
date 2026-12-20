"use client";

import { useChat } from "@ai-sdk/react";
import { useRouter } from "next/navigation";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { MessageBubble } from "./MessageBubble";
import { InputArea } from "./InputArea";
import { Sparkles, Layout, Calendar, FileText, CheckSquare, ArrowUpRight } from "lucide-react";

interface ChatInterfaceProps {
  id?: string;
  initialMessages?: UIMessage[];
}

function createSession(id?: string) {
  let chatId = id;
  return {
    getId: () => chatId,
    transport: new DefaultChatTransport({
      api: "/api/ai-assistant/chat",
      prepareSendMessagesRequest: ({ messages }) => ({
        body: { conversationId: chatId, messages: messages.slice(-1),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      }),
      fetch: async (url, options) => {
        const response = await fetch(url, options);
        if (!response.ok) {
          throw new Error(response.status === 503 ? "Gemini is not configured on the server." :
            response.status === 401 ? "Sign in again to continue." :
            response.status === 404 ? "This chat is no longer available in this workspace." :
            "Could not send your message. Please try again.");
        }
        chatId = response.headers.get("X-Conversation-Id") ?? chatId;
        return response;
      },
    }),
  };
}

export function ChatInterface({ id, initialMessages = [] }: ChatInterfaceProps) {
  const router = useRouter();
  const [session] = useState(() => createSession(id));
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const { messages, status, sendMessage, error } = useChat({
    transport: session.transport,
    messages: initialMessages,
    onFinish: ({ isError }) => {
      if (!mounted.current) return;
      window.dispatchEvent(new Event("chat-history-change"));
      if (!isError && !id && session.getId()) router.replace("/ai-assistant/" + session.getId());
    },
  });

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "submitted" || status === "streaming";

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [messages, isLoading]);

  const quickActions = [
    { title: "Create a task for tomorrow", icon: CheckSquare },
    { title: "Plan my study week", icon: Calendar },
    { title: "Summarize text I paste", icon: FileText },
    { title: "Create a Kanban board", icon: Layout },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="editor-banner flex shrink-0 items-center gap-3 rounded-[24px] px-4 py-3 sm:px-6 sm:py-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <Sparkles size={21} />
        </span>
        <div>
          <h1 className="workspace-title">AI Assistant</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Gemini &middot; Tasks, boards and planning</p>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-5 sm:px-5">
        <div className="mx-auto h-full w-full max-w-4xl">
          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center gap-6 text-center">
              <div className="space-y-3">
                <h2 className="workspace-hero">How can I help you today?</h2>
                <p className="mx-auto max-w-md text-sm text-muted-foreground sm:text-base">
                  Create a task or board, plan your day, or paste notes for a summary.
                </p>
              </div>
              <div className="ai-prompts grid w-full gap-3">
                {quickActions.map((action) => (
                  <button
                    key={action.title}
                    onClick={() => setInput(action.title)}
                    className="ai-suggestion flex items-center gap-3 rounded-[22px] border border-border bg-card p-3 text-left text-sm shadow-sm hover:border-ring sm:p-4"
                  >
                    <div className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary">
                      <action.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-medium">{action.title}</span>
                    <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 pb-4">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isLoading && (
                <div role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <span>AI is thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="ai-composer shrink-0 px-2 pt-2 sm:px-5">
        <div className="max-w-4xl mx-auto relative z-10">
          {error && <p role="alert" className="mb-2 text-sm text-destructive">{error.message}</p>}
          <InputArea
            input={input}
            handleInputChange={handleInputChange}
            handleSubmit={handleSubmit}
            isLoading={isLoading}
            onTranscribe={(text) => setInput(previous => [previous.trimEnd(), text].filter(Boolean).join(" "))}
          />
        </div>
      </div>
    </div>
  );
}
