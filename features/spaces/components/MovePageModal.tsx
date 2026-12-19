"use client";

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
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-semibold text-gray-900">Move Page</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 flex flex-col min-h-0">
          <div className="mb-6 flex-1 overflow-y-auto min-h-0">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Target Space</label>
            {spaces.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm border border-dashed border-gray-200 rounded-lg">
                {failed ? "Could not load spaces. Reopen to retry." : "No other spaces available."}
              </div>
            ) : (
              <div className="space-y-2">
                {spaces.map(space => (
                  <label key={space.id} className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${targetSpaceId === space.id ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'}`}>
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
                    <span className="font-medium text-gray-900">{space.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 shrink-0 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !targetSpaceId}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Moving..." : "Move"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
