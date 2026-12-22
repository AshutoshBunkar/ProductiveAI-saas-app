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

  function getBoardTaskCount(boardId: number, total = 0): number {
    const cols = columns[boardId];
    if (!cols) return total;
    return cols.reduce((sum, col) => sum + (tasks[col.id]?.length ?? 0), 0);
  }

  return (
    <>
      <aside
        className={[
          "board-list flex shrink-0 flex-col rounded-[24px] border border-border bg-card transition-[width] duration-300",
          isCollapsed ? "min-[1152px]:w-[68px]" : "min-[1152px]:w-[214px]",
        ].join(" ")}
      >
        {/* Header */}
        <div
          className={[
            "board-list-heading flex h-16 shrink-0 items-center gap-2 border-b border-border px-3",
            isCollapsed ? "justify-center" : "justify-between",
          ].join(" ")}
        >
          {!isCollapsed && (
            <div className="flex min-w-0 items-center gap-2">
              <Layout className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate text-sm font-semibold text-foreground">
                My Boards
              </span>
            </div>
          )}
          <button
            aria-label={isCollapsed ? "Expand boards sidebar" : "Collapse boards sidebar"}
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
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
        <div className={["board-create px-3 pt-3", isCollapsed ? "flex justify-center" : ""].join(" ")}>
          <button
            id="create-board-btn"
            type="button"
            onClick={() => setShowCreate(true)}
            title="Create board"
            className={[
              "flex items-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90",
              isCollapsed ? "size-11 justify-center" : "h-11 w-full justify-center px-3",
            ].join(" ")}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Create board</span>}
          </button>
        </div>

        {/* Board list */}
        <nav className="board-options mt-2 flex-1 space-y-1 overflow-y-auto p-3" aria-label="Boards">
          {boards.length === 0 ? (
            !isCollapsed && (
              <div className="board-empty mt-6 rounded-xl border border-dashed border-border bg-background/50 p-4 text-center">
                <p className="text-xs font-medium text-muted-foreground">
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
                  aria-pressed={activeBoardId === board.id}
                  onClick={() => setActiveBoard(board.id)}
                  className={[
                    "flex size-11 items-center justify-center rounded-full transition",
                    activeBoardId === board.id
                      ? "bg-secondary ring-1 ring-ring"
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
                  taskCount={getBoardTaskCount(board.id, board.totalTasks)}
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
