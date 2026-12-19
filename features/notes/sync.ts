import type { Note } from "./types";

export type Snapshot = {
  notes: Note[];
  activeNoteId: string | null;
  revisions: Record<string, number>;
  pending: Record<string, boolean>;
};
export type RemoteNote = { noteId: string; revision: number; document: Note | null };

export function pendingChanges(state: Snapshot): RemoteNote[] {
  const byId = new Map(state.notes.map(note => [note.id, note]));
  const ids = new Set(Object.keys(state.pending));
  // Scoped browser notes from before cloud sync have no revision.
  for (const note of state.notes) if (!state.revisions[note.id]) ids.add(note.id);
  return Array.from(ids, noteId => ({
    noteId, document: byId.get(noteId) ?? null, revision: state.revisions[noteId] ?? 0,
  }));
}

function same(a: Note | null, b: Note | null) {
  if (!a || !b) return a === b;
  return (Object.keys(a) as (keyof Note)[]).every(key => a[key] === b[key]);
}

export function reconcile(state: Snapshot, remote: RemoteNote[], newId: () => string) {
  const notes = new Map(state.notes.map(note => [note.id, note]));
  const revisions = { ...state.revisions };
  const pending = { ...state.pending };
  let activeNoteId = state.activeNoteId;
  let conflicts = 0;
  for (const { noteId, document, revision } of remote) {
    if (revision <= (revisions[noteId] ?? 0)) continue;
    const local = notes.get(noteId) ?? null;
    if ((pending[noteId] || (local && !revisions[noteId])) && !same(local, document)) {
      // Preserve conflicting edits independently. A stale deletion never wins.
      conflicts++;
      if (local) {
        const id = newId();
        notes.set(id, { ...local, id, isDeleted: false, title: local.title + " (recovered copy)" });
        pending[id] = true;
        if (activeNoteId === noteId) activeNoteId = id;
      }
    }
    if (document) notes.set(noteId, document);
    else notes.delete(noteId);
    revisions[noteId] = revision;
    delete pending[noteId];
  }
  if (activeNoteId && (!notes.has(activeNoteId) || notes.get(activeNoteId)?.isDeleted)) activeNoteId = null;
  return { snapshot: { notes: [...notes.values()], activeNoteId, revisions, pending }, conflicts };
}

// If another edit happened during the request it still needs to be sent.
export function acknowledge(state: Snapshot, sent: RemoteNote, revision: number) {
  const pending = { ...state.pending };
  const current = state.notes.find(n => n.id === sent.noteId) ?? null;
  if (same(current, sent.document)) delete pending[sent.noteId];
  else pending[sent.noteId] = true;
  return { revisions: { ...state.revisions, [sent.noteId]: revision }, pending };
}
