"use client";

import { LoadingSkeleton } from "@/app/components/Loading";
import "../planning.css";
import dynamic from "next/dynamic";

const KanbanModule = dynamic(
  () => import("@/features/tasks/components/KanbanModule"),
  {
    ssr: false,
    loading: () => <LoadingSkeleton kind="board" />,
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
