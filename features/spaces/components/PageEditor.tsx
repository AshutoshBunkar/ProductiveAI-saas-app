"use client";

import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useState, useRef } from "react";
import { updatePageContent } from "../actions";
import { pageSaver, type SaveState } from "../pageSaver";

interface Props {
  pageId: number;
  initialTitle: string;
  initialContent: unknown;
  initialUpdatedAt: number;
  archived: boolean;
}

export function PageEditor({ pageId, initialTitle, initialContent, initialUpdatedAt, archived }: Props) {
  const title = useRef(initialTitle);
  const [status, setStatus] = useState<SaveState>("Saved");
  const [saver] = useState(() => pageSaver(initialUpdatedAt,
    (version, draft) => updatePageContent(pageId, version, draft.title, draft.content), setStatus));

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (saver.dirty()) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    function flush() { if (document.hidden) void saver.flush(); }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", flush);
      void saver.flush();
    };
  }, [saver]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !archived,
    extensions: [StarterKit, Placeholder.configure({ placeholder: "Start typing your page content here..." })],
    content: (initialContent as JSONContent | null) ?? "",
    onUpdate: ({ editor }) => saver.change({ title: title.current, content: editor.getJSON() }),
    onBlur: () => { void saver.flush(); },
    editorProps: {
      attributes: { class: "prose prose-purple max-w-none focus:outline-none min-h-[500px]" },
    },
  });

  return (
    <div className="flex-1 overflow-y-auto bg-white rounded-2xl shadow-sm border border-gray-100 mt-4 p-8">
      <input
        aria-label="Page title"
        defaultValue={initialTitle}
        onChange={event => {
          title.current = event.target.value;
          if (editor) saver.change({ title: title.current, content: editor.getJSON() });
        }}
        onBlur={() => void saver.flush()}
        className="w-full text-4xl font-bold text-gray-900 border-none focus:outline-none mb-4"
        placeholder="Page title"
        readOnly={archived || !editor}
      />
      <div role="status" className="text-sm text-gray-600 mb-8 border-b border-gray-100 pb-4">
        {archived ? "Archived · Read only" : status}
        {status === "Save failed" && <button onClick={() => void saver.flush()} className="ml-2 underline">Retry</button>}
        {status === "Page changed" && " · Your edits are unsaved. Copy them before reloading the latest version."}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
