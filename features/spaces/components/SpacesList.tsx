"use client";

import { Glass } from "@/app/components/Glass";

import React, { useState, useMemo } from "react";
import { Search, Plus, Folder, Star, Clock, Palette, Edit2, Copy, Archive, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSpaceMutation } from "./useSpaceMutation";
import { formatDistanceToNow } from "date-fns";
import { CreateSpaceModal } from "./CreateSpaceModal";
import { ActionMenu } from "./ActionMenu";
import { RenameModal } from "./RenameModal";
import { ColorPickerModal } from "./ColorPickerModal";
import { 
  deleteSpace, 
  archiveSpace, 
  renameSpace, 
  updateSpaceColor, 
  duplicateSpace,
  toggleSpaceFavorite 
} from "../actions";

type Space = {
  id: number;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  isFavorite: boolean;
  isArchived: boolean;
  updatedAt: Date;
  pages: { id: number }[];
};

interface Props {
  initialSpaces: Space[];
}

type SortOption = "Recently Updated" | "Name A-Z" | "Name Z-A" | "Most Pages" | "Favorites";

export function SpacesList({ initialSpaces }: Props) {
  const { run, error, refresh } = useSpaceMutation();
  const spaces = initialSpaces;
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All"); // All, Favorites, Archived
  const [sortBy, setSortBy] = useState<SortOption>("Recently Updated");
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);

  // Modals state
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; id: number; name: string }>({ isOpen: false, id: 0, name: "" });
  const [colorModal, setColorModal] = useState<{ isOpen: boolean; id: number; color: string }>({ isOpen: false, id: 0, color: "" });

  const handleRename = async (newName: string) => {
    await run(() => renameSpace(renameModal.id, newName));
  };

  const handleColorChange = async (newColor: string) => {
    await run(() => updateSpaceColor(colorModal.id, newColor));
  };

  const handleToggleFavorite = async (space: Space) => {
    await run(() => toggleSpaceFavorite(space.id, !space.isFavorite));
  };

  const handleArchive = async (space: Space) => {
    const isArchiving = !space.isArchived;
    await run(() => archiveSpace(space.id, isArchiving));
  };

  const handleDelete = async (space: Space) => {
    const isArchived = space.isArchived;
    const msg = isArchived 
      ? `Are you sure you want to permanently delete "${space.name}" and all its ${space.pages.length} pages? This action cannot be undone.`
      : `Are you sure you want to delete "${space.name}"? All its ${space.pages.length} pages will also be deleted.`;
      
    if (window.confirm(msg)) {
      await run(() => deleteSpace(space.id));
    }
  };

  const handleDuplicate = async (space: Space) => {
    await run(() => duplicateSpace(space.id));
  };

  // Filtering & Sorting
  const filteredAndSortedSpaces = useMemo(() => {
    let result = spaces;

    // Filter by Tab
    if (activeTab === "Archived") {
      result = result.filter(s => s.isArchived);
    } else {
      result = result.filter(s => !s.isArchived);
      if (activeTab === "Favorites") {
        result = result.filter(s => s.isFavorite);
      }
    }

    // Filter by Search
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(s => s.name.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q));
    }

    // Sort
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case "Name A-Z": return a.name.localeCompare(b.name);
        case "Name Z-A": return b.name.localeCompare(a.name);
        case "Most Pages": return b.pages.length - a.pages.length;
        case "Favorites": return (a.isFavorite === b.isFavorite) ? 0 : a.isFavorite ? -1 : 1;
        case "Recently Updated":
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return result;
  }, [spaces, search, activeTab, sortBy]);

  const activeCount = spaces.filter(space => !space.isArchived).length;

  return (
    <div role="main" className="space-view min-h-0 flex-1 overflow-y-auto w-full max-w-(--workspace-width) mx-auto">
      {error && <p role="alert" className="p-3 text-red-700 dark:text-red-300">{error}</p>}
      {/* Header */}
      <div className="editor-banner space-heading mb-5 flex flex-wrap justify-between items-center gap-4 workspace-banner">
        <div>
          <h1 className="wrap-anywhere workspace-title">Pages &amp; Spaces</h1>
          <p className="workspace-caption">{activeCount} active {activeCount === 1 ? "space" : "spaces"} · Group related pages by project. Use <Link href="/notes" className="underline">Notes</Link> for quick ideas.</p>
        </div>
        <div className="flex min-w-0 items-center gap-2 w-full lg:w-auto">
          <div className="glass-host liquid-search relative min-w-0 flex-1 lg:w-60 group rounded-full">
              <Glass />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
            <input
              type="text"
              aria-label="Search spaces" placeholder="Search spaces"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-full border border-border pl-11 pr-3 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <button
            aria-label="New space" onClick={() => setCreateModalOpen(true)}
            className="space-primary flex items-center gap-2 shrink-0"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">New Space</span>
          </button>
        </div>
      </div>

      {/* Tabs & Sort */}
      <div className="mb-5 flex flex-wrap justify-between items-center gap-3">
        <div className="flex max-w-full items-center gap-1 p-1 bg-secondary rounded-full overflow-x-auto">
          {["All", "Favorites", "Archived"].map((tab) => (
            <button
              key={tab} aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-11 px-3 sm:px-5 text-sm font-medium transition-colors rounded-full whitespace-nowrap ${
                activeTab === tab
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        
        <div className="flex min-h-11 max-w-full items-center gap-2 rounded-full bg-card border border-border px-4 focus-within:ring-2 focus-within:ring-ring">
          <span className="text-sm text-muted-foreground font-medium">Sort by:</span>
          <select 
            aria-label="Sort by" value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="text-sm border-none bg-transparent font-semibold text-foreground focus:ring-0 cursor-pointer outline-none"
          >
            <option value="Recently Updated">Recently Updated</option>
            <option value="Name A-Z">Name A-Z</option>
            <option value="Name Z-A">Name Z-A</option>
            <option value="Most Pages">Most Pages</option>
            <option value="Favorites">Favorites</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {filteredAndSortedSpaces.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-[24px] border border-dashed border-border">
          <Folder className="mx-auto text-muted-foreground mb-4" size={48} />
          <h3 className="text-lg font-medium text-foreground">No spaces found</h3>
          <p className="text-muted-foreground mt-1">
            {search ? "No matching results found." : activeTab === "Archived" ? "No archived spaces." : "Create your first Space to organize project pages."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
          {filteredAndSortedSpaces.map((space) => (
            <div key={space.id} className={`group relative min-w-0 flex flex-col bg-card border border-border rounded-3xl p-6 hover:shadow-sm hover:border-ring transition-colors ${space.isArchived ? 'opacity-75 bg-secondary' : ''}`}>
              <div className="flex items-start justify-between mb-5">
                <Link href={`/pages-spaces/${space.id}`} className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:shadow-md" style={{ backgroundColor: `${space.color}15`, color: space.color }}>
                  <Folder size={26} />
                </Link>
                <ActionMenu 
                  items={[
                    { label: "Rename", icon: <Edit2 size={16}/>, onClick: () => setRenameModal({ isOpen: true, id: space.id, name: space.name }) },
                    { label: "Change Color", icon: <Palette size={16}/>, onClick: () => setColorModal({ isOpen: true, id: space.id, color: space.color }) },
                    { label: space.isFavorite ? "Unfavorite" : "Favorite", icon: <Star size={16}/>, onClick: () => handleToggleFavorite(space) },
                    { label: "Duplicate", icon: <Copy size={16}/>, onClick: () => handleDuplicate(space) },
                    { label: space.isArchived ? "Restore Space" : "Archive Space", icon: <Archive size={16}/>, onClick: () => handleArchive(space) },
                    { label: "Delete Space", icon: <Trash2 size={16}/>, danger: true, onClick: () => handleDelete(space) },
                  ]}
                />
              </div>
              
              <Link href={`/pages-spaces/${space.id}`} className="block flex-1">
                <h3 className="wrap-anywhere text-xl font-medium text-foreground mb-1 group-hover:text-primary transition-colors">
                  {space.name}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-6 h-10">
                  {space.description || "No description provided."}
                </p>
                
                <div className="flex flex-wrap gap-2 items-center justify-between text-xs font-medium mt-auto pt-4 border-t border-border">
                  <div className="flex items-center gap-2 px-2.5 py-1 bg-secondary rounded-md text-muted-foreground group-hover:bg-accent group-hover:text-primary transition-colors">
                    <FileTextIcon size={14} />
                    <span>{space.pages?.length || 0} Pages</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock size={14} />
                    <span>{formatDistanceToNow(new Date(space.updatedAt), { addSuffix: true })}</span>
                  </div>
                </div>
              </Link>

              {space.isFavorite && (
                <div className="absolute top-5 right-12 text-yellow-400 pointer-events-none">
                  <Star size={16} fill="currentColor" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CreateSpaceModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setCreateModalOpen(false)} 
        onSuccess={() => { setCreateModalOpen(false); setActiveTab("All"); setSearch(""); refresh(); }}
      />

      <RenameModal
        isOpen={renameModal.isOpen}
        onClose={() => setRenameModal(prev => ({ ...prev, isOpen: false }))}
        initialName={renameModal.name}
        onRename={handleRename}
        title="Rename Space"
      />

      <ColorPickerModal
        isOpen={colorModal.isOpen}
        onClose={() => setColorModal(prev => ({ ...prev, isOpen: false }))}
        initialColor={colorModal.color}
        onColorChange={handleColorChange}
        title="Space Color"
      />
    </div>
  );
}

function FileTextIcon({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
      <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
    </svg>
  );
}
