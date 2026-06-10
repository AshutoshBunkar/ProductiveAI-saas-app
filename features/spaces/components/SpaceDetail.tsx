"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FileText, Plus, Search, Star, Edit2, Copy, Palette, Archive, Trash2, FolderOutput } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { CreatePageModal } from "./CreatePageModal";
import { ActionMenu } from "./ActionMenu";
import { RenameModal } from "./RenameModal";
import { ColorPickerModal } from "./ColorPickerModal";
import { MovePageModal } from "./MovePageModal";
import {
  deletePage,
  archivePage,
  renamePage,
  updatePageColor,
  duplicatePage,
  togglePageFavorite,
  movePage
} from "../actions";

type UserInfo = { name: string | null; imageUrl: string | null };
type Page = {
  id: number;
  title: string;
  type: string;
  color: string;
  isFavorite: boolean;
  isArchived: boolean;
  updatedAt: Date;
  user: UserInfo;
};

type Space = {
  id: number;
  name: string;
  color: string;
};

interface Props {
  space: Space;
  pages: Page[];
}

type SortOption = "Recently Updated" | "Name" | "Template Type" | "Favorites";

export function SpaceDetail({ space, pages: initialPages }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pages, setPages] = useState(initialPages);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("Recently Updated");
  const [activeTab, setActiveTab] = useState("Active"); // Active, Archived
  
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);

  // Modals state
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; id: number; title: string }>({ isOpen: false, id: 0, title: "" });
  const [colorModal, setColorModal] = useState<{ isOpen: boolean; id: number; color: string }>({ isOpen: false, id: 0, color: "" });
  const [moveModal, setMoveModal] = useState<{ isOpen: boolean; id: number }>({ isOpen: false, id: 0 });

  const refreshData = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const updateLocalPage = (id: number, updates: Partial<Page>) => {
    setPages(prev => prev.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p));
    if (selectedPage?.id === id) {
      setSelectedPage(prev => prev ? { ...prev, ...updates, updatedAt: new Date() } : null);
    }
  };

  const handleRename = async (newTitle: string) => {
    updateLocalPage(renameModal.id, { title: newTitle });
    await renamePage(renameModal.id, newTitle);
    refreshData();
  };

  const handleColorChange = async (newColor: string) => {
    updateLocalPage(colorModal.id, { color: newColor });
    await updatePageColor(colorModal.id, newColor);
    refreshData();
  };

  const handleToggleFavorite = async (page: Page) => {
    updateLocalPage(page.id, { isFavorite: !page.isFavorite });
    await togglePageFavorite(page.id, !page.isFavorite);
    refreshData();
  };

  const handleArchive = async (page: Page) => {
    const isArchiving = !page.isArchived;
    updateLocalPage(page.id, { isArchived: isArchiving });
    await archivePage(page.id, isArchiving);
    if (selectedPage?.id === page.id) setSelectedPage(null);
    refreshData();
  };

  const handleDelete = async (page: Page) => {
    const isArchived = page.isArchived;
    if (window.confirm(isArchived ? `Are you sure you want to permanently delete "${page.title}"?` : `Are you sure you want to delete "${page.title}"?`)) {
      setPages(prev => prev.filter(p => p.id !== page.id));
      if (selectedPage?.id === page.id) setSelectedPage(null);
      await deletePage(page.id);
      refreshData();
    }
  };

  const handleDuplicate = async (page: Page) => {
    await duplicatePage(page.id);
    window.location.reload();
  };

  const handleMove = async (targetSpaceId: number) => {
    setPages(prev => prev.filter(p => p.id !== moveModal.id));
    if (selectedPage?.id === moveModal.id) setSelectedPage(null);
    await movePage(moveModal.id, targetSpaceId);
    refreshData();
  };

  const filteredAndSortedPages = useMemo(() => {
    let result = pages;

    if (activeTab === "Archived") {
      result = result.filter(p => p.isArchived);
    } else {
      result = result.filter(p => !p.isArchived);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(p => p.title.toLowerCase().includes(q));
    }

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case "Name": return a.title.localeCompare(b.title);
        case "Template Type": return a.type.localeCompare(b.type);
        case "Favorites": return (a.isFavorite === b.isFavorite) ? 0 : a.isFavorite ? -1 : 1;
        case "Recently Updated":
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return result;
  }, [pages, search, activeTab, sortBy]);

  return (
    <div className="flex-1 flex flex-col h-full bg-gray-50/30">
      <div className="w-full max-w-7xl mx-auto p-6 md:p-10 flex-1 flex flex-col">
        {/* Breadcrumb & Header */}
        <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4 font-medium">
              <Link href="/pages-spaces" className="hover:text-purple-600 transition-colors">ALL SPACES</Link>
              <ChevronRight size={14} />
              <span className="text-gray-900" style={{ color: space.color }}>{space.name.toUpperCase()}</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">{space.name}</h1>
            <p className="text-sm text-gray-500 mt-1">{pages.filter(p => !p.isArchived).length} active pages</p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-72 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
              <input
                type="text"
                placeholder="Search pages..."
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
              <span className="hidden sm:inline">New Page</span>
            </button>
          </div>
        </div>

        {/* Tabs & Sort */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div className="flex items-center gap-1 p-1.5 bg-gray-100/80 rounded-2xl overflow-x-auto w-full sm:w-auto border border-gray-200/50 shadow-inner">
            {["Active", "Archived"].map((tab) => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSelectedPage(null); }}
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
              <option value="Name">Name A-Z</option>
              <option value="Template Type">Template Type</option>
              <option value="Favorites">Favorites</option>
            </select>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex gap-6 flex-1 min-h-0">
          {/* Pages List */}
          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-y-auto flex flex-col">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white/95 backdrop-blur z-10 shadow-sm shadow-gray-100/50">
                <tr className="border-b-2 border-gray-100 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                  <th className="py-4 px-6">Page Name</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6 hidden md:table-cell">Last Updated</th>
                  <th className="py-4 px-6 hidden sm:table-cell">Updated By</th>
                  <th className="py-4 px-6 w-16 text-center"></th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedPages.map(page => (
                  <tr 
                    key={page.id} 
                    onClick={() => setSelectedPage(page)}
                    className={`border-b border-gray-50 hover:bg-purple-50/50 cursor-pointer transition-colors ${selectedPage?.id === page.id ? 'bg-purple-50' : ''} ${page.isArchived ? 'opacity-75' : ''}`}
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl" style={{ backgroundColor: `${page.color || '#8b5cf6'}15`, color: page.color || '#8b5cf6' }}>
                          <FileText size={18} />
                        </div>
                        <span className="font-semibold text-gray-900">{page.title}</span>
                        {page.isFavorite && <Star size={16} className="text-yellow-400 shrink-0" fill="currentColor" />}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                        {page.type}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-500 hidden md:table-cell">
                      {formatDistanceToNow(new Date(page.updatedAt), { addSuffix: true })}
                    </td>
                    <td className="py-4 px-6 hidden sm:table-cell">
                      <div className="flex items-center gap-2">
                        {page.user.imageUrl ? (
                          <img src={page.user.imageUrl} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-xs text-purple-700 font-medium">
                            {page.user.name?.charAt(0) || "U"}
                          </div>
                        )}
                        <span className="text-sm text-gray-600">{page.user.name || "Unknown"}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <ActionMenu 
                        vertical={false}
                        items={[
                          { label: "Rename", icon: <Edit2 size={16}/>, onClick: () => setRenameModal({ isOpen: true, id: page.id, title: page.title }) },
                          { label: "Change Color", icon: <Palette size={16}/>, onClick: () => setColorModal({ isOpen: true, id: page.id, color: page.color }) },
                          { label: page.isFavorite ? "Unfavorite" : "Favorite", icon: <Star size={16}/>, onClick: () => handleToggleFavorite(page) },
                          { label: "Move to...", icon: <FolderOutput size={16}/>, onClick: () => setMoveModal({ isOpen: true, id: page.id }) },
                          { label: "Duplicate", icon: <Copy size={16}/>, onClick: () => handleDuplicate(page) },
                          { label: page.isArchived ? "Restore Page" : "Archive Page", icon: <Archive size={16}/>, onClick: () => handleArchive(page) },
                          { label: "Delete Page", icon: <Trash2 size={16}/>, danger: true, onClick: () => handleDelete(page) },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
                {filteredAndSortedPages.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500">
                      {search ? "No matching results found." : activeTab === "Archived" ? "No archived pages." : "Create your first page inside this Space."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Preview Panel */}
          {selectedPage && (
            <div className="w-80 shrink-0 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col overflow-y-auto">
              <div className="flex items-start justify-between mb-6">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: `${selectedPage.color || '#8b5cf6'}15`, color: selectedPage.color || '#8b5cf6' }}
                >
                  <FileText size={24} />
                </div>
                {selectedPage.isFavorite && (
                  <Star size={20} className="text-yellow-400" fill="currentColor" />
                )}
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{selectedPage.title}</h3>
              
              <span className="inline-flex self-start items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 mb-6">
                {selectedPage.type}
              </span>

              <div className="space-y-4 text-sm mb-8">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Space</span>
                  <span className="font-medium text-gray-900">{space.name}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Last edited</span>
                  <span className="font-medium text-gray-900">
                    {formatDistanceToNow(new Date(selectedPage.updatedAt), { addSuffix: true })}
                  </span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Status</span>
                  <span className="font-medium text-gray-900">{selectedPage.isArchived ? "Archived" : "Active"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Edited by</span>
                  <div className="flex items-center gap-1.5 font-medium text-gray-900">
                     {selectedPage.user.imageUrl ? (
                        <img src={selectedPage.user.imageUrl} alt="" className="w-5 h-5 rounded-full" />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-[10px] text-purple-700">
                          {selectedPage.user.name?.charAt(0) || "U"}
                        </div>
                      )}
                    {selectedPage.user.name || "Unknown"}
                  </div>
                </div>
              </div>

              <div className="mt-auto space-y-2 pt-4">
                <Link 
                  href={`/pages-spaces/${space.id}/pages/${selectedPage.id}`}
                  className="w-full flex justify-center py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all hover:-translate-y-0.5"
                >
                  Open Editor
                </Link>
                <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <ActionMenu 
                    vertical={false}
                    items={[
                      { label: "Rename", icon: <Edit2 size={16}/>, onClick: () => setRenameModal({ isOpen: true, id: selectedPage.id, title: selectedPage.title }) },
                      { label: "Change Color", icon: <Palette size={16}/>, onClick: () => setColorModal({ isOpen: true, id: selectedPage.id, color: selectedPage.color }) },
                      { label: selectedPage.isFavorite ? "Unfavorite" : "Favorite", icon: <Star size={16}/>, onClick: () => handleToggleFavorite(selectedPage) },
                      { label: "Move to...", icon: <FolderOutput size={16}/>, onClick: () => setMoveModal({ isOpen: true, id: selectedPage.id }) },
                      { label: "Duplicate", icon: <Copy size={16}/>, onClick: () => handleDuplicate(selectedPage) },
                      { label: selectedPage.isArchived ? "Restore" : "Archive", icon: <Archive size={16}/>, onClick: () => handleArchive(selectedPage) },
                      { label: "Delete", icon: <Trash2 size={16}/>, danger: true, onClick: () => handleDelete(selectedPage) },
                    ]}
                  />
                  <span className="text-xs text-gray-500 font-medium">More Actions</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <CreatePageModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setCreateModalOpen(false)} 
        spaceId={space.id}
      />

      <RenameModal
        isOpen={renameModal.isOpen}
        onClose={() => setRenameModal(prev => ({ ...prev, isOpen: false }))}
        initialName={renameModal.title}
        onRename={handleRename}
        title="Rename Page"
      />

      <ColorPickerModal
        isOpen={colorModal.isOpen}
        onClose={() => setColorModal(prev => ({ ...prev, isOpen: false }))}
        initialColor={colorModal.color}
        onColorChange={handleColorChange}
        title="Page Color"
      />

      <MovePageModal
        isOpen={moveModal.isOpen}
        onClose={() => setMoveModal(prev => ({ ...prev, isOpen: false }))}
        pageId={moveModal.id}
        currentSpaceId={space.id}
        onMove={handleMove}
      />
    </div>
  );
}
