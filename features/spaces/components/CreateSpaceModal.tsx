"use client";

import { InlineActivity } from "@/app/components/Loading";
import React, { useState } from "react";
import { X, Check } from "lucide-react";
import { createSpace } from "../actions";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const COLORS = [
  { name: "Purple", value: "#8b5cf6" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#10b981" },
  { name: "Yellow", value: "#f59e0b" },
  { name: "Red", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Gray", value: "#6b7280" },
];

export function CreateSpaceModal({ isOpen, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(COLORS[0].value);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsLoading(true);
    try {
      await createSpace({ name, description, color });
      setName("");
      setDescription("");
      setColor(COLORS[0].value);
      onSuccess();
    } catch (error) {
      console.error(error);
      alert("Failed to create space");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Create new space" onKeyDown={e => { if (e.key === "Escape" && !isLoading) onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-[28px] border border-border shadow-xl w-full max-w-md overflow-y-auto max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-medium text-foreground">Create New Space</h2>
          <button aria-label="Close dialog" onClick={onClose} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="space-name" className="text-sm font-medium text-foreground">Space Name</label>
            <input
              type="text" autoFocus id="space-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Work Projects"
              className="w-full px-4 py-2 border border-border rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="space-description" className="text-sm font-medium text-foreground">Description <span className="text-muted-foreground font-normal">(Optional)</span></label>
            <textarea id="space-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this space for?"
              rows={3}
              className="w-full px-4 py-2 border border-border rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Space Color</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  aria-label={c.name}
                  aria-pressed={color === c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                  style={{ backgroundColor: c.value }}
                >
                  {color === c.value && <Check size={16} className="text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="w-full py-2.5 px-4 min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-full shadow-sm  transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? <InlineActivity label="Creating" /> : "Create Space"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
