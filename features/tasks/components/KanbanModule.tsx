"use client";

import { LoadingSkeleton } from "@/app/components/Loading";
import { useEffect, useState } from "react";
import { useBoardStore } from "../store/useBoardStore";
import { fetchBoards } from "../services/boardService";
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
    let disposed = false;
    async function refreshList() {
      const state = useBoardStore.getState();
      if (document.hidden || state.isLoadingBoards || state.isMoving || state.isLoadingBoard) return;
      const rows = await fetchBoards().catch(() => null);
      if (!rows || disposed || state.boards !== useBoardStore.getState().boards) return;
      if (rows.length !== state.boards.length || rows.some((row, i) => row.id !== state.boards[i].id || row.name !== state.boards[i].name)) {
        await loadBoards();
      }
    }
    const timer = window.setInterval(refreshList, 20000);
    window.addEventListener("focus", refreshList);
    return () => { disposed = true; clearInterval(timer); window.removeEventListener("focus", refreshList); };
  }, [loadBoards, loadLabels]);

  if (isLoadingBoards) return <LoadingSkeleton kind="board" />;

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
