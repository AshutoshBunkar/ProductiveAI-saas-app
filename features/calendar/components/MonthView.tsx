"use client";

import React, { memo } from "react";
import type { CalendarDay, Task } from "../types/task";
import { DayCell } from "./DayCell";
import { DAY_LABELS } from "../constants/categories";

// ─── Props ────────────────────────────────────────────────────────────────────

interface MonthViewProps {
  grid: CalendarDay[];
  tasks: Task[];
  onDayClick: (dateStr: string) => void;
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

// ─── MonthView ────────────────────────────────────────────────────────────────

export const MonthView = memo(function MonthView({
  grid,
  tasks,
  onDayClick,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: MonthViewProps) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]"
      role="grid"
      aria-label="Calendar month view"
    >
      {/* Day-of-week header */}
      <div
        className="grid grid-cols-7 border-b border-border bg-secondary/30"
        role="row"
      >
        {DAY_LABELS.map((label) => (
          <div
            key={label}
            role="columnheader"
            aria-label={label}
            className="py-2.5 text-center text-xs font-semibold tracking-wide text-muted-foreground"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar grid — 6 rows × 7 columns */}
      <div className="grid flex-1 grid-cols-7 gap-1 p-1.5">
        {grid.map((day) => (
          <DayCell
            key={day.dateString}
            day={day}
            tasks={tasks}
            onDayClick={onDayClick}
            onAddTask={onAddTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onDuplicateTask={onDuplicateTask}
          />
        ))}
      </div>
    </div>
  );
});
