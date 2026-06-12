"use client";

import { X, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateWorkspaceModal({ onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("briefcase");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!isProcessing) onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, isProcessing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setIsProcessing(true);
    setError("");
    
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          description: description.trim(),
          icon,
        }),
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to create workspace");
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div 
        ref={modalRef}
        className="w-full max-w-md rounded-2xl bg-background shadow-2xl ring-1 ring-border"
      >
        <div className="flex items-center justify-between border-b border-border p-4 md:p-6">
          <h2 className="text-xl font-bold text-slate-900">Create Workspace</h2>
          <button 
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary hover:text-slate-900 transition disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 md:p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100">
              {error}
            </div>
          )}
          
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">Workspace Name *</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              required
              disabled={isProcessing}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-900">Description</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this workspace for?"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 resize-none h-20"
              disabled={isProcessing}
            />
          </div>

          <button 
            type="submit"
            disabled={!name.trim() || isProcessing}
            className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition disabled:opacity-50 mt-2"
          >
            {isProcessing ? "Creating..." : "Create Workspace"}
          </button>
        </form>
      </div>
    </div>
  );
}
