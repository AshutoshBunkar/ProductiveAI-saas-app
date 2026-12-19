"use client";

import { useEffect, useState } from "react";
import { History, PlusCircle, MessageSquare, Trash2 } from "lucide-react";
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
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const params = useParams();
  const activeId = params?.id ? parseInt(params.id as string) : null;

  useEffect(() => {
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetch("/api/ai-assistant/conversations", { signal })
        .then(response => {
          if (!response.ok) throw new Error();
          return response.json();
        })
        .then(data => {
          if (!signal.aborted) {
            setConversations(data);
            setError("");
          }
        })
        .catch(() => {
          if (!signal.aborted) setError("Could not load chats.");
        });
    }
    refresh();
    window.addEventListener("chat-history-change", refresh);
    return () => {
      controller?.abort();
      window.removeEventListener("chat-history-change", refresh);
    };
  }, [activeId]);

  const navigate = (path: string) => { setOpen(false); router.push(path); };

  const deleteChat = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Delete this chat and its messages?")) return;
    try {
      const res = await fetch(`/api/ai-assistant/conversations/${id}`, { method: "DELETE" });
      if (res.ok) {
        if (activeId === id) {
          router.push("/ai-assistant");
        }
        window.dispatchEvent(new Event("chat-history-change"));
      } else setError("Could not delete this chat.");
    } catch {
      setError("Could not reach the server.");
    }
  };

  return (
    <div className="relative md:w-64 shrink-0">
      <Button variant="ghost" className="md:hidden gap-2" aria-expanded={open} onClick={() => setOpen(!open)}><History size={16} /> Chat history</Button>
      <div className={cn("absolute md:static z-30 w-full flex-col h-[45dvh] md:h-full bg-background border-r shadow-md md:shadow-none md:flex", open ? "flex" : "hidden", className)}>
      <div className="p-4 border-b">
        <Button onClick={() => navigate("/ai-assistant")} className="w-full gap-2" variant="outline">
          <PlusCircle className="w-4 h-4" />
          New Chat
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {error && <p role="alert">{error}</p>}
        {conversations.map((conv) => (
          <div
            key={conv.id}

            className={cn(
              "flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-muted group transition-colors",
              activeId === conv.id ? "bg-muted font-medium" : "text-muted-foreground"
            )}
          >
            <button className="flex flex-1 items-center gap-2 overflow-hidden" onClick={() => navigate("/ai-assistant/" + conv.id)}>
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="truncate text-sm">{conv.title}</span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={"Delete " + conv.title}
              className="md:opacity-0 group-hover:opacity-100 focus:opacity-100 h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={(e) => deleteChat(conv.id, e)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        {!error && conversations.length === 0 && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            No history yet
          </p>
        )}
      </div>
      </div>
    </div>
  );
}
