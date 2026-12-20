'use client';

import type { NoteColor } from '../types';

export const NOTE_COLORS: { value: NoteColor; label: string; bg: string; dot: string }[] = [
  { value: 'default', label: 'Default',  bg: 'bg-card',         dot: 'bg-slate-300' },
  { value: 'rose',    label: 'Rose',     bg: 'bg-rose-50 dark:bg-rose-950',       dot: 'bg-rose-400' },
  { value: 'amber',   label: 'Amber',    bg: 'bg-amber-50 dark:bg-amber-950',      dot: 'bg-amber-400' },
  { value: 'emerald', label: 'Emerald',  bg: 'bg-emerald-50 dark:bg-emerald-950',    dot: 'bg-emerald-400' },
  { value: 'sky',     label: 'Sky',      bg: 'bg-sky-50 dark:bg-sky-950',        dot: 'bg-sky-400' },
  { value: 'violet',  label: 'Violet',   bg: 'bg-violet-50 dark:bg-violet-950',     dot: 'bg-violet-400' },
  { value: 'orange',  label: 'Orange',   bg: 'bg-orange-50 dark:bg-orange-950',     dot: 'bg-orange-400' },
];

interface ColorPickerProps {
  value: NoteColor;
  onChange: (color: NoteColor) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex items-center gap-1 px-2 py-1.5">
      <span className="mr-1 text-xs font-medium text-muted-foreground">Color</span>
      {NOTE_COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          title={c.label}
          onClick={() => onChange(c.value)}
          className={[
            'h-5 w-5 rounded-full transition-all duration-150 ring-offset-1',
            c.dot,
            value === c.value
              ? 'ring-2 ring-ring scale-110'
              : 'hover:scale-110',
          ].join(' ')}
          aria-pressed={value === c.value}
          aria-label={`Note color: ${c.label}`}
        />
      ))}
    </div>
  );
}
