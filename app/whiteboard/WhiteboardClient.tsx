'use client';

import { Glass } from "@/app/components/Glass";

import { useState, useCallback } from 'react';
import BackButton from "@/app/components/BackButton";
import Link from 'next/link';
import { LiquidLoader } from "@/app/components/Loading";
import { useBoardDocuments } from "@/features/whiteboard/useBoardDocuments";
import {
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Menu,
  PenTool,
  X
} from 'lucide-react';
import { WhiteboardSidebar } from '@/features/whiteboard/components/WhiteboardSidebar';
import WhiteboardCanvas from '@/features/whiteboard/components/WhiteboardCanvas';
import { useWhiteboardStore } from '@/features/whiteboard/store';

function openItem(id: string) {
  const state = useWhiteboardStore.getState();
  if (!state.whiteboards.some(item => item.id === id)) return false;
  state.setActiveWhiteboard(id);
  return true;
}

export default function WhiteboardClient({ userId, workspaceId }: { userId: string; workspaceId: number | null }) {
  const [missing, setMissing] = useState(false);
  const openRequested = useCallback(() => {
    const id = new URLSearchParams(location.search).get("item");
    if (id) {
      setMissing(!openItem(id));
      history.replaceState(null, "", "/whiteboard");
    }
  }, []);
  const sync = useBoardDocuments(userId, workspaceId, openRequested);
  if (missing || sync.status === "Workspace changed" || sync.status === "Storage unavailable") {
    return <div role="alert" className="p-6">{missing ? "Whiteboard unavailable." : sync.status} <Link href="/">Dashboard</Link></div>;
  }
  if (!sync.ready) return <LiquidLoader label="Opening whiteboards" />;
  return <WhiteboardContent sync={sync} />;
}

function WhiteboardContent({ sync }: { sync: ReturnType<typeof useBoardDocuments> }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const boardName = useWhiteboardStore((s) => {
    const board = s.whiteboards.find((b) => b.id === s.activeWhiteboardId);
    return board ? board.name : null;
  });

  return (
    <div className="editor-shell flex h-dvh overflow-hidden">
      <nav className="glass-host editor-rail relative hidden md:flex flex-col items-center gap-2 rounded-full p-1.5">
        <Glass />
        <BackButton />
        <Link href="/" aria-label="Back to dashboard" className="p-2"><LayoutDashboard size={18} /></Link>
        <button onClick={() => setSidebarCollapsed(v => !v)} className="p-2"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </nav>
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* ── Mobile sidebar drawer ───────────────────────────────────── */}
      <aside inert={!mobileSidebarOpen}
        className={[
          'fixed inset-y-2 left-2 z-50 flex w-[min(288px,92vw)] flex-col rounded-[26px] border border-border bg-card shadow-[var(--shadow-panel)] transition-transform duration-300 md:hidden',
          mobileSidebarOpen ? 'translate-x-0' : 'invisible -translate-x-[calc(100%+20px)]',
        ].join(' ')}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-100 text-orange-700 ring-orange-200/80">
              <PenTool className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-foreground font-sans">Whiteboards</span>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileSidebarOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <WhiteboardSidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />
        </div>
      </aside>

      {/* ── Desktop sidebar (collapsible) ──────────────────────────── */}
      <div
        className={[
          'relative shrink-0 hidden md:flex flex-col h-full transition-all duration-300',
          sidebarCollapsed ? 'invisible w-0 overflow-hidden' : 'w-[min(280px,29vw)] mr-4',
        ].join(' ')}
      >
        <WhiteboardSidebar isOpen={!sidebarCollapsed} onClose={() => {}} />


      </div>

      {/* ── Right: Drawing Workspace Area ───────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col h-full gap-3">
        {/* Mobile menu bar wrapper (only visual header for navigation/back) */}
        <header className="glass-host editor-bar relative flex items-center gap-2 rounded-[28px] p-1.5 pr-4 md:hidden shrink-0">
          <Glass />
          <BackButton />
          <Link
            href="/"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition hover:bg-secondary"
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <LayoutDashboard className="h-4 w-4" />
          </Link>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition hover:bg-secondary md:hidden"
            aria-label="Open sidebar"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Breadcrumb path */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-sans">
              <span className="shrink-0 font-semibold text-foreground">Whiteboard</span>
              {boardName && (
                <>
                  <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                  <span className="hidden truncate sm:block">
                    {boardName}
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Excalidraw Canvas drawing zone */}
        <div role="main" className="editor-sheet flex-1 min-h-0 w-full relative overflow-hidden">
          {sync.conflict && <p role="status">An edit conflicted. Your changes are in a recovered copy.</p>}
          <WhiteboardCanvas key={sync.version} status={sync.status} />

        </div>
      </div>
    </div>
  );
}
