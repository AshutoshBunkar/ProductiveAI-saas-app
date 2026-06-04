'use client';

import { useRef, useState } from 'react';
import { MoreHorizontal, Pin } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { Note, NoteColor } from '../types';
import { NoteContextMenu } from './NoteContextMenu';
import { NOTE_COLORS } from './ColorPicker';

interface NoteItemProps {
  note: Note;
  isActive: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onPin: () => void;
  onDelete: () => void;
  onColorChange: (color: NoteColor) => void;
}

export function NoteItem({
  note,
  isActive,
  onSelect,
  onRename,
  onDuplicate,
  onPin,
  onDelete,
  onColorChange,
}: NoteItemProps) {
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  const colorInfo = NOTE_COLORS.find((c) => c.value === note.color);

  function openMenu(e: React.MouseEvent) {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setMenuPos({ x: rect.left, y: rect.bottom + 4 });
  }

  function handleContextMenu(e: React.MouseEvent) {
    e.preventDefault();
    setMenuPos({ x: e.clientX, y: e.clientY });
  }

  const relativeTime = formatDistanceToNow(new Date(note.updatedAt), {
    addSuffix: true,
  });

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onContextMenu={handleContextMenu}
        onClick={onSelect}
        onKeyDown={(e) => e.key === 'Enter' && onSelect()}
        aria-current={isActive ? 'true' : undefined}
        className={[
          'group relative flex items-start gap-2.5 rounded-xl p-3 text-left transition-all duration-150 cursor-pointer select-none',
          isActive
            ? 'bg-primary/10 ring-1 ring-primary/30 shadow-sm'
            : 'hover:bg-secondary',
        ].join(' ')}
      >
        {/* Color dot */}
        <span
          className={[
            'mt-1 h-2 w-2 shrink-0 rounded-full',
            colorInfo?.dot ?? 'bg-slate-300',
          ].join(' ')}
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              className={[
                'flex-1 truncate text-sm font-semibold',
                isActive ? 'text-primary' : 'text-slate-800',
              ].join(' ')}
            >
              {note.title || 'Untitled'}
            </p>
            {note.isPinned && (
              <Pin
                className="h-3 w-3 shrink-0 text-amber-500 fill-amber-400"
                aria-label="Pinned"
              />
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{relativeTime}</p>
        </div>

        {/* More button */}
        <button
          ref={moreRef}
          type="button"
          onClick={openMenu}
          aria-label="Note actions"
          className="shrink-0 rounded-md p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-700 focus:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {menuPos && (
        <NoteContextMenu
          note={note}
          position={menuPos}
          onClose={() => setMenuPos(null)}
          onRename={onRename}
          onDuplicate={onDuplicate}
          onPin={onPin}
          onDelete={onDelete}
          onColorChange={onColorChange}
        />
      )}
    </>
  );
}
