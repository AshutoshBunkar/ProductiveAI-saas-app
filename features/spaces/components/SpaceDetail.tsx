"use client";

import { Glass } from "@/app/components/Glass";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSpaceMutation } from "./useSpaceMutation";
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
  isArchived: boolean;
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
  const { run, error } = useSpaceMutation();
  const pages = initialPages;
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("Recently Updated");
  const [activeTab, setActiveTab] = useState("Active"); // Active, Archived
  
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [selection, setSelectedPage] = useState<Page | null>(null);
  const selectedPage = pages.find(page => page.id === selection?.id);

  // Modals state
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; id: number; title: string }>({ isOpen: false, id: 0, title: "" });
  const [colorModal, setColorModal] = useState<{ isOpen: boolean; id: number; color: string }>({ isOpen: false, id: 0, color: "" });
  const [moveModal, setMoveModal] = useState<{ isOpen: boolean; id: number }>({ isOpen: false, id: 0 });

  const handleRename = async (newTitle: string) => {
    await run(() => renamePage(renameModal.id, newTitle));
  };

  const handleColorChange = async (newColor: string) => {
    await run(() => updatePageColor(colorModal.id, newColor));
  };

  const handleToggleFavorite = async (page: Page) => {
    await run(() => togglePageFavorite(page.id, !page.isFavorite));
  };

  const handleArchive = async (page: Page) => {
    const isArchiving = !page.isArchived;
    await run(() => archivePage(page.id, isArchiving));
    if (selectedPage?.id === page.id) setSelectedPage(null);
  };

  const handleDelete = async (page: Page) => {
    const isArchived = page.isArchived;
    if (window.confirm(isArchived ? `Are you sure you want to permanently delete "${page.title}"?` : `Are you sure you want to delete "${page.title}"?`)) {
      if (selectedPage?.id === page.id) setSelectedPage(null);
      await run(() => deletePage(page.id));
    }
  };

  const handleDuplicate = async (page: Page) => {
    await run(() => duplicatePage(page.id));
  };

  const handleMove = async (targetSpaceId: number) => {
    if (selectedPage?.id === moveModal.id) setSelectedPage(null);
    await run(() => movePage(moveModal.id, targetSpaceId));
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
    <div role="main" className="space-view min-h-0 flex-1 overflow-y-auto">
      {error && <p role="alert" className="p-3 text-red-700 dark:text-red-300">{error}</p>}
      <div className="w-full max-w-(--workspace-width) mx-auto">
        {/* Breadcrumb & Header */}
        <div className="editor-banner space-heading mb-5 flex flex-wrap justify-between items-center gap-4 workspace-banner">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4 font-medium">
              <Link href="/pages-spaces" className="hover:text-primary transition-colors">ALL SPACES</Link>
              <ChevronRight size={14} />
              <span className="truncate border-l-4 pl-2 text-foreground" style={{ borderLeftColor: space.color }}>{space.name.toUpperCase()}</span>
            </div>
            <h1 className="wrap-anywhere workspace-title">{space.name}</h1>
            <p className="text-sm text-muted-foreground mt-1">{pages.filter(p => !p.isArchived).length} active pages {space.isArchived && "· Archived space"}</p>
          </div>
          
          <div className="flex min-w-0 items-center gap-2 w-full lg:w-auto">
            <div className="glass-host liquid-search relative min-w-0 flex-1 lg:w-60 group rounded-full">
              <Glass />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
              <input
                type="text"
                aria-label="Search pages" placeholder="Search pages"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11 w-full rounded-full border border-border pl-11 pr-3 text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <button
              disabled={space.isArchived}
              aria-label="New page" onClick={() => setCreateModalOpen(true)}
              className="space-primary flex items-center gap-2 shrink-0"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">New Page</span>
            </button>
          </div>
        </div>

        {/* Tabs & Sort */}
        <div className="mb-5 flex flex-wrap justify-between items-center gap-3">
          <div className="flex max-w-full items-center gap-1 p-1 bg-secondary rounded-full overflow-x-auto">
            {["Active", "Archived"].map((tab) => (
              <button
                key={tab} aria-pressed={activeTab === tab}
                onClick={() => { setActiveTab(tab); setSelectedPage(null); }}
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
              <option value="Name">Name A-Z</option>
              <option value="Template Type">Template Type</option>
              <option value="Favorites">Favorites</option>
            </select>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
          {/* Pages List */}
          <div className="min-w-0 w-full xl:flex-1 bg-card rounded-[24px] shadow-sm border border-border overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-secondary/70">
                <tr className="border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <th className="py-4 px-3">Page Name</th>
                  <th className="py-4 px-3">Type</th>
                  <th className="py-4 px-3 hidden md:table-cell">Last Updated</th>
                  <th className="py-4 px-3 hidden sm:table-cell">Updated By</th>
                  <th className="py-4 px-3 w-16 text-center"></th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedPages.map(page => (
                  <tr 
                    key={page.id} 
                    onClick={() => setSelectedPage(page)}
                    className={`border-b border-border hover:bg-accent/50 cursor-pointer transition-colors ${selectedPage?.id === page.id ? 'bg-accent' : ''} ${page.isArchived ? 'opacity-75' : ''}`}
                  >
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl" style={{ backgroundColor: `${page.color || '#557b79'}15`, color: page.color || '#557b79' }}>
                          <FileText size={18} />
                        </div>
                        <button type="button" className="wrap-anywhere text-left font-medium text-foreground" aria-pressed={selectedPage?.id === page.id}>
                          {page.title}
                        </button>
                        {page.isFavorite && <Star size={16} className="text-yellow-400 shrink-0" fill="currentColor" />}
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-secondary text-foreground">
                        {page.type}
                      </span>
                    </td>
                    <td className="py-4 px-3 text-sm text-muted-foreground hidden md:table-cell">
                      {formatDistanceToNow(new Date(page.updatedAt), { addSuffix: true })}
                    </td>
                    <td className="py-4 px-3 hidden sm:table-cell">
                      <div className="flex items-center gap-2">
                        {page.user.imageUrl ? (
                          <Image unoptimized width={24} height={24} src={page.user.imageUrl} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center text-xs text-primary font-medium">
                            {page.user.name?.charAt(0) || "U"}
                          </div>
                        )}
                        <span className="text-sm text-muted-foreground">{page.user.name || "Unknown"}</span>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-right" onClick={(e) => e.stopPropagation()}>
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
                    <td colSpan={5} className="py-12 text-center text-muted-foreground">
                      {search ? "No matching results found." : activeTab === "Archived" ? "No archived pages." : "Create your first page inside this Space."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Preview Panel */}
          {selectedPage && (
            <div className="w-full xl:w-72 shrink-0 wrap-anywhere bg-card rounded-[24px] shadow-sm border border-border p-6 flex flex-col overflow-y-auto">
              <div className="flex items-start justify-between mb-6">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: `${selectedPage.color || '#557b79'}15`, color: selectedPage.color || '#557b79' }}
                >
                  <FileText size={24} />
                </div>
                {selectedPage.isFavorite && (
                  <Star size={20} className="text-yellow-400" fill="currentColor" />
                )}
              </div>
              
              <h3 className="text-xl font-semibold text-foreground mb-2">{selectedPage.title}</h3>
              
              <span className="inline-flex self-start items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-foreground mb-6">
                {selectedPage.type}
              </span>

              <div className="space-y-4 text-sm mb-8">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Space</span>
                  <span className="font-medium text-foreground">{space.name}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Last edited</span>
                  <span className="font-medium text-foreground">
                    {formatDistanceToNow(new Date(selectedPage.updatedAt), { addSuffix: true })}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Status</span>
                  <span className="font-medium text-foreground">{selectedPage.isArchived ? "Archived" : "Active"}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Edited by</span>
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                     {selectedPage.user.imageUrl ? (
                        <Image unoptimized width={20} height={20} src={selectedPage.user.imageUrl} alt="" className="w-5 h-5 rounded-full" />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-accent flex items-center justify-center text-xs text-primary">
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
                  className="space-primary w-full flex justify-center items-center"
                >
                  Open Editor
                </Link>
                <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-border">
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
                  <span className="text-xs text-muted-foreground font-medium">More Actions</span>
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
        key={String(moveModal.isOpen)}
        currentSpaceId={space.id}
        onMove={handleMove}
      />
    </div>
  );
}
