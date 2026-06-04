'use client';

import { useEffect, useRef } from 'react';
import {
  Copy,
  Edit3,
  ExternalLink,
  Pin,
  PinOff,
  Trash2,
} from 'lucide-react';
import type { Note, NoteColor } from '../types';
import { ColorPicker } from './ColorPicker';

interface NoteContextMenuProps {
  note: Note;
  position: { x: number; y: number };
  onClose: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onPin: () => void;
  onDelete: () => void;
  onColorChange: (color: NoteColor) => void;
}

export function NoteContextMenu({
  note,
  position,
  onClose,
  onRename,
  onDuplicate,
  onPin,
  onDelete,
  onColorChange,
}: NoteContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Clamp to viewport
  const left = Math.min(position.x, window.innerWidth - 220);
  const top = Math.min(position.y, window.innerHeight - 280);

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Note actions"
      className="notes-context-menu fixed z-[200] w-52 rounded-xl border border-border bg-card shadow-[var(--shadow-panel)] animate-context-in overflow-hidden"
      style={{ left, top }}
    >
      <div className="p-1">
        <MenuItem
          icon={<Edit3 className="h-3.5 w-3.5" />}
          label="Rename"
          onClick={() => { onRename(); onClose(); }}
        />
        <MenuItem
          icon={<Copy className="h-3.5 w-3.5" />}
          label="Duplicate"
          onClick={() => { onDuplicate(); onClose(); }}
        />
        <MenuItem
          icon={note.isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          label={note.isPinned ? 'Unpin' : 'Pin to top'}
          onClick={() => { onPin(); onClose(); }}
        />
      </div>

      <div className="border-t border-border">
        <ColorPicker
          value={note.color}
          onChange={(color) => { onColorChange(color); onClose(); }}
        />
      </div>

      <div className="border-t border-border p-1">
        <MenuItem
          icon={<Trash2 className="h-3.5 w-3.5" />}
          label="Move to trash"
          onClick={() => { onDelete(); onClose(); }}
          danger
        />
      </div>
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={[
        'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-150',
        danger
          ? 'text-rose-600 hover:bg-rose-50'
          : 'text-slate-700 hover:bg-secondary',
      ].join(' ')}
    >
      {icon}
      {label}
    </button>
  );
}
