"use client";

import { useState } from "react";
import { X, Plus, Pencil, Trash2 } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { LABEL_COLORS } from "../constants";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function ManageLabelsDialog({ isOpen, onClose }: Props) {
  const labels = useBoardStore((s) => s.labels);
  const createLabel = useBoardStore((s) => s.createLabel);
  const updateLabel = useBoardStore((s) => s.updateLabel);
  const deleteLabel = useBoardStore((s) => s.deleteLabel);

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string>(LABEL_COLORS[0]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setIsSaving(true);
    await createLabel(newName.trim(), newColor);
    setNewName("");
    setNewColor(LABEL_COLORS[0]);
    setIsSaving(false);
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    await updateLabel(editingId, editName, editColor);
    setEditingId(null);
  };

  const startEdit = (id: number, name: string, color: string) => {
    setEditingId(id);
    setEditName(name);
    setEditColor(color);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="labels-dialog-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close"
      />

      <div className="relative z-10 w-full max-w-md animate-dialog-in max-h-[90dvh] overflow-y-auto rounded-[28px] border border-border bg-card p-6 shadow-[0_32px_80px_rgba(15,23,42,0.18)]">
        <div className="flex items-center justify-between">
          <h2 id="labels-dialog-title" className="text-lg font-semibold text-foreground">
            Manage labels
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

        {/* Create new */}
        <div className="mt-5 space-y-3 rounded-xl border border-border bg-secondary/30 p-4">
          <p className="text-sm font-semibold text-foreground">Create label</p>
          <div className="flex gap-2">
            <input
              placeholder="Label name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={30}
              className="h-9 flex-1 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newName.trim() || isSaving}
              className="flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          {/* Color picker */}
          <div className="flex flex-wrap gap-2">
            {LABEL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                className="h-6 w-6 rounded-full transition hover:scale-110"
                style={{
                  backgroundColor: c,
                  boxShadow:
                    newColor === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : "none",
                  transform: newColor === c ? "scale(1.2)" : "scale(1)",
                }}
                onClick={() => setNewColor(c)}
              />
            ))}
          </div>
        </div>

        {/* Label list */}
        <div className="mt-4 space-y-1.5 max-h-60 overflow-y-auto">
          {labels.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No labels yet.
            </p>
          ) : (
            labels.map((label) =>
              editingId === label.id ? (
                <div
                  key={label.id}
                  className="flex items-center gap-2 rounded-xl border border-primary/30 bg-secondary/40 p-2"
                >
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-8 flex-1 rounded-2xl border border-border bg-background px-2 text-sm outline-none focus:border-primary"
                    autoFocus
                  />
                  <div className="flex gap-1.5">
                    {LABEL_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="h-5 w-5 rounded-full"
                        style={{
                          backgroundColor: c,
                          boxShadow: editColor === c ? `0 0 0 2px white, 0 0 0 3px ${c}` : "none",
                        }}
                        onClick={() => setEditColor(c)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdate}
                    className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div
                  key={label.id}
                  className="group flex items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-secondary/50"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="flex-1 text-sm font-medium text-foreground">
                    {label.name}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => startEdit(label.id, label.name, label.color)}
                      className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                      aria-label={`Edit label ${label.name}`}
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLabel(label.id)}
                      className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:text-red-300"
                      aria-label={`Delete label ${label.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )
            )
          )}
        </div>
      </div>
    </div>
  );
}
