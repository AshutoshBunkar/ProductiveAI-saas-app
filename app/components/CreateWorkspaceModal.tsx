"use client";

import { InlineActivity } from "@/app/components/Loading";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateWorkspaceModal({ onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const icon = "briefcase";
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div 
        ref={modalRef}
        role="dialog" aria-modal="true" aria-label="Create workspace"
        className="account-dialog w-full max-w-md"
      >
        <div className="flex items-center justify-between border-b border-border p-4 md:p-6">
          <h2 className="workspace-heading">Create workspace</h2>
          <button 
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close" className="account-secondary w-11"
          >
            <X className="h-5 w-5 shrink-0" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 md:p-6 flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Members can see and edit workspace content. Personal items and AI chats stay private. You can invite teammates from Workspace settings.</p>
          {error && (
            <div role="alert" className="account-error text-sm">
              {error}
            </div>
          )}
          
          <div className="flex flex-col gap-1.5">
            <label htmlFor="workspace-name" className="text-sm font-medium">Workspace name *</label>
            <input id="workspace-name"
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="account-field w-full"
              required
              disabled={isProcessing}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="workspace-description" className="text-sm font-medium">Description (optional)</label>
            <textarea id="workspace-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this workspace for?"
              className="account-field w-full resize-none h-20"
              disabled={isProcessing}
            />
          </div>

          <button 
            type="submit"
            disabled={!name.trim() || isProcessing}
            className="account-primary mt-2 w-full"
          >
            {isProcessing ? <InlineActivity label="Creating" /> : "Create workspace"}
          </button>
        </form>
      </div>
    </div>
  );
}
