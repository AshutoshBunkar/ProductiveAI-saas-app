"use client";

import { useEffect, useState } from "react";
import { PlusCircle, MessageSquare, Trash2 } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../lib/utils";
import { useRouter, useParams } from "next/navigation";

interface Conversation {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export function Sidebar({ className }: { className?: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const router = useRouter();
  const params = useParams();
  const activeId = params?.id ? parseInt(params.id as string) : null;

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/ai-assistant/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [activeId]); // refetch when activeId changes

  const createChat = async () => {
    try {
      const res = await fetch("/api/ai-assistant/conversations", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        router.push(`/ai-assistant/${data.id}`);
        fetchConversations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteChat = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai-assistant/conversations/${id}`, { method: "DELETE" });
      if (res.ok) {
        if (activeId === id) {
          router.push("/ai-assistant");
        }
        fetchConversations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className={cn("flex flex-col h-full bg-muted/30 border-r", className)}>
      <div className="p-4 border-b">
        <Button onClick={createChat} className="w-full gap-2" variant="outline">
          <PlusCircle className="w-4 h-4" />
          New Chat
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => router.push(`/ai-assistant/${conv.id}`)}
            className={cn(
              "flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-muted group transition-colors",
              activeId === conv.id ? "bg-muted font-medium" : "text-muted-foreground"
            )}
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="truncate text-sm">{conv.title}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="opacity-0 group-hover:opacity-100 h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={(e) => deleteChat(conv.id, e)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        {conversations.length === 0 && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            No history yet
          </p>
        )}
      </div>
    </div>
  );
}
