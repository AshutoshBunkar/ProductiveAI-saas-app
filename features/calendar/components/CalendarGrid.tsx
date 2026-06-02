"use client";

import React, { memo } from "react";
import type { CalendarDay, WeekDay, Task, CalendarView } from "../types/task";
import { MonthView } from "./MonthView";
import { WeekView } from "./WeekView";

// ─── Props ────────────────────────────────────────────────────────────────────

interface CalendarGridProps {
  view: CalendarView;
  monthGrid: CalendarDay[];
  weekDays: WeekDay[];
  tasks: Task[];
  onDayClick: (dateStr: string) => void;
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

// ─── CalendarGrid ─────────────────────────────────────────────────────────────

export const CalendarGrid = memo(function CalendarGrid({
  view,
  monthGrid,
  weekDays,
  tasks,
  onDayClick,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: CalendarGridProps) {
  if (view === "week") {
    return (
      <WeekView
        weekDays={weekDays}
        tasks={tasks}
        onAddTask={onAddTask}
        onEditTask={onEditTask}
        onDeleteTask={onDeleteTask}
        onDuplicateTask={onDuplicateTask}
      />
    );
  }

  return (
    <MonthView
      grid={monthGrid}
      tasks={tasks}
      onDayClick={onDayClick}
      onAddTask={onAddTask}
      onEditTask={onEditTask}
      onDeleteTask={onDeleteTask}
      onDuplicateTask={onDuplicateTask}
    />
  );
});
