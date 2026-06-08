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
      <div className="flex-none p-4 border-b bg-background/95 backdrop-blur z-10">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-semibold text-lg leading-none mb-1">AI Assistant</h1>
            <p className="text-sm text-muted-foreground">
              Ask questions, manage your workspace, and let AI help you stay productive.
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
        <div className="max-w-3xl mx-auto w-full">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold">How can I help you today?</h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Ask anything or let AI help you manage tasks, notes, boards, calendars, and templates.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg mt-8">
                {quickActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => append({ role: "user", content: action.title })}
                    className="flex items-center gap-3 p-4 text-left border rounded-xl hover:bg-muted/50 hover:border-primary/50 transition-all text-sm group"
                  >
                    <action.icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span>{action.title}</span>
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
      <div className="flex-none p-4 bg-background border-t">
        <div className="max-w-3xl mx-auto">
          <InputArea
            input={input}
            handleInputChange={handleInputChange}
            handleSubmit={handleSubmit}
            isLoading={isLoading}
            append={append}
          />
        </div>
      </div>
    </div>
  );
}
