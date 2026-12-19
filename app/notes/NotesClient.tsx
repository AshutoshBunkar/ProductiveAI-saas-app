'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useNotesSync } from '@/features/notes/hooks/useNotesSync';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  Menu,
  X,
} from 'lucide-react';
import { NotesSidebar } from '@/features/notes/components/NotesSidebar';
import { NotesEditor } from '@/features/notes/components/editor/NotesEditor';
import { useNotesStore } from '@/features/notes/store';

function openItem(id: string) {
  const state = useNotesStore.getState();
  if (!state.notes.some(item => item.id === id && !item.isDeleted)) return false;
  state.setActiveNote(id);
  return true;
}

export default function NotesClient({ userId, workspaceId }: { userId: string; workspaceId: number | null }) {
  const [missing, setMissing] = useState(false);
  const openRequested = useCallback(() => {
    const id = new URLSearchParams(window.location.search).get("item");
    if (!id) return;
    setMissing(!openItem(id));
    window.history.replaceState(null, "", "/notes");
  }, []);
  const sync = useNotesSync(userId, workspaceId, openRequested);
  if (sync.status === "Storage unavailable" || sync.status === "Workspace changed") {
    return <p className="p-6">{sync.status}. <a className="underline" href="/notes">Reload Notes</a></p>;
  }
  if (!sync.ready) return <p className="p-6">Loading notes…</p>;
  return <NotesContent sync={sync} missing={missing} />;
}

function NotesContent({ sync, missing }: { sync: ReturnType<typeof useNotesSync>; missing: boolean }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Use individual field subscriptions instead of object selectors to avoid
  // infinite-loop getSnapshot issues
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const noteTitle = useNotesStore((s) => {
    const note = s.notes.find((n) => n.id === s.activeNoteId);
    return note ? note.title : null;
  });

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
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-rose-100 text-rose-600">
              <FileText className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-slate-900">Notes</span>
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
          <NotesSidebar isOpen={true} onClose={() => setMobileSidebarOpen(false)} />
        </div>
      </aside>

      {/* ── Desktop sidebar (collapsible) ──────────────────────────── */}
      <div
        className={[
          'relative hidden shrink-0 md:flex flex-col h-full transition-all duration-300',
          sidebarCollapsed ? 'w-0 overflow-hidden' : 'w-[280px]',
        ].join(' ')}
      >
        <NotesSidebar isOpen={!sidebarCollapsed} onClose={() => {}} />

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

      {/* ── Right: Editor Area ──────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 border-b border-border bg-[hsl(var(--sidebar))] px-4 py-2.5">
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
            aria-label="Open notes sidebar"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Breadcrumb */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <span>Notes</span>
              {noteTitle && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-medium text-slate-800">
                    {noteTitle}
                  </span>
                </>
              )}
            </div>
          </div>

          <Link href="/pages-spaces" className="hidden text-xs text-indigo-700 md:block">Organize pages in Spaces</Link>
          <span role="status" className="text-xs text-slate-600">{sync.status}</span>
          {sync.status === "Local only" && <button onClick={sync.retry} className="text-xs font-semibold text-indigo-700">Retry sync</button>}
          {/* Reveal sidebar when collapsed */}
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-card text-slate-600 shadow-sm transition hover:bg-secondary"
              aria-label="Show sidebar"
              title="Show notes sidebar"
            >
              <FileText className="h-4 w-4" />
            </button>
          )}
        </header>

        {(missing || sync.conflict) && <p role="alert" className="bg-amber-50 px-4 py-2 text-sm text-amber-900">
          {missing ? "The requested note is unavailable." : "Another device changed this note. Check the latest version and any recovered copies."}
        </p>}
        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          <NotesEditor key={(activeNoteId ?? "none") + ":" + sync.editorVersion} />
        </div>
      </div>
    </div>
  );
}
