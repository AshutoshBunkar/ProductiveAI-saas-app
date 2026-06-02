import type { Metadata } from "next";
import AppShell from "@/app/components/AppShell";

export const metadata: Metadata = {
  title: "Calendar — Antigravity",
  description:
    "Plan, schedule, and manage your tasks with a powerful drag-and-drop calendar. Month and week views, draft tasks, and reminders.",
};

export default function CalendarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
