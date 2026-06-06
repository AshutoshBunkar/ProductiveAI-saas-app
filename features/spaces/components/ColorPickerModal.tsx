"use client";

import React, { useState, useEffect } from "react";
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

export function ColorPickerModal({ isOpen, onClose, initialColor, onColorChange, title }: Props) {
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) setSelectedColor(initialColor);
  }, [isOpen, initialColor]);

  if (!isOpen) return null;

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
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full transition-colors">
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
                className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm transition-transform hover:scale-110 ${selectedColor === c.value ? 'ring-2 ring-offset-2 ring-gray-900' : ''}`}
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
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !selectedColor}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
