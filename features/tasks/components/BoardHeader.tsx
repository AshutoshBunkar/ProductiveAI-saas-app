"use client";

// ─── BoardHeader (with collaboration) ────────────────────────────────────────
// Extends the original header with:
//   • AvatarStack — live presence
//   • Collaboration button → CollaborationPanel slide-over
//   • Share button → copies invite URL
//   • Settings menu unchanged (rename / delete)

import { useMemo, useState } from "react";
import {
  Pencil, Trash2, Tags, CheckCircle2,
  Users, Share2, Settings,
} from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { computeBoardStats } from "../utils";
import FilterBar from "./FilterBar";
import ManageLabelsDialog from "../dialogs/ManageLabelsDialog";
import AvatarStack from "../../collaboration/components/AvatarStack";
import CollaborationPanel from "../../collaboration/components/CollaborationPanel";

export default function BoardHeader() {
  const boards = useBoardStore((s) => s.boards);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);
  const updateBoard = useBoardStore((s) => s.updateBoard);
  const deleteBoard = useBoardStore((s) => s.deleteBoard);

  const [menuOpen, setMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [showLabels, setShowLabels] = useState(false);
  const [showCollabPanel, setShowCollabPanel] = useState(false);

  const board = boards.find((b) => b.id === activeBoardId);


  const stats = useMemo(() => computeBoardStats(activeBoardId ? columns[activeBoardId] ?? [] : [], tasks), [columns, activeBoardId, tasks]);

  const handleRenameStart = () => {
    setRenameValue(board?.name ?? "");
    setIsRenaming(true);
    setMenuOpen(false);
  };

  const handleRenameSubmit = async () => {
    if (!activeBoardId || !renameValue.trim()) return;
    await updateBoard(activeBoardId, { name: renameValue.trim() });
    setIsRenaming(false);
  };

  const handleDelete = async () => {
    if (!activeBoardId) return;
    if (!confirm(`Delete "${board?.name}"? This cannot be undone.`)) return;
    await deleteBoard(activeBoardId);
    setMenuOpen(false);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/tasks?board=${activeBoardId}`;
    try {
      await navigator.clipboard.writeText(url);
      alert("Board link copied. Only existing members can open it.");
    } catch {
      prompt("Copy this link:", url);
    }
  };

  if (!board?.role) return null;

  return (
    <>
      <header className="flex flex-col gap-3 border-b border-border bg-background/80 px-5 py-4 backdrop-blur-sm">
        {/* Top row */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Board color dot */}
          <span
            className="h-4 w-4 shrink-0 rounded-full shadow-sm"
            style={{ backgroundColor: board.color }}
            aria-hidden="true"
          />

          {/* Title / rename input */}
          {isRenaming ? (
            <form
              onSubmit={(e) => { e.preventDefault(); handleRenameSubmit(); }}
              className="flex items-center gap-2"
            >
              <input
                autoFocus
                className="h-9 rounded-lg border border-primary bg-background px-3 text-lg font-semibold text-slate-900 outline-none ring-2 ring-primary/20"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                maxLength={50}
              />
              <button
                type="submit"
                className="h-9 rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsRenaming(false)}
                className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-slate-600 transition hover:bg-secondary"
              >
                Cancel
              </button>
            </form>
          ) : (
            <h1 className="text-xl font-semibold text-slate-950">{board.name}</h1>
          )}

          {/* Stats pills */}
          <div className="ml-2 flex items-center gap-2">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {stats.total} tasks
            </span>
            {stats.total > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-100">
                <CheckCircle2 className="h-3 w-3" />
                {stats.completionPct}%
              </span>
            )}
            {stats.overdue > 0 && (
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600 ring-1 ring-red-100">
                {stats.overdue} overdue
              </span>
            )}
          </div>

          {/* Right-side actions */}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {/* Live avatar stack */}
            <AvatarStack maxVisible={4} />

            {/* Labels manager */}
            {board.role !== "viewer" && <button
              type="button"
              onClick={() => setShowLabels(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-medium text-slate-600 transition hover:bg-secondary hover:text-slate-900"
              aria-label="Manage labels"
            >
              <Tags className="h-4 w-4" />
              <span className="hidden sm:inline">Labels</span>
            </button>}

            {/* Collaboration button */}
            <button
              type="button"
              id="collab-btn"
              onClick={() => setShowCollabPanel(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-medium text-slate-600 transition hover:bg-secondary hover:text-slate-900"
              aria-label="Collaboration settings"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Collaboration</span>
            </button>

            {/* Share button */}
            <button
              type="button"
              id="share-btn"
              onClick={handleShare}
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-medium text-slate-600 transition hover:bg-secondary hover:text-slate-900"
              aria-label="Copy board link for existing members" title="Copy link for existing members"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">Copy link</span>
            </button>

            {/* Settings / ⋯ menu */}
            {board?.role === "owner" && <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Board settings"
                aria-haspopup="true"
                aria-expanded={menuOpen}
                className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background text-slate-500 transition hover:bg-secondary hover:text-slate-900"
              >
                <Settings className="h-4 w-4" />
              </button>
              {menuOpen && (
                <>
                  <button
                    className="fixed inset-0 z-10"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                    type="button"
                  />
                  <div className="absolute right-0 top-full z-20 mt-1.5 w-44 rounded-xl border border-border bg-card py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={handleRenameStart}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-secondary"
                    >
                      <Pencil className="h-3.5 w-3.5 text-slate-400" />
                      Rename board
                    </button>
                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete board
                    </button>
                  </div>
                </>
              )}
            </div>}
          </div>
        </div>

        {/* Filter bar */}
        <FilterBar />
      </header>

      <ManageLabelsDialog isOpen={showLabels && board.role !== "viewer"} onClose={() => setShowLabels(false)} />

      {/* Collaboration Panel */}
      {activeBoardId && showCollabPanel && (
        <CollaborationPanel
          boardId={activeBoardId}
          boardName={board.name}
          boardColor={board.color}
          isOpen={showCollabPanel}
          onClose={() => setShowCollabPanel(false)}
        />
      )}
    </>
  );
}
