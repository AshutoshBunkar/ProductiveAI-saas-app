'use client';

import { Glass } from "@/app/components/Glass";

import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Trash,
  Trash2,
  X,
} from 'lucide-react';
import { useNotesStore } from '../store';
import type { Note, NoteColor } from '../types';
import { NoteItem } from './NoteItem';

interface NotesSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotesSidebar({ isOpen, onClose }: NotesSidebarProps) {
  const [search, setSearch] = useState('');
  const [trashOpen, setTrashOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const renameRef = useRef<HTMLInputElement>(null);

  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const notes = useNotesStore((s) => s.notes);

  // Derive pinned / rest / trashed via useMemo so Zustand's getSnapshot
  // always gets the same object reference when notes haven't changed.
  const { pinned, rest } = useMemo(() => {
    const active = notes.filter((n) => !n.isDeleted);
    return {
      pinned: active.filter((n) => n.isPinned).sort(byUpdatedAt),
      rest: active.filter((n) => !n.isPinned).sort(byUpdatedAt),
    };
  }, [notes]);

  const trashed = useMemo(
    () => notes.filter((n) => n.isDeleted).sort(byUpdatedAt),
    [notes]
  );

  const createNote = useNotesStore((s) => s.createNote);
  const setActiveNote = useNotesStore((s) => s.setActiveNote);
  const updateNote = useNotesStore((s) => s.updateNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);
  const restoreNote = useNotesStore((s) => s.restoreNote);
  const permanentlyDeleteNote = useNotesStore((s) => s.permanentlyDeleteNote);
  const pinNote = useNotesStore((s) => s.pinNote);
  const duplicateNote = useNotesStore((s) => s.duplicateNote);
  const setNoteColor = useNotesStore((s) => s.setNoteColor);

  const query = search.toLowerCase();
  const filterNotes = (notes: typeof pinned) =>
    query ? notes.filter((n) => n.title.toLowerCase().includes(query)) : notes;

  const filteredPinned = filterNotes(pinned);
  const filteredRest = filterNotes(rest);

  function handleNewNote() {
    createNote();
    onClose();
  }

  function startRename(id: string) {
    setRenamingId(id);
    setTimeout(() => renameRef.current?.select(), 50);
  }

  function commitRename(id: string, title: string) {
    updateNote(id, { title: title.trim() || 'Untitled' });
    setRenamingId(null);
  }

  const allVisible = [...filteredPinned, ...filteredRest];
  const hasNotes = allVisible.length > 0 || trashed.length > 0;

  return (
    <aside
      className="notes-sidebar editor-list w-full"
      aria-label="Notes sidebar" inert={!isOpen}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-secondary text-primary">
            <FileText className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Notes</h2>
        </div>
        <button
          type="button"
          onClick={handleNewNote}
          aria-label="New note"
          title="New note"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <label className="glass-host liquid-search relative flex h-11 items-center gap-2 rounded-full border border-border px-3 text-sm text-muted-foreground">
          <Glass />
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input
            type="search"
            placeholder="Search notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground text-sm"
            aria-label="Search notes"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="shrink-0 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
        {!hasNotes && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary text-muted-foreground">
              <FileText className="h-6 w-6" />
            </span>
            <p className="text-sm text-muted-foreground">No notes yet</p>
            <button
              type="button"
              onClick={handleNewNote}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              Create first note
            </button>
          </div>
        )}

        {/* Pinned section */}
        {filteredPinned.length > 0 && (
          <section>
            <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pinned
            </p>
            {filteredPinned.map((note) =>
              renamingId === note.id ? (
                <div key={note.id} className="px-2 py-1">
                  <input
                    ref={renameRef}
                    defaultValue={note.title}
                    className="w-full rounded-lg border border-primary bg-card px-3 py-1.5 text-sm font-semibold text-foreground outline-none shadow-sm"
                    onBlur={(e) => commitRename(note.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(note.id, e.currentTarget.value);
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    autoFocus
                  />
                </div>
              ) : (
                <NoteItem
                  key={note.id}
                  note={note}
                  isActive={activeNoteId === note.id}
                  onSelect={() => { setActiveNote(note.id); onClose(); }}
                  onRename={() => startRename(note.id)}
                  onDuplicate={() => duplicateNote(note.id)}
                  onPin={() => pinNote(note.id, !note.isPinned)}
                  onDelete={() => deleteNote(note.id)}
                  onColorChange={(c: NoteColor) => setNoteColor(note.id, c)}
                />
              )
            )}
          </section>
        )}

        {/* All notes section */}
        {filteredRest.length > 0 && (
          <section>
            {filteredPinned.length > 0 && (
              <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Notes
              </p>
            )}
            {filteredRest.map((note) =>
              renamingId === note.id ? (
                <div key={note.id} className="px-2 py-1">
                  <input
                    ref={renameRef}
                    defaultValue={note.title}
                    className="w-full rounded-lg border border-primary bg-card px-3 py-1.5 text-sm font-semibold text-foreground outline-none shadow-sm"
                    onBlur={(e) => commitRename(note.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(note.id, e.currentTarget.value);
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    autoFocus
                  />
                </div>
              ) : (
                <NoteItem
                  key={note.id}
                  note={note}
                  isActive={activeNoteId === note.id}
                  onSelect={() => { setActiveNote(note.id); onClose(); }}
                  onRename={() => startRename(note.id)}
                  onDuplicate={() => duplicateNote(note.id)}
                  onPin={() => pinNote(note.id, !note.isPinned)}
                  onDelete={() => deleteNote(note.id)}
                  onColorChange={(c: NoteColor) => setNoteColor(note.id, c)}
                />
              )
            )}
          </section>
        )}

        {search && allVisible.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No notes match &ldquo;{search}&rdquo;
          </p>
        )}
      </div>

      {/* Trash section */}
      <div className="border-t border-border">
        <button
          type="button"
          onClick={() => setTrashOpen((v) => !v)}
          className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary transition"
          aria-expanded={trashOpen}
        >
          <Trash className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 text-left">Trash</span>
          {trashed.length > 0 && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-muted-foreground">
              {trashed.length}
            </span>
          )}
          {trashOpen ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {trashOpen && (
          <div className="px-2 pb-2 space-y-0.5">
            {trashed.length === 0 ? (
              <p className="px-3 py-3 text-xs text-muted-foreground text-center">
                Trash is empty
              </p>
            ) : (
              trashed.map((note) => (
                <div
                  key={note.id}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-secondary transition group"
                >
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                    {note.title || 'Untitled'}
                  </span>
                  <div className="flex items-center gap-1 md:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                    <button
                      type="button"
                      onClick={() => restoreNote(note.id)}
                      title="Restore note"
                      aria-label={`Restore "${note.title}"`}
                      className="rounded p-1 text-muted-foreground hover:bg-emerald-100 hover:text-emerald-700 transition"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => permanentlyDeleteNote(note.id)}
                      title="Delete permanently"
                      aria-label={`Permanently delete "${note.title}"`}
                      className="rounded p-1 text-muted-foreground hover:bg-rose-100 hover:text-rose-600 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function byUpdatedAt(a: Note, b: Note) {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}
