"use client";

import { LoadingSkeleton } from "@/app/components/Loading";
import "../planning.css";
import dynamic from "next/dynamic";

// Lazy-load the client calendar module to avoid SSR issues with DnD Kit
const CalendarModule = dynamic(
  () => import("@/features/calendar/components/CalendarModule"),
  {
    ssr: false,
    loading: () => <LoadingSkeleton kind="calendar" />,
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
