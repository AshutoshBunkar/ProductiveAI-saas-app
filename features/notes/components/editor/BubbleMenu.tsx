'use client';

import { Glass } from "@/app/components/Glass";

import { useRef, useState, useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Link,
  Sparkles,
  Strikethrough,
  Underline,
  Highlighter,
} from 'lucide-react';
import { AiRefineMenu } from './AiRefineMenu';

interface NotesBubbleMenuProps {
  editor: Editor;
}

export function NotesBubbleMenu({ editor }: NotesBubbleMenuProps) {
  const [showAiMenu, setShowAiMenu] = useState(false);
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function update() {
      const { from, to } = editor.state.selection;
      if (from === to) {
        setVisible(false);
        return;
      }
      // Get DOM selection to position menu
      const domSelection = window.getSelection();
      if (!domSelection || domSelection.rangeCount === 0) {
        setVisible(false);
        return;
      }
      const range = domSelection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0) {
        setVisible(false);
        return;
      }
      setPosition({
        top: Math.max(8, rect.top - 56),
        left: Math.max(Math.min(174, window.innerWidth / 2), Math.min(window.innerWidth - 174, rect.left + rect.width / 2)),
      });
      setVisible(true);
    }

    editor.on('selectionUpdate', update);
    editor.on('focus', update);
    let blurTimer: ReturnType<typeof setTimeout>;
    function onBlur() {
      clearTimeout(blurTimer);
      // Small delay to allow click on menu buttons
      blurTimer = setTimeout(() => {
        if (!editor.isFocused && !menuRef.current?.contains(document.activeElement)) {
          setVisible(false);
          setShowAiMenu(false);
        }
      }, 150);
    }
    editor.on('blur', onBlur);

    return () => {
      clearTimeout(blurTimer);
      editor.off('blur', onBlur);
      editor.off('focus', update);
      editor.off('selectionUpdate', update);
    };
  }, [editor]);

  function handleLink() {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL:', prev ?? '');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url, target: '_blank' })
        .run();
    }
  }

  if (!visible) return null;

  return (
    <div
      ref={menuRef}
      className="fixed z-50 -translate-x-1/2"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(e) => e.preventDefault()} // prevent editor losing focus
    >
      <div className="glass-host editor-bubble relative flex items-center gap-0.5 rounded-full px-1.5 py-1">
        <Glass />
        <BubbleButton
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </BubbleButton>
        <BubbleButton
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </BubbleButton>
        <BubbleButton
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <Underline className="h-3.5 w-3.5" />
        </BubbleButton>
        <BubbleButton
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </BubbleButton>

        <div className="mx-1 h-5 w-px bg-border" />

        <BubbleButton
          active={editor.isActive('highlight')}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          title="Highlight"
        >
          <Highlighter className="h-3.5 w-3.5" />
        </BubbleButton>
        <BubbleButton
          active={editor.isActive('link')}
          onClick={handleLink}
          title="Link"
        >
          <Link className="h-3.5 w-3.5" />
        </BubbleButton>

        <div className="mx-1 h-5 w-px bg-border" />

        {/* AI Refine */}
        <div className="relative">
          <button
            type="button"
            title="AI Refine"
            onClick={() => setShowAiMenu((v) => !v)}
            className="flex h-7 items-center gap-1.5 rounded-full bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Sparkles className="h-3 w-3" />
            AI Refine
          </button>
          {showAiMenu && (
            <div className="absolute right-0 top-full z-50 mt-1">
              <AiRefineMenu
                editor={editor}
                onClose={() => setShowAiMenu(false)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BubbleButton({
  children,
  active,
  onClick,
  title,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      onClick={onClick}
      className={[
        'grid size-8 place-items-center rounded-full text-sm transition-colors duration-100',
        active
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
