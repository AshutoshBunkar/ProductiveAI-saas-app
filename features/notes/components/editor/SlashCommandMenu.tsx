'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  CheckSquare,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image,
  List,
  ListOrdered,
  Minus,
  Quote,
  SeparatorHorizontal,
  Table,
  Type,
  Zap,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';

export interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  keywords: string[];
  execute: (editor: Editor) => void;
}

export function getSlashCommands(editor: Editor): SlashCommandItem[] {
  return [
    {
      id: 'h1',
      label: 'Heading 1',
      description: 'Large section heading',
      icon: <Heading1 className="h-4 w-4" />,
      keywords: ['heading', 'h1', 'large', 'title'],
      execute: (e) =>
        e.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      id: 'h2',
      label: 'Heading 2',
      description: 'Medium section heading',
      icon: <Heading2 className="h-4 w-4" />,
      keywords: ['heading', 'h2', 'medium', 'subtitle'],
      execute: (e) =>
        e.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      id: 'h3',
      label: 'Heading 3',
      description: 'Small section heading',
      icon: <Heading3 className="h-4 w-4" />,
      keywords: ['heading', 'h3', 'small'],
      execute: (e) =>
        e.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      id: 'bullet',
      label: 'Bullet List',
      description: 'Create a simple bulleted list',
      icon: <List className="h-4 w-4" />,
      keywords: ['bullet', 'list', 'unordered', 'ul'],
      execute: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      id: 'ordered',
      label: 'Numbered List',
      description: 'Create a numbered list',
      icon: <ListOrdered className="h-4 w-4" />,
      keywords: ['numbered', 'ordered', 'ol', 'list'],
      execute: (e) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      id: 'checklist',
      label: 'Checklist',
      description: 'Track tasks with a to-do list',
      icon: <CheckSquare className="h-4 w-4" />,
      keywords: ['checklist', 'todo', 'task', 'checkbox'],
      execute: (e) => e.chain().focus().toggleTaskList().run(),
    },
    {
      id: 'quote',
      label: 'Quote',
      description: 'Capture a quote or callout',
      icon: <Quote className="h-4 w-4" />,
      keywords: ['quote', 'blockquote', 'callout'],
      execute: (e) => e.chain().focus().toggleBlockquote().run(),
    },
    {
      id: 'divider',
      label: 'Divider',
      description: 'Add a horizontal rule',
      icon: <Minus className="h-4 w-4" />,
      keywords: ['divider', 'rule', 'separator', 'hr'],
      execute: (e) => e.chain().focus().setHorizontalRule().run(),
    },
    {
      id: 'code',
      label: 'Code Block',
      description: 'Display code with syntax highlighting',
      icon: <Code2 className="h-4 w-4" />,
      keywords: ['code', 'pre', 'codeblock', 'snippet'],
      execute: (e) => e.chain().focus().toggleCodeBlock().run(),
    },
    {
      id: 'callout',
      label: 'Callout',
      description: 'Highlight important information',
      icon: <Zap className="h-4 w-4" />,
      keywords: ['callout', 'highlight', 'important', 'info', 'note'],
      execute: (e) =>
        e
          .chain()
          .focus()
          .setBlockquote()
          .run(),
    },
    {
      id: 'table',
      label: 'Table',
      description: 'Insert a table',
      icon: <Table className="h-4 w-4" />,
      keywords: ['table', 'grid', 'spreadsheet'],
      execute: (e) =>
        e
          .chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
    {
      id: 'image',
      label: 'Image',
      description: 'Upload or embed an image',
      icon: <Image className="h-4 w-4" />,
      keywords: ['image', 'photo', 'picture', 'img'],
      execute: (e) => {
        const url = window.prompt('Enter image URL:');
        if (url) {
          e.chain().focus().setImage({ src: url }).run();
        }
      },
    },
    {
      id: 'paragraph',
      label: 'Paragraph',
      description: 'Regular paragraph text',
      icon: <AlignLeft className="h-4 w-4" />,
      keywords: ['paragraph', 'text', 'body', 'normal'],
      execute: (e) => e.chain().focus().setParagraph().run(),
    },
  ];
}

interface SlashMenuProps {
  items: SlashCommandItem[];
  selectedIndex: number;
  onSelect: (item: SlashCommandItem) => void;
}

export function SlashMenu({ items, selectedIndex, onSelect }: SlashMenuProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (items.length === 0) {
    return (
      <div className="slash-menu w-64 rounded-xl border border-border bg-card p-3 shadow-[var(--shadow-panel)]">
        <p className="text-sm text-muted-foreground text-center">No commands found</p>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Slash commands"
      className="slash-menu w-64 overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-panel)]"
    >
      <div className="max-h-80 overflow-y-auto p-1">
        {items.map((item, i) => (
          <div
            key={item.id}
            role="option"
            aria-selected={i === selectedIndex}
            data-index={i}
            onClick={() => onSelect(item)}
            className={[
              'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-100',
              i === selectedIndex ? 'bg-primary/10 text-primary' : 'hover:bg-secondary',
            ].join(' ')}
          >
            <span
              className={[
                'grid h-8 w-8 shrink-0 place-items-center rounded-lg border',
                i === selectedIndex
                  ? 'border-primary/30 bg-primary/10 text-primary'
                  : 'border-border bg-secondary text-slate-600',
              ].join(' ')}
            >
              {item.icon}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{item.label}</p>
              <p className="text-xs text-muted-foreground truncate">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
