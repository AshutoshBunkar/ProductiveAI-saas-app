"use client";

import type { Editor } from "@tiptap/react";
import { useDictation } from "@/features/ai-assistant/lib/useDictation";

export function useAssemblyAIStreaming(save: (content: string) => void, noteId?: string | number | null) {
  const { phase, startRecording, ...state } = useDictation(noteId);
  return {
    ...state,
    isRecording: phase !== "idle",
    startRecording: (editor: Editor) => startRecording(text => {
      if (editor.isDestroyed) return;
      editor.chain().focus().insertContentAt(editor.state.selection.from, {
        type: "text", text: text + " ",
      }).run();
      save(JSON.stringify(editor.getJSON()));
    }),
  };
}
