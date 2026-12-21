"use client";

import { InlineActivity } from "@/app/components/Loading";
import React, { useState } from "react";
import { X } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialName: string;
  onRename: (newName: string) => Promise<void>;
  title: string;
}

export function RenameModal({ isOpen, ...props }: Props) {
  return isOpen ? <RenameForm key={props.initialName} {...props} /> : null;
}

function RenameForm({ onClose, initialName, onRename, title }: Omit<Props, "isOpen">) {
  const [name, setName] = useState(initialName);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setLoading(true);
      await onRename(name.trim());
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-card rounded-[28px] border border-border w-full max-w-md shadow-xl overflow-y-auto max-h-[90dvh]">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-medium text-foreground">{title}</h2>
          <button aria-label="Close dialog" onClick={onClose} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-2">New Name</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-border rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              placeholder="Enter new name"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-4 py-2 min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium rounded-full shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? <InlineActivity label="Saving" /> : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
