'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';

// Core
import StarterKit from '@tiptap/starter-kit';

// Extensions
import { Underline } from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Highlight } from '@tiptap/extension-highlight';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Link } from '@tiptap/extension-link';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Image } from '@tiptap/extension-image';
import { CharacterCount } from '@tiptap/extension-character-count';
import { HorizontalRule } from '@tiptap/extension-horizontal-rule';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion from '@tiptap/suggestion';
import { createLowlight, common } from 'lowlight';

// Our components
import { EditorToolbar } from './EditorToolbar';
import { NotesBubbleMenu } from './BubbleMenu';
import { getSlashCommands, SlashMenu } from './SlashCommandMenu';

// State
import { useNotesStore, selectActiveNote } from '../../store';
import { useAutoSave } from '../../hooks/useAutoSave';
import { NOTE_COLORS } from '../ColorPicker';

import { formatDistanceToNow } from 'date-fns';
import { CheckCircle2, Clock, FileText, Loader2, Type } from 'lucide-react';

const lowlight = createLowlight(common);

// ─── Safe JSON Parser ──────────────────────────────────────────────────────────

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

function safeParseContent(raw: string | null | undefined) {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    console.warn('[NotesEditor] Failed to parse note content — falling back to empty doc.', raw);
    return EMPTY_DOC;
  }
}

// ─── Slash Command Extension ───────────────────────────────────────────────────

const slashKey = new PluginKey('slash-command');

type SlashState = {
  active: boolean;
  query: string;
  range: { from: number; to: number };
};

function buildSlashExtension(
  setSlashState: React.Dispatch<React.SetStateAction<SlashState | null>>
) {
  return Extension.create({
    name: 'slashCommand',
    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          pluginKey: slashKey,
          char: '/',
          allowSpaces: false,
          startOfLine: false,

          command({ editor, range, props }) {
            props.command(editor, range);
          },

          items({ query }) {
            return [query]; // query is passed as single item; filtering done in UI
          },

          render() {
            return {
              onStart: (props) => {
                setSlashState({
                  active: true,
                  query: props.query,
                  range: props.range,
                });
              },
              onUpdate: (props) => {
                setSlashState({
                  active: true,
                  query: props.query,
                  range: props.range,
                });
              },
              onExit: () => {
                setSlashState(null);
              },
              onKeyDown: ({ event }) => {
                if (['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.key)) {
                  // Let the overlay handle keyboard
                  return false;
                }
                return false;
              },
            };
          },
        }),
      ];
    },
  });
}

// ─── Main Editor Component ─────────────────────────────────────────────────────

