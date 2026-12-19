'use client';

import { useMemo, useRef, useState } from 'react';
import {
  PenTool,
  Plus,
  Search,
  Trash2,
  X,
  Edit2
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useWhiteboardStore } from '../store';


interface WhiteboardSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WhiteboardSidebar({ isOpen, onClose }: WhiteboardSidebarProps) {
  const [search, setSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const renameRef = useRef<HTMLInputElement>(null);

  const activeWhiteboardId = useWhiteboardStore((s) => s.activeWhiteboardId);
  const whiteboards = useWhiteboardStore((s) => s.whiteboards);

  const createWhiteboard = useWhiteboardStore((s) => s.createWhiteboard);
  const renameWhiteboard = useWhiteboardStore((s) => s.renameWhiteboard);
  const deleteWhiteboard = useWhiteboardStore((s) => s.deleteWhiteboard);
  const setActiveWhiteboard = useWhiteboardStore((s) => s.setActiveWhiteboard);

  const query = search.toLowerCase();
  const filteredBoards = useMemo(() => {
    const list = [...whiteboards].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return query
      ? list.filter((b) => b.name.toLowerCase().includes(query))
      : list;
  }, [whiteboards, query]);

  function handleNewBoard() {
    setSearch("");
    const newId = createWhiteboard();
    setRenamingId(newId);
    setTimeout(() => renameRef.current?.select(), 100);
  }

  function startRename(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setRenamingId(id);
    setTimeout(() => renameRef.current?.select(), 50);
  }

  function commitRename(id: string, name: string) {
    renameWhiteboard(id, name);
    setRenamingId(null);
  }

  return (
    <aside
      className="notes-sidebar flex flex-col w-full h-full border-r border-border bg-[hsl(var(--sidebar))]"
      inert={!isOpen}
      aria-label="Whiteboards sidebar"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-100 text-orange-700 ring-orange-200/80">
            <PenTool className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold text-slate-900 font-sans">Whiteboards</h2>
        </div>
        <button
          type="button"
          onClick={handleNewBoard}
          aria-label="New whiteboard"
          title="New whiteboard"
          className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-slate-600 shadow-sm transition hover:bg-primary hover:text-white hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <label className="flex h-9 items-center gap-2 rounded-lg border border-border bg-secondary/60 px-3 text-sm text-muted-foreground focus-within:border-primary focus-within:bg-white transition">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input
            type="search"
            placeholder="Search boards…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-slate-700 outline-none placeholder:text-muted-foreground text-sm"
            aria-label="Search whiteboards"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="shrink-0 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      {/* Whiteboards List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
        {filteredBoards.length === 0 && !search && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary text-slate-400">
              <PenTool className="h-6 w-6" />
            </span>
            <p className="text-sm text-muted-foreground">No whiteboards yet</p>
            <button
              type="button"
              onClick={handleNewBoard}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              Create first board
            </button>
          </div>
        )}

        {filteredBoards.map((board) => {
          const isActive = activeWhiteboardId === board.id;
          const relativeTime = formatDistanceToNow(new Date(board.updatedAt), {
            addSuffix: true,
          });

          return renamingId === board.id ? (
            <div key={board.id} className="px-2 py-1">
              <input
                ref={renameRef}
                maxLength={100}
                defaultValue={board.name}
                className="w-full rounded-lg border border-primary bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none shadow-sm"
                onBlur={(e) => commitRename(board.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                  if (e.key === 'Escape') setRenamingId(null);
                }}
                autoFocus
              />
            </div>
          ) : (
            <div
              key={board.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setActiveWhiteboard(board.id);
                onClose();
              }}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setActiveWhiteboard(board.id);
                  onClose();
                }
              }}
              aria-current={isActive ? 'true' : undefined}
              className={[
                'group relative flex items-start gap-2.5 rounded-xl p-3 text-left transition-all duration-150 cursor-pointer select-none',
                isActive
                  ? 'bg-primary/10 ring-1 ring-primary/30 shadow-sm'
                  : 'hover:bg-secondary',
              ].join(' ')}
            >
              {/* Color-coded indicator */}
              <span
                style={{ backgroundColor: board.color }}
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p
                    className={[
                      'flex-1 truncate text-sm font-semibold',
                      isActive ? 'text-primary font-bold' : 'text-slate-800',
                    ].join(' ')}
                  >
                    {board.name || 'Untitled Board'}
                  </p>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Updated {relativeTime}
                </p>
              </div>

              {/* Actions panel */}
              <div className="flex items-center gap-1 shrink-0 md:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition duration-150">
                <button
                  type="button"
                  onClick={(e) => startRename(board.id, e)}
                  title="Rename board"
                  aria-label={`Rename "${board.name}"`}
                  className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Are you sure you want to delete "${board.name}"?`)) {
                      deleteWhiteboard(board.id);
                    }
                  }}
                  title="Delete board"
                  aria-label={`Delete "${board.name}"`}
                  className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {search && filteredBoards.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No boards match &ldquo;{search}&rdquo;
          </p>
        )}
      </div>
    </aside>
  );
}
