"use client";

import React, { useState, useMemo, useTransition } from "react";
import { Search, Plus, Folder, Star, Clock, Palette, Edit2, Copy, Archive, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [spaces, setSpaces] = useState(initialSpaces);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All"); // All, Favorites, Archived
  const [sortBy, setSortBy] = useState<SortOption>("Recently Updated");
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);

  // Modals state
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; id: number; name: string }>({ isOpen: false, id: 0, name: "" });
  const [colorModal, setColorModal] = useState<{ isOpen: boolean; id: number; color: string }>({ isOpen: false, id: 0, color: "" });

  const refreshData = () => {
    startTransition(() => {
      router.refresh();
      // Since it's a client component with initialData prop, we might need to rely on Next.js revalidating the page.
      // Assuming parent fetches data and passes it down.
    });
  };

  // Optimistic update helper
  const updateLocalSpace = (id: number, updates: Partial<Space>) => {
    setSpaces(prev => prev.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s));
  };

  const handleRename = async (newName: string) => {
    updateLocalSpace(renameModal.id, { name: newName });
    await renameSpace(renameModal.id, newName);
    refreshData();
  };

  const handleColorChange = async (newColor: string) => {
    updateLocalSpace(colorModal.id, { color: newColor });
    await updateSpaceColor(colorModal.id, newColor);
    refreshData();
  };

  const handleToggleFavorite = async (space: Space) => {
    updateLocalSpace(space.id, { isFavorite: !space.isFavorite });
    await toggleSpaceFavorite(space.id, !space.isFavorite);
    refreshData();
  };

  const handleArchive = async (space: Space) => {
    const isArchiving = !space.isArchived;
    if (isArchiving) {
       // Moving to archive, no confirmation needed
       updateLocalSpace(space.id, { isArchived: true });
       await archiveSpace(space.id, true);
       refreshData();
    } else {
       // Restoring
       updateLocalSpace(space.id, { isArchived: false });
       await archiveSpace(space.id, false);
       refreshData();
    }
  };

  const handleDelete = async (space: Space) => {
    const isArchived = space.isArchived;
    const msg = isArchived 
      ? `Are you sure you want to permanently delete "${space.name}" and all its ${space.pages.length} pages? This action cannot be undone.`
      : `Are you sure you want to delete "${space.name}"? All its ${space.pages.length} pages will also be deleted.`;
      
    if (window.confirm(msg)) {
      setSpaces(prev => prev.filter(s => s.id !== space.id));
      await deleteSpace(space.id);
      refreshData();
    }
  };

  const handleDuplicate = async (space: Space) => {
    // Optimistic UI for duplicate is harder, just refresh after
    await duplicateSpace(space.id);
    // Reload whole page to get new data
    window.location.reload(); 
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

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-6 md:p-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">All Spaces</h1>
          <p className="text-sm text-gray-500 mt-1">{spaces.filter(s => !s.isArchived).length} active spaces</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
            <input
              type="text"
              placeholder="Search spaces..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10 transition-all text-sm shadow-sm"
            />
          </div>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl text-sm font-semibold transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:-translate-y-0.5 active:translate-y-0 shrink-0"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">New Space</span>
          </button>
        </div>
      </div>

      {/* Tabs & Sort */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-1 p-1.5 bg-gray-100/80 rounded-2xl overflow-x-auto w-full sm:w-auto border border-gray-200/50 shadow-inner">
          {["All", "Favorites", "Archived"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 text-sm font-semibold transition-all rounded-xl whitespace-nowrap ${
                activeTab === tab
                  ? "bg-white text-purple-700 shadow-sm"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-2 shrink-0 bg-white border border-gray-200 rounded-2xl px-4 py-2 shadow-sm hover:border-purple-300 transition-colors focus-within:border-purple-500 focus-within:ring-4 focus-within:ring-purple-500/10">
          <span className="text-sm text-gray-500 font-medium">Sort by:</span>
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="text-sm border-none bg-transparent font-semibold text-gray-800 focus:ring-0 cursor-pointer outline-none"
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
        <div className="text-center py-20 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
          <Folder className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-medium text-gray-900">No spaces found</h3>
          <p className="text-gray-500 mt-1">
            {search ? "No matching results found." : activeTab === "Archived" ? "No archived spaces." : "Create your first Space to organize projects, notes and knowledge."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredAndSortedSpaces.map((space) => (
            <div key={space.id} className={`group flex flex-col bg-white border border-gray-100 rounded-3xl p-6 hover:shadow-xl hover:shadow-purple-500/10 hover:border-purple-200 transition-all duration-300 relative hover:-translate-y-1 ${space.isArchived ? 'opacity-75 bg-gray-50' : ''}`}>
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
                <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-purple-600 transition-colors">
                  {space.name}
                </h3>
                <p className="text-sm text-gray-500 line-clamp-2 mb-6 h-10">
                  {space.description || "No description provided."}
                </p>
                
                <div className="flex items-center justify-between text-xs font-medium mt-auto pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-2 px-2.5 py-1 bg-gray-50 rounded-md text-gray-600 group-hover:bg-purple-50 group-hover:text-purple-700 transition-colors">
                    <FileTextIcon size={14} />
                    <span>{space.pages?.length || 0} Pages</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-400">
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
        onSuccess={() => window.location.reload()} 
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
