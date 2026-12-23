"use client";

import { InlineActivity } from "@/app/components/Loading";
import { useState } from "react";
import { X } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";

interface Props {
  columnId: number;
  boardId: number;
  currentName: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function EditColumnDialog({ columnId, boardId, currentName, isOpen, onClose }: Props) {
  const [name, setName] = useState(currentName);
  const [isSaving, setIsSaving] = useState(false);
  const count = useBoardStore(s => s.tasks[columnId]?.length ?? 0);
  const [error, setError] = useState("");
  const updateColumn = useBoardStore((s) => s.updateColumn);
  const deleteColumn = useBoardStore((s) => s.deleteColumn);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await updateColumn(columnId, name.trim());
      onClose();
    } catch {
      setError("Could not rename the column. Check your access and try again.");
    } finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (count || !confirm('Delete empty column "' + currentName + '"?')) return;
    setIsSaving(true);
    try {
      await deleteColumn(columnId, boardId);
      onClose();
    } catch {
      setError("Could not delete this column. Refresh and check that it is still empty.");
    } finally { setIsSaving(false); }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-col-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close"
      />
      <div className="relative z-10 w-full max-w-sm animate-dialog-in max-h-[90dvh] overflow-y-auto rounded-[28px] border border-border bg-card p-6 shadow-[0_32px_80px_rgba(15,23,42,0.18)]">
        <div className="flex items-center justify-between">
          <h2 id="edit-col-title" className="text-xl font-medium tracking-tight text-foreground">
            Edit column
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="col-name" className="mb-1.5 block text-sm font-medium text-foreground">
              Column name
            </label>
            <input
              id="col-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoFocus
              className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm outline-none ring-inset transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {count > 0 && <p className="text-sm text-muted-foreground">
            Move {count} {count === 1 ? "task" : "tasks"} to another column before deleting this one.
          </p>}
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSaving || count > 0}
              className="disabled:opacity-50 disabled:cursor-not-allowed h-11 rounded-full border border-red-200 bg-red-50 dark:bg-red-950 px-3 text-sm font-medium text-red-600 dark:text-red-300 transition hover:bg-red-100"
            >
              Delete column
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-full border border-border bg-background px-3 text-sm font-medium text-foreground transition hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !name.trim()}
                className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {isSaving ? <InlineActivity label="Saving" /> : "Save"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
