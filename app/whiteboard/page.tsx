'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import LocalWorkspace from '@/app/components/LocalWorkspace';
import {
  ArrowLeft,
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

export default function WhiteboardPage() {
  return (
    <LocalWorkspace openItem={openItem} area="whiteboard" persist={useWhiteboardStore.persist}>
      <WhiteboardContent />
    </LocalWorkspace>
  );
}

function WhiteboardContent() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Subscribe to store fields individually to avoid infinite re-render loops
  const activeBoardId = useWhiteboardStore((s) => s.activeWhiteboardId);
  const boardName = useWhiteboardStore((s) => {
    const board = s.whiteboards.find((b) => b.id === s.activeWhiteboardId);
    return board ? board.name : null;
  });

  if (!isMounted) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="notes-shell flex h-screen overflow-hidden bg-background">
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
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-[hsl(var(--sidebar))] shadow-[var(--shadow-panel)] transition-transform duration-300 md:hidden',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-100 text-orange-700 ring-orange-200/80">
              <PenTool className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-slate-900 font-sans">Whiteboards</span>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileSidebarOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex h-[calc(100%-3rem)] overflow-hidden">
          <WhiteboardSidebar isOpen={true} onClose={() => setMobileSidebarOpen(false)} />
        </div>
      </aside>

      {/* ── Desktop sidebar (collapsible) ──────────────────────────── */}
      <div
        className={[
          'relative shrink-0 hidden md:flex flex-col h-full transition-all duration-300',
          sidebarCollapsed ? 'w-0 overflow-hidden' : 'w-[280px]',
        ].join(' ')}
      >
        <WhiteboardSidebar isOpen={!sidebarCollapsed} onClose={() => {}} />

        {/* Collapse toggle */}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-6 z-10 grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-slate-500 shadow-sm transition hover:text-slate-900 hover:-translate-y-0.5"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* ── Right: Drawing Workspace Area ───────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden">
        {/* Mobile menu bar wrapper (only visual header for navigation/back) */}
        <header className="flex items-center gap-3 border-b border-border bg-[hsl(var(--sidebar))] px-4 py-2.5 md:hidden shrink-0">
          {/* Back to dashboard */}
          <Link
            href="/"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-card text-slate-600 shadow-sm transition hover:bg-secondary"
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-card text-slate-600 shadow-sm transition hover:bg-secondary md:hidden"
            aria-label="Open sidebar"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Breadcrumb path */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-sans">
              <span>Whiteboards</span>
              {boardName && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-semibold text-slate-800">
                    {boardName}
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Excalidraw Canvas drawing zone */}
        <div className="flex-1 w-full h-full relative overflow-hidden bg-white">
          {/* Desktop inline back arrow when sidebar is collapsed */}
          {sidebarCollapsed && (
            <div className="absolute left-4 top-4 z-20 flex gap-2">
              <Link
                href="/"
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 shadow-md backdrop-blur transition hover:bg-slate-50 hover:-translate-y-0.5"
                title="Back to Dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 shadow-md backdrop-blur transition hover:bg-slate-50 hover:-translate-y-0.5"
                title="Show Sidebar"
              >
                <PenTool className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Desktop inline back arrow when sidebar is open */}
          {!sidebarCollapsed && (
            <div className="absolute left-4 top-4 z-20 hidden md:flex">
              <Link
                href="/"
                className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 shadow-md backdrop-blur transition hover:bg-slate-50 hover:-translate-y-0.5"
                title="Back to Dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          )}

          <WhiteboardCanvas />
        </div>
      </div>
    </div>
  );
}
