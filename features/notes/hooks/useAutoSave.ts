import { useCallback } from "react";
import { useNotesStore } from "../store";

// Write to the scoped browser cache immediately. Only network writes are delayed.
export function useAutoSave(noteId: string | null) {
  const update = useNotesStore(state => state.updateNote);
  const save = useCallback((content: string) => {
    if (noteId) update(noteId, { content });
  }, [noteId, update]);
  const saveTitle = useCallback((title: string) => {
    if (noteId) update(noteId, { title });
  }, [noteId, update]);
  return { save, saveTitle };
}
