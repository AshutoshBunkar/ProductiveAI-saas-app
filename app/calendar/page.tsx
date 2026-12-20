"use client";

import "../planning.css";
import dynamic from "next/dynamic";

// Lazy-load the client calendar module to avoid SSR issues with DnD Kit
const CalendarModule = dynamic(
  () => import("@/features/calendar/components/CalendarModule"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">
            Loading calendar...
          </p>
        </div>
      </div>
    ),
  }
);

export default function CalendarPage() {
  return (
    <main className="planner min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1600px] pb-24 lg:pb-6">
        <h1 className="sr-only">Calendar</h1>
        <CalendarModule />
      </div>
    </main>
  );
}
