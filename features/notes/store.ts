import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { Note, NoteColor } from './types';

export function generateId(): string {
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

const DEFAULT_CONTENT = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph' }],
});

type NotesState = import("./sync").Snapshot;

interface NotesActions {
  createNote: () => string;
  updateNote: (id: string, patch: Partial<Pick<Note, 'title' | 'content'>>) => void;
  deleteNote: (id: string) => void;
  restoreNote: (id: string) => void;
  permanentlyDeleteNote: (id: string) => void;
  pinNote: (id: string, pinned: boolean) => void;
  duplicateNote: (id: string) => void;
  setNoteColor: (id: string, color: NoteColor) => void;
  setActiveNote: (id: string | null) => void;
}

export const useNotesStore = create<NotesState & NotesActions>()(
  persist(
    immer((set) => ({
      revisions: {}, pending: {},
      notes: [],
      activeNoteId: null,

      createNote() {
        const id = generateId();
        const ts = now();
        set((state) => {
          state.pending[id] = true;
          state.notes.unshift({
            id,
            title: 'Untitled',
            content: DEFAULT_CONTENT,
            color: 'default',
            isPinned: false,
            isDeleted: false,
            createdAt: ts,
            updatedAt: ts,
          });
          state.activeNoteId = id;
        });
        return id;
      },

      updateNote(id, patch) {
        set((state) => {
          const note = state.notes.find((n) => n.id === id);
          if (!note) return;
          if (patch.title !== undefined) note.title = patch.title;
          if (patch.content !== undefined) note.content = patch.content;
          state.pending[id] = true;
          note.updatedAt = now();
        });
      },

      deleteNote(id) {
        set((state) => {
          const note = state.notes.find((n) => n.id === id);
          if (!note) return;
          note.isDeleted = true;
          state.pending[id] = true;
          note.updatedAt = now();
          if (state.activeNoteId === id) {
            const next = state.notes.find((n) => !n.isDeleted && n.id !== id);
            state.activeNoteId = next?.id ?? null;
          }
        });
      },

      restoreNote(id) {
        set((state) => {
          const note = state.notes.find((n) => n.id === id);
          if (!note) return;
          note.isDeleted = false;
          state.pending[id] = true;
          note.updatedAt = now();
        });
      },

      permanentlyDeleteNote(id) {
        set((state) => {
          state.pending[id] = true;
          state.notes = state.notes.filter((n) => n.id !== id);
          if (state.activeNoteId === id) state.activeNoteId = null;
        });
      },

      pinNote(id, pinned) {
        set((state) => {
          const note = state.notes.find((n) => n.id === id);
          if (!note) return;
          note.isPinned = pinned;
          state.pending[id] = true;
          note.updatedAt = now();
        });
      },

      duplicateNote(id) {
        set((state) => {
          const source = state.notes.find((n) => n.id === id);
          if (!source) return;
          const newId = generateId();
          const ts = now();
          const copy: Note = {
            ...JSON.parse(JSON.stringify(source)),
            id: newId,
            title: `${source.title} (copy)`,
            isPinned: false,
            isDeleted: false,
            createdAt: ts,
            updatedAt: ts,
          };
          const idx = state.notes.findIndex((n) => n.id === id);
          state.pending[newId] = true;
          state.notes.splice(idx + 1, 0, copy);
          state.activeNoteId = newId;
        });
      },

      setNoteColor(id, color) {
        set((state) => {
          const note = state.notes.find((n) => n.id === id);
          if (!note) return;
          note.color = color;
          state.pending[id] = true;
          note.updatedAt = now();
        });
      },

      setActiveNote(id) {
        set((state) => {
          state.activeNoteId = id;
        });
      },
    })),
    {
      name: 'mosaic-notes-v1',
      skipHydration: true,
      merge: (saved, current) => ({
        ...current, revisions: {}, pending: {}, notes: [], activeNoteId: null, ...(saved ?? {}),
      }),
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// ─── Selectors ────────────────────────────────────────────────────────────────

export function selectActiveNote(state: NotesState & NotesActions) {
  return state.notes.find((n) => n.id === state.activeNoteId) ?? null;
}

export function selectVisibleNotes(state: NotesState & NotesActions) {
  const active = state.notes.filter((n) => !n.isDeleted);
  const pinned = active.filter((n) => n.isPinned).sort(byUpdatedAt);
  const rest = active.filter((n) => !n.isPinned).sort(byUpdatedAt);
  return { pinned, rest };
}

export function selectTrashedNotes(state: NotesState & NotesActions) {
  return state.notes.filter((n) => n.isDeleted).sort(byUpdatedAt);
}

function byUpdatedAt(a: Note, b: Note) {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}
