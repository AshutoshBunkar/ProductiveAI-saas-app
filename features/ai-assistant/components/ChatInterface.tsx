"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { MessageBubble } from "./MessageBubble";
import { InputArea } from "./InputArea";
import { Sparkles, Layout, Calendar, FileText, CheckSquare } from "lucide-react";
import { cn } from "../lib/utils";

interface ChatInterfaceProps {
  id?: string;
  initialMessages?: any[];
}

export function ChatInterface({ id, initialMessages = [] }: ChatInterfaceProps) {
  const { messages, status, sendMessage } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/ai-assistant/chat",
      body: {
        conversationId: id,
      },
    }),
    messages: initialMessages,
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

  const append = (msg: { role?: string; content?: string; text?: string }) => {
    sendMessage({ text: msg.content || msg.text || "" });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const quickActions = [
    { title: "Create a task for tomorrow", icon: CheckSquare },
    { title: "Add meeting reminder on calendar", icon: Calendar },
    { title: "Summarize my notes", icon: FileText },
    { title: "Create a Kanban board", icon: Layout },
  ];

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Header */}
      <div className="flex-none p-4 border-b bg-background/70 backdrop-blur-xl border-white/10 z-10 sticky top-0 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary shadow-inner">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent mb-1">AI Assistant</h1>
            <p className="text-sm text-muted-foreground/80 font-medium">
              Your intelligent partner for maximum productivity. Check Me Out
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
        <div className="max-w-4xl mx-auto w-full">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8 animate-in fade-in zoom-in-95 duration-700">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-transparent border border-primary/20 flex items-center justify-center text-primary shadow-2xl backdrop-blur-xl">
                  <Sparkles className="w-10 h-10" />
                </div>
              </div>
              <div className="space-y-3">
                <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-muted-foreground bg-clip-text text-transparent">How can I help you today?</h2>
                <p className="text-muted-foreground/80 max-w-md mx-auto text-base">
                  Ask anything or let AI help you manage tasks, notes, boards, calendars, and templates effortlessly.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl mt-8">
                {quickActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => append({ role: "user", content: action.title })}
                    className="flex items-center gap-4 p-5 text-left border rounded-2xl hover:bg-gradient-to-br hover:from-muted/50 hover:to-transparent hover:border-primary/40 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 text-sm group bg-background/50 backdrop-blur-sm"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-300">
                      <action.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-medium text-foreground/90">{action.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-20">
              {messages.map((message: any) => (
                <MessageBubble key={message.id || Math.random().toString()} message={message} />
              ))}
              {isLoading && (
                <div className="flex items-center gap-3 text-muted-foreground text-sm animate-pulse">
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
      <div className="flex-none p-4 pb-6 bg-transparent sticky bottom-0">
        <div className="max-w-4xl mx-auto relative z-10">
          <InputArea
            input={input}
            handleInputChange={handleInputChange}
            handleSubmit={handleSubmit}
            isLoading={isLoading}
            append={append}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 to-transparent pointer-events-none -z-0" />
      </div>
    </div>
  );
}
