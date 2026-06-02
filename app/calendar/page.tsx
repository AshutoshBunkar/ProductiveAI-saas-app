"use client";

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
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
      <h1 className="sr-only">Calendar</h1>
      <CalendarModule />
    </div>
  );
}
