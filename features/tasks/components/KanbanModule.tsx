"use client";

import { useEffect, useState } from "react";
import { useBoardStore } from "../store/useBoardStore";
import BoardSidebar from "./BoardSidebar";
import BoardHeader from "./BoardHeader";
import KanbanBoard from "./KanbanBoard";
import BoardInsights from "./BoardInsights";
import CollaborationProvider from "../../collaboration/providers/CollaborationProvider";

export default function KanbanModule() {
  const error = useBoardStore(s => s.error);
  const loadBoards = useBoardStore((s) => s.loadBoards);
  const loadLabels = useBoardStore((s) => s.loadLabels);
  const isLoadingBoards = useBoardStore((s) => s.isLoadingBoards);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const role = useBoardStore(s => s.boards.find(board => board.id === s.activeBoardId)?.role);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    loadBoards();
    loadLabels();
  }, [loadBoards, loadLabels]);

  if (isLoadingBoards) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-border border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading boards…</p>
        </div>
      </div>
    );
  }

  // The board content that needs collaboration context
  const boardContent = (
    <div className="flex min-h-full flex-col">
      <div className="board-layout flex flex-1 gap-4">
        {/* Boards Sidebar */}
        <BoardSidebar
          isCollapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((v) => !v)}
        />

        {/* Main board area */}
        <div className="flex flex-1 min-w-0 flex-col gap-4">
          <BoardHeader />
          {error && <p role="alert" className="bg-red-50 dark:bg-red-950 px-5 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="board-lanes flex flex-1 overflow-hidden">
            <KanbanBoard />
          </div>
          <BoardInsights />
        </div>
      </div>
    </div>
  );

  // When a board is active, wrap with Liveblocks room for that board
  if (activeBoardId && role) {
    return (
      <CollaborationProvider key={activeBoardId} boardId={activeBoardId}>
        {boardContent}
      </CollaborationProvider>
    );
  }

  // No board selected yet — show without collaboration context
  return boardContent;
}
