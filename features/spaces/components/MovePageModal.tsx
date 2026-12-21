"use client";

import { InlineActivity } from "@/app/components/Loading";
import React, { useState, useEffect } from "react";
import { X, Folder } from "lucide-react";
import { getSpaces } from "../actions";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentSpaceId: number;
  onMove: (targetSpaceId: number) => Promise<void>;
}

export function MovePageModal({ isOpen, onClose, currentSpaceId, onMove }: Props) {
  const [spaces, setSpaces] = useState<{ id: number; name: string; color: string }[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [targetSpaceId, setTargetSpaceId] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getSpaces().then(data => {
      if (active) setSpaces(data.filter(s => !s.isArchived && s.id !== currentSpaceId));
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [isOpen, currentSpaceId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSpaceId) return;
    try {
      setLoading(true);
      await onMove(targetSpaceId);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-card rounded-[28px] border border-border w-full max-w-md shadow-xl overflow-y-auto max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <h2 className="text-xl font-medium text-foreground">Move Page</h2>
          <button aria-label="Close dialog" onClick={onClose} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 flex flex-col min-h-0">
          <div className="mb-6 flex-1 overflow-y-auto min-h-0">
            <label className="block text-sm font-medium text-foreground mb-2">Select Target Space</label>
            {spaces.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-2xl bg-background">
                {failed ? "Could not load spaces. Reopen to retry." : "No other spaces available."}
              </div>
            ) : (
              <div className="space-y-2">
                {spaces.map(space => (
                  <label key={space.id} className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${targetSpaceId === space.id ? 'border-ring bg-accent' : 'border-border hover:border-ring hover:bg-secondary'}`}>
                    <input 
                      type="radio" 
                      name="space" 
                      value={space.id} 
                      checked={targetSpaceId === space.id}
                      onChange={() => setTargetSpaceId(space.id)}
                      className="hidden"
                    />
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${space.color}15`, color: space.color }}
                    >
                      <Folder size={18} />
                    </div>
                    <span className="font-medium text-foreground">{space.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 shrink-0 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !targetSpaceId}
              className="px-4 py-2 min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium rounded-full shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? <InlineActivity label="Moving" /> : "Move"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
