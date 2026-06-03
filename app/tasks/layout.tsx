import type { Metadata } from "next";
import AppShell from "@/app/components/AppShell";

export const metadata: Metadata = {
  title: "Kanban Board — Antigravity",
  description:
    "Manage tasks with a powerful drag-and-drop Kanban board. Create boards, columns, and tasks with priorities, labels, and due dates.",
};

export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
