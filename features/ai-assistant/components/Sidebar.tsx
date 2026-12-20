"use client";

import { Glass } from "@/app/components/Glass";

import { useEffect, useState } from "react";
import BackButton from "@/app/components/BackButton";
import Link from "next/link";
import { LayoutDashboard, History, PlusCircle, MessageSquare, Trash2 } from "lucide-react";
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
    <aside className="relative z-20 shrink-0 md:w-60 lg:w-[272px]" aria-label="Conversations">
      <div className="glass-host ai-history relative flex items-center justify-between rounded-full p-1.5 md:h-full md:flex-col md:items-stretch md:justify-start md:rounded-[28px] md:p-3">
        <Glass />
        <div className="flex items-center gap-1">
          <BackButton />
          <Link href="/" aria-label="Dashboard" className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2 text-sm font-medium hover:bg-card">
            <LayoutDashboard size={17} /> <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
        <Button variant="ghost" className="gap-2 md:hidden" aria-expanded={open} aria-controls="chat-list" onClick={() => setOpen(!open)}>
          <History size={16} /> Chat history
        </Button>
        <div id="chat-list" className={cn("ai-history-list absolute inset-x-0 top-full mt-2 min-h-0 flex-1 flex-col rounded-[24px] md:static md:flex", open ? "flex" : "hidden", className)}>
          <Button onClick={() => navigate("/ai-assistant")} className="w-full gap-2">
            <PlusCircle className="size-4" /> New Chat
          </Button>
          <h2 className="mb-1 mt-5 flex items-center gap-2 px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <History size={14} /> Chat history
          </h2>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1">
            {error && <p role="alert">{error}</p>}
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={cn(
                  "flex items-center justify-between rounded-2xl pl-3 hover:bg-card group transition-colors",
                  activeId === conv.id ? "bg-card font-medium shadow-sm" : "text-muted-foreground"
                )}
              >
                <button aria-current={activeId === conv.id ? "page" : undefined} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-lg" onClick={() => navigate("/ai-assistant/" + conv.id)}>
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="truncate text-sm">{conv.title}</span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Delete " + conv.title}
                  className="ai-delete text-muted-foreground"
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
    </aside>
  );
}
