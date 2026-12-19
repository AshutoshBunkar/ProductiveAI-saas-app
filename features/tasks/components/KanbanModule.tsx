"use client";

import { useEffect, useState } from "react";
import { useBoardStore } from "../store/useBoardStore";
import BoardSidebar from "./BoardSidebar";
import BoardHeader from "./BoardHeader";
import KanbanBoard from "./KanbanBoard";
import BoardInsights from "./BoardInsights";
import CollaborationProvider from "../../collaboration/providers/CollaborationProvider";
import { getRoomId } from "../../collaboration/utils/roomId";

export default function KanbanModule() {
  const error = useBoardStore(s => s.error);
  const loadBoards = useBoardStore((s) => s.loadBoards);
  const loadLabels = useBoardStore((s) => s.loadLabels);
  const isLoadingBoards = useBoardStore((s) => s.isLoadingBoards);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    loadBoards();
    loadLabels();
    const refresh = () => {
      const state = useBoardStore.getState();
      if (state.activeBoardId && !state.isMoving && !document.querySelector('[role="dialog"]')) {
        state.loadBoardDetail(state.activeBoardId);
      }
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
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
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-1 min-h-0">
        {/* Boards Sidebar */}
        <BoardSidebar
          isCollapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((v) => !v)}
        />

        {/* Main board area */}
        <div className="flex flex-1 min-w-0 flex-col">
          <BoardHeader />
          {error && <p role="alert" className="bg-red-50 px-5 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <KanbanBoard />
          </div>
          <BoardInsights />
        </div>
      </div>
    </div>
  );

  // When a board is active, wrap with Liveblocks room for that board
  if (activeBoardId) {
    const roomId = getRoomId("board", activeBoardId);
    return (
      <CollaborationProvider roomId={roomId}>
        {boardContent}
      </CollaborationProvider>
    );
  }

  // No board selected yet — show without collaboration context
  return boardContent;
}
