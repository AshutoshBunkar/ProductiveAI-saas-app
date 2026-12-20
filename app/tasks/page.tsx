"use client";

import "../planning.css";
import dynamic from "next/dynamic";

const KanbanModule = dynamic(
  () => import("@/features/tasks/components/KanbanModule"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">
            Loading board…
          </p>
        </div>
      </div>
    ),
  }
);

export default function TasksPage() {
  return (
    <main className="planner board-page min-h-0 flex-1 overflow-auto">
      <h1 className="sr-only">Kanban Board</h1>
      <KanbanModule />
    </main>
  );
}
