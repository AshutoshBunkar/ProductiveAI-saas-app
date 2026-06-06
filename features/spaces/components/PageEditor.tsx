"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { useEffect, useState, useCallback, useRef } from 'react';
import { updatePageContent } from '../actions';

interface Props {
  pageId: number;
  initialTitle: string;
  initialContent: any;
}

function useDebounceCallback<T extends (...args: any[]) => any>(callback: T, delay: number) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  return useCallback((...args: Parameters<T>) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  }, [callback, delay]);
}

export function PageEditor({ pageId, initialTitle, initialContent }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [isSaving, setIsSaving] = useState(false);

  const debouncedSave = useDebounceCallback(async (content: any) => {
    setIsSaving(true);
    try {
      await updatePageContent(pageId, content);
    } catch (err) {
      console.error("Failed to save", err);
    } finally {
      setIsSaving(false);
    }
  }, 1000);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Start typing your page content here...",
      }),
    ],
    content: initialContent || '',
    onUpdate: ({ editor }) => {
      debouncedSave(editor.getJSON());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-purple max-w-none focus:outline-none min-h-[500px]',
      },
    },
  });

  return (
    <div className="flex-1 overflow-y-auto bg-white rounded-2xl shadow-sm border border-gray-100 mt-4 p-8">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full text-4xl font-bold text-gray-900 border-none focus:outline-none focus:ring-0 placeholder-gray-300 mb-8"
        placeholder="Page Title"
        readOnly // For now we keep title editing separate or disabled if it's not hooked up to a save action
      />
      <div className="flex items-center text-xs text-gray-400 mb-8 border-b border-gray-100 pb-4">
        {isSaving ? "Saving..." : "All changes saved"}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
