"use client";

import { useState } from "react";
import { Plus, Layout, ChevronLeft } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import BoardCard from "./BoardCard";
import CreateBoardDialog from "../dialogs/CreateBoardDialog";

interface Props {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function BoardSidebar({ isCollapsed, onToggle }: Props) {
  const [showCreate, setShowCreate] = useState(false);

  const boards = useBoardStore((s) => s.boards);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard);

  function getBoardTaskCount(boardId: number): number {
    const cols = columns[boardId] ?? [];
    return cols.reduce((sum, col) => sum + (tasks[col.id]?.length ?? 0), 0);
  }

  return (
    <>
      <aside
        className={[
          "flex h-full shrink-0 flex-col border-r border-border bg-[hsl(var(--sidebar))] transition-all duration-300",
          isCollapsed ? "w-14" : "w-[280px]",
        ].join(" ")}
      >
        {/* Header */}
        <div
          className={[
            "flex h-14 items-center gap-2 border-b border-border px-3",
            isCollapsed ? "justify-center" : "justify-between",
          ].join(" ")}
        >
          {!isCollapsed && (
            <div className="flex min-w-0 items-center gap-2">
              <Layout className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate text-sm font-semibold text-slate-900">
                My Boards
              </span>
            </div>
          )}
          <button
            aria-label={isCollapsed ? "Expand boards sidebar" : "Collapse boards sidebar"}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-secondary hover:text-slate-700"
            onClick={onToggle}
            type="button"
          >
            <ChevronLeft
              className={[
                "h-4 w-4 transition-transform duration-300",
                isCollapsed ? "rotate-180" : "",
              ].join(" ")}
            />
          </button>
        </div>

        {/* Create button */}
        <div className={["px-3 pt-3", isCollapsed ? "flex justify-center" : ""].join(" ")}>
          <button
            id="create-board-btn"
            type="button"
            onClick={() => setShowCreate(true)}
            title="Create board"
            className={[
              "flex items-center gap-2 rounded-lg bg-slate-950 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800",
              isCollapsed ? "h-9 w-9 justify-center" : "h-9 w-full px-3",
            ].join(" ")}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Create board</span>}
          </button>
        </div>

        {/* Board list */}
        <nav className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Boards">
          {boards.length === 0 ? (
            !isCollapsed && (
              <div className="mt-6 rounded-xl border border-dashed border-border bg-background/50 p-4 text-center">
                <p className="text-xs font-medium text-slate-500">
                  No boards yet.
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Click &ldquo;Create board&rdquo; to get started.
                </p>
              </div>
            )
          ) : (
            boards.map((board) =>
              isCollapsed ? (
                <button
                  key={board.id}
                  type="button"
                  title={board.name}
                  aria-label={board.name}
                  onClick={() => setActiveBoard(board.id)}
                  className={[
                    "flex h-9 w-9 items-center justify-center rounded-lg transition",
                    activeBoardId === board.id
                      ? "bg-slate-950/[0.07] ring-1 ring-slate-950/10"
                      : "hover:bg-secondary",
                  ].join(" ")}
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: board.color }}
                  />
                </button>
              ) : (
                <BoardCard
                  key={board.id}
                  board={board}
                  isActive={activeBoardId === board.id}
                  taskCount={getBoardTaskCount(board.id)}
                  onClick={() => setActiveBoard(board.id)}
                />
              )
            )
          )}
        </nav>
      </aside>

      <CreateBoardDialog isOpen={showCreate} onClose={() => setShowCreate(false)} />
    </>
  );
}
