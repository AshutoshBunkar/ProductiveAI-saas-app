'use client';

import { useRef, useState } from 'react';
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
import { Clock, FileText, Mic, MicOff, Type } from 'lucide-react';

// STT hook
import { useAssemblyAIStreaming } from '../../hooks/useAssemblyAIStreaming';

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
  const { save, saveTitle } = useAutoSave(activeNote?.id ?? null);

  const [slashState, setSlashState] = useState<SlashState | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);

  // ── Speech-to-Text ───────────────────────────────────────────────────────
  const {
    isRecording,
    livePreview,
    error: sttError,
    startRecording,
    stopRecording,
  } = useAssemblyAIStreaming(save, activeNote?.id);

  const titleRef = useRef<HTMLInputElement>(null);

  const slashExtension = buildSlashExtension(next => { setSlashIndex(0); setSlashState(next); });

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

  function handleSlashKey(e: React.KeyboardEvent) {
    if (!slashState?.active || !editor) return;

    const commands = getSlashCommands();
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
  }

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

  if (!activeNote) {
    return <EmptyState />;
  }

  const colorInfo = NOTE_COLORS.find((c) => c.value === activeNote.color);
  const wordCount = editor?.storage.characterCount?.words() ?? 0;
  const relativeTime = formatDistanceToNow(new Date(activeNote.updatedAt), {
    addSuffix: true,
  });

  const allCommands = editor ? getSlashCommands() : [];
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
      <div className="editor-meta bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>Edited {relativeTime}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Type className="h-3.5 w-3.5" />
              <span>{wordCount} words</span>
            </div>

            {/* Speak to Note button */}
            {editor && (
              <button
                id="speak-to-note-btn"
                type="button"
                onClick={() =>
                  isRecording ? stopRecording() : startRecording(editor)
                }
                title={isRecording ? 'Stop recording' : 'Speak to Note'}
                aria-label={isRecording ? 'Stop recording' : 'Speak to Note'}
                className={[
                  'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 select-none',
                  isRecording
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200 hover:bg-rose-600'
                    : 'bg-secondary text-primary hover:bg-accent border border-border',
                ].join(' ')}
              >
                {isRecording ? (
                  <>
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                    </span>
                    <MicOff className="h-3.5 w-3.5" />
                    Stop
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    Speak to Note
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Live preview strip */}
        {(livePreview || sttError) && (
          <div
            className={[
              'px-6 pb-2 text-xs',
              sttError ? 'text-rose-600' : 'text-primary italic',
            ].join(' ')}
            aria-live="polite"
            aria-atomic="true"
          >
            {sttError ? (
              <span className="flex items-center gap-1">
                <MicOff className="h-3 w-3 shrink-0" />
                {sttError}
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                </span>
                {livePreview}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Toolbar */}
      {editor && <EditorToolbar editor={editor} />}

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-5 py-6 sm:p-8">
          {/* Editable title */}
          <input
            ref={titleRef}
            value={activeNote.title}
            maxLength={4096}
            onChange={e => saveTitle(e.target.value)}
            placeholder="Untitled"
            className="notes-title-input mb-6 w-full bg-transparent workspace-hero text-foreground outline-none placeholder:text-muted-foreground"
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
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-secondary text-primary shadow-sm">
        <FileText className="h-8 w-8" />
      </span>
      <div>
        <p className="text-lg font-semibold text-foreground">Notes</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Open a note or start a new one to capture ideas, checklists and links.
        </p>
      </div>
      <button
        type="button"
        onClick={createNote}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:-translate-y-0.5"
      >
        Create new note
      </button>
    </div>
  );
}
