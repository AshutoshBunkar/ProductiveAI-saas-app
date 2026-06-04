import { useCallback, useEffect, useRef, useState } from 'react';
import { useNotesStore } from '../store';
import type { SaveStatus } from '../types';

const DEBOUNCE_MS = 800;

export function useAutoSave(noteId: string | null) {
  const updateNote = useNotesStore((s) => s.updateNote);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(
    (content: string) => {
      if (!noteId) return;

      setSaveStatus('saving');

      if (timerRef.current) clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        updateNote(noteId, { content });
        setSaveStatus('saved');

        // Reset to idle after 2 s
        timerRef.current = setTimeout(() => {
          setSaveStatus('idle');
        }, 2000);
      }, DEBOUNCE_MS);
    },
    [noteId, updateNote]
  );

  const saveTitle = useCallback(
    (title: string) => {
      if (!noteId) return;
      updateNote(noteId, { title });
    },
    [noteId, updateNote]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { save, saveTitle, saveStatus };
}
