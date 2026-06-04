'use client';

import type { Editor } from '@tiptap/react';
import {
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Highlighter,
  Palette,
} from 'lucide-react';

interface EditorToolbarProps {
  editor: Editor;
}

const TEXT_COLORS = [
  { value: '#ef4444', label: 'Red', className: 'bg-red-500' },
  { value: '#f97316', label: 'Orange', className: 'bg-orange-500' },
  { value: '#eab308', label: 'Yellow', className: 'bg-yellow-500' },
  { value: '#22c55e', label: 'Green', className: 'bg-green-500' },
  { value: '#3b82f6', label: 'Blue', className: 'bg-blue-500' },
  { value: '#8b5cf6', label: 'Violet', className: 'bg-violet-500' },
  { value: '#ec4899', label: 'Pink', className: 'bg-pink-500' },
  { value: '#0f172a', label: 'Dark', className: 'bg-slate-900' },
];

export function EditorToolbar({ editor }: EditorToolbarProps) {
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

  return (
    <div
      role="toolbar"
      aria-label="Editor formatting toolbar"
      className="notes-toolbar sticky top-0 z-20 flex flex-wrap items-center gap-0.5 border-b border-border bg-[hsl(var(--sidebar))] px-3 py-2"
    >
      {/* History */}
      <ToolbarButton
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo"
      >
        <Undo2 className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo"
      >
        <Redo2 className="h-3.5 w-3.5" />
      </ToolbarButton>

      <Divider />

      {/* Headings */}
      <ToolbarButton
        active={editor.isActive('heading', { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        title="Heading 1"
      >
        <Heading1 className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Heading 2"
      >
        <Heading2 className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        title="Heading 3"
      >
        <Heading3 className="h-3.5 w-3.5" />
      </ToolbarButton>

      <Divider />

      {/* Inline marks */}
      <ToolbarButton
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold"
      >
        <Bold className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic"
      >
        <Italic className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Underline"
      >
        <Underline className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough"
      >
        <Strikethrough className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('code')}
        onClick={() => editor.chain().focus().toggleCode().run()}
        title="Inline Code"
      >
        <Code className="h-3.5 w-3.5" />
      </ToolbarButton>

      <Divider />

      {/* Highlight */}
      <ToolbarButton
        active={editor.isActive('highlight')}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
        title="Highlight"
      >
        <Highlighter className="h-3.5 w-3.5" />
      </ToolbarButton>

      {/* Text color picker */}
      <div className="relative group">
        <ToolbarButton title="Text Color">
          <Palette className="h-3.5 w-3.5" />
        </ToolbarButton>
        <div className="absolute left-0 top-full z-30 mt-1 hidden group-hover:block group-focus-within:block">
          <div className="flex gap-1 rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-panel)]">
            <button
              type="button"
              title="Default color"
              onClick={() => editor.chain().focus().unsetColor().run()}
              className="h-5 w-5 rounded-full bg-slate-900 ring-offset-1 hover:ring-2 hover:ring-slate-600 transition"
              aria-label="Default text color"
            />
            {TEXT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                onClick={() =>
                  editor.chain().focus().setColor(c.value).run()
                }
                className={`h-5 w-5 rounded-full ${c.className} ring-offset-1 hover:ring-2 hover:ring-slate-600 transition`}
                aria-label={`${c.label} text color`}
              />
            ))}
          </div>
        </div>
      </div>

      <Divider />

      {/* Lists */}
      <ToolbarButton
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bullet List"
      >
        <List className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Numbered List"
      >
        <ListOrdered className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('taskList')}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        title="Checklist"
      >
        <CheckSquare className="h-3.5 w-3.5" />
      </ToolbarButton>

      <Divider />

      {/* Block formats */}
      <ToolbarButton
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Quote"
      >
        <Quote className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code Block"
      >
        <Code2 className="h-3.5 w-3.5" />
      </ToolbarButton>

      <Divider />

      {/* Link */}
      <ToolbarButton
        active={editor.isActive('link')}
        onClick={handleLink}
        title="Link"
      >
        <Link className="h-3.5 w-3.5" />
      </ToolbarButton>
    </div>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />;
}

function ToolbarButton({
  children,
  active,
  disabled,
  onClick,
  title,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={[
        'grid h-7 w-7 place-items-center rounded-lg text-sm transition-colors duration-100 disabled:opacity-40 disabled:cursor-not-allowed',
        active
          ? 'bg-primary text-white'
          : 'text-slate-600 hover:bg-secondary hover:text-slate-900',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
