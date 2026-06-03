"use client";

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
    <div className="flex h-[calc(100vh-0px)] flex-col" style={{ height: "calc(100vh)" }}>
      <h1 className="sr-only">Kanban Board</h1>
      <KanbanModule />
    </div>
  );
}
