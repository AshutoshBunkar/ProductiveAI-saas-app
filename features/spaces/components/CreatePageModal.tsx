"use client";

import { InlineActivity } from "@/app/components/Loading";
import React, { useState } from "react";
import { X, FileText, LayoutTemplate } from "lucide-react";
import { createPage } from "../actions";
import { useRouter } from "next/navigation";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  spaceId: number;
}

import { TEMPLATES } from "../pageTemplates";

export function CreatePageModal({ isOpen, onClose, spaceId }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [type, setType] = useState(TEMPLATES[0]);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !spaceId) return;

    setIsLoading(true);
    try {
      const page = await createPage({ title, spaceId, type });
      setTitle("");
      setType(TEMPLATES[0]);
      onClose();
      router.push("/pages-spaces/" + spaceId + "/pages/" + page.id);
    } catch (error) {
      console.error(error);
      alert("Failed to create page");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card rounded-[28px] border border-border shadow-xl w-full max-w-md overflow-y-auto max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-medium text-foreground">Create New Page</h2>
          <button aria-label="Close dialog" onClick={onClose} className="grid size-11 place-items-center text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Page Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FileText size={18} className="text-muted-foreground" />
              </div>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q3 Roadmap"
                className="w-full pl-10 pr-4 py-2 border border-border rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Template</label>
            <div className="relative">
               <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LayoutTemplate size={18} className="text-muted-foreground" />
              </div>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all appearance-none"
              >
                {TEMPLATES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || !title.trim()}
              className="w-full py-2.5 px-4 min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-full shadow-sm  transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? <InlineActivity label="Creating" /> : "Create Page"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