export function NotesEditor() {
  const activeNote = useNotesStore(selectActiveNote);
  const updateNote = useNotesStore((s) => s.updateNote);
  const { save, saveTitle, saveStatus } = useAutoSave(activeNote?.id ?? null);

  const [titleValue, setTitleValue] = useState(activeNote?.title ?? '');
  const [slashState, setSlashState] = useState<SlashState | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);

  const titleRef = useRef<HTMLInputElement>(null);
  const prevNoteIdRef = useRef<string | null>(null);

  const slashExtension = buildSlashExtension(setSlashState);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        horizontalRule: false,
        // Disable the two extensions duplicated by our explicit adds below
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: false }),
      Placeholder.configure({
        placeholder: "Press '/' for commands…",
        emptyEditorClass: 'is-editor-empty',
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Image.configure({ allowBase64: false }),
      CharacterCount,
      HorizontalRule,
      CodeBlockLowlight.configure({ lowlight }),
      slashExtension,
    ],
    content: safeParseContent(activeNote?.content),
    onUpdate({ editor }) {
      const json = JSON.stringify(editor.getJSON());
      save(json);
    },
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'notes-editor-content outline-none',
        spellcheck: 'true',
      },
    },
  });

  // Sync editor content when active note changes
  useEffect(() => {
    if (!editor || !activeNote) return;
    if (prevNoteIdRef.current === activeNote.id) return;

    prevNoteIdRef.current = activeNote.id;
    setTitleValue(activeNote.title);

    const content = safeParseContent(activeNote.content) ?? EMPTY_DOC;

    editor.commands.setContent(content, { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNote?.id, editor]);

  // Sync title when switching notes
  useEffect(() => {
    if (activeNote) setTitleValue(activeNote.title);
  }, [activeNote?.id]);

  // Slash commands keyboard handler
  const handleSlashKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (!slashState?.active || !editor) return;

      const commands = getSlashCommands(editor);
      const query = slashState.query.toLowerCase();
      const filtered = commands.filter(
        (c) =>
          c.label.toLowerCase().includes(query) ||
          c.keywords.some((k) => k.includes(query))
      );

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && filtered[slashIndex]) {
        e.preventDefault();
        executeSlashCommand(filtered[slashIndex]);
      } else if (e.key === 'Escape') {
        setSlashState(null);
      }
    },
    [slashState, slashIndex, editor]
  );

  function executeSlashCommand(item: ReturnType<typeof getSlashCommands>[number]) {
    if (!editor || !slashState) return;
    // Delete the slash + query text first
    editor
      .chain()
      .focus()
      .deleteRange(slashState.range)
      .run();
    item.execute(editor);
    setSlashState(null);
    setSlashIndex(0);
  }

  // Reset slash index when query changes
  useEffect(() => {
    setSlashIndex(0);
  }, [slashState?.query]);

  if (!activeNote) {
    return <EmptyState />;
  }

  const colorInfo = NOTE_COLORS.find((c) => c.value === activeNote.color);
  const wordCount = editor?.storage.characterCount?.words() ?? 0;
  const relativeTime = formatDistanceToNow(new Date(activeNote.updatedAt), {
    addSuffix: true,
  });

  const allCommands = editor ? getSlashCommands(editor) : [];
  const slashQuery = slashState?.query.toLowerCase() ?? '';
  const filteredCommands = allCommands.filter(
    (c) =>
      c.label.toLowerCase().includes(slashQuery) ||
      c.keywords.some((k) => k.includes(slashQuery))
  );

  return (
    <div
      className={['notes-editor-shell flex h-full flex-col', colorInfo?.bg ?? ''].join(' ')}
    >
      {/* Editor Header */}
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-3 bg-[hsl(var(--sidebar))]">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>Edited {relativeTime}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Type className="h-3.5 w-3.5" />
            <span>{wordCount} words</span>
          </div>
          <SaveStatus status={saveStatus} />
        </div>
      </div>

      {/* Toolbar */}
      {editor && <EditorToolbar editor={editor} />}

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-8 py-8">
          {/* Editable title */}
          <input
            ref={titleRef}
            value={titleValue}
            onChange={(e) => {
              setTitleValue(e.target.value);
              saveTitle(e.target.value);
            }}
            placeholder="Untitled"
            className="notes-title-input mb-6 w-full bg-transparent text-4xl font-bold text-slate-900 outline-none placeholder:text-slate-300"
            aria-label="Note title"
          />

          {/* Tiptap editor */}
          <div className="relative" onKeyDown={handleSlashKey}>
            {editor && <NotesBubbleMenu editor={editor} />}
            <EditorContent editor={editor} />

            {/* Slash command overlay */}
            {slashState?.active && filteredCommands.length >= 0 && (
              <div className="absolute z-50 mt-1">
                <SlashMenu
                  items={filteredCommands}
                  selectedIndex={slashIndex}
                  onSelect={executeSlashCommand}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────────

function EmptyState() {
  const createNote = useNotesStore((s) => s.createNote);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center p-8">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-rose-100 text-rose-500 shadow-sm">
        <FileText className="h-8 w-8" />
      </span>
      <div>
        <p className="text-lg font-semibold text-slate-800">No note selected</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a note from the sidebar or create a new one.
        </p>
      </div>
      <button
        type="button"
        onClick={createNote}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5"
      >
        Create new note
      </button>
    </div>
  );
}

// ─── Save Status Badge ─────────────────────────────────────────────────────────

function SaveStatus({ status }: { status: 'idle' | 'saving' | 'saved' }) {
  if (status === 'idle') return null;

  return (
    <div
      className={[
        'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all duration-200',
        status === 'saving'
          ? 'bg-amber-50 text-amber-700'
          : 'bg-emerald-50 text-emerald-700',
      ].join(' ')}
    >
      {status === 'saving' ? (
        <>
          <Loader2 className="h-3 w-3 animate-spin" />
          Saving…
        </>
      ) : (
        <>
          <CheckCircle2 className="h-3 w-3" />
          Saved
        </>
      )}
    </div>
  );
}
