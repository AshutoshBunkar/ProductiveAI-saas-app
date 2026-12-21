"use client";

import { InlineActivity } from "@/app/components/Loading";
import React, { useState } from "react";
import { X, Check } from "lucide-react";

const COLORS = [
  { name: "Purple", value: "#8b5cf6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Green", value: "#10b981" },
  { name: "Yellow", value: "#eab308" },
  { name: "Orange", value: "#f97316" },
  { name: "Red", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialColor: string;
  onColorChange: (color: string) => Promise<void>;
  title: string;
}

export function ColorPickerModal({ isOpen, ...props }: Props) {
  return isOpen ? <ColorPickerForm key={props.initialColor} {...props} /> : null;
}

function ColorPickerForm({ onClose, initialColor, onColorChange, title }: Omit<Props, "isOpen">) {
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedColor) return;
    try {
      setLoading(true);
      await onColorChange(selectedColor);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-card rounded-[28px] border border-border w-full max-w-sm shadow-xl overflow-y-auto max-h-[90dvh]">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-medium text-foreground">{title}</h2>
          <button aria-label="Close dialog" onClick={onClose} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-5 gap-3 mb-6">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setSelectedColor(c.value)}
                className={`w-full max-w-12 aspect-square rounded-full flex items-center justify-center shadow-sm transition-transform hover:scale-110 ${selectedColor === c.value ? 'ring-2 ring-offset-2 ring-ring ring-offset-card' : ''}`}
                style={{ backgroundColor: c.value }}
                title={c.name}
              >
                {selectedColor === c.value && <Check size={20} className="text-white" />}
              </button>
            ))}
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
              disabled={loading || !selectedColor}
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
