"use client";

import React, { memo, useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import type { WeekDay, Task, DropData } from "../types/task";
import { TaskCard } from "./TaskCard";
import { selectTasksForDate } from "../store/calendarStore";
import { Plus } from "lucide-react";

// ─── Props ────────────────────────────────────────────────────────────────────

interface WeekViewProps {
  weekDays: WeekDay[];
  tasks: Task[];
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

// ─── WeekView ─────────────────────────────────────────────────────────────────

export const WeekView = memo(function WeekView({
  weekDays,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: WeekViewProps) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]"
      role="grid"
      aria-label="Calendar week view"
    >
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-border bg-secondary/30">
        {weekDays.map((day) => (
          <div
            key={day.dateString}
            role="columnheader"
            className={[
              "flex flex-col items-center py-3 text-center",
              day.isToday && "bg-primary/5",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {day.dayName}
            </span>
            <span
              className={[
                "mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                day.isToday
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground",
              ].join(" ")}
            >
              {day.dayNumber}
            </span>
          </div>
        ))}
      </div>

      {/* Day columns */}
      <div className="grid min-h-[480px] grid-cols-7 divide-x divide-border">
        {weekDays.map((day) => (
          <WeekDayColumn
            key={day.dateString}
            day={day}
            tasks={tasks}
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

// ─── WeekDayColumn ────────────────────────────────────────────────────────────

interface WeekDayColumnProps {
  day: WeekDay;
  tasks: Task[];
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

const WeekDayColumn = memo(function WeekDayColumn({
  day,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: WeekDayColumnProps) {
  const dropData: DropData = { type: "day", date: day.dateString };

  const { setNodeRef, isOver } = useDroppable({
    id: `day-${day.dateString}`,
    data: dropData,
  });

  const dayTasks = useMemo(
    () => selectTasksForDate(tasks, day.dateString),
    [tasks, day.dateString]
  );

  return (
    <div
      ref={setNodeRef}
      role="gridcell"
      aria-label={`${day.dateString}, ${dayTasks.length} tasks`}
      className={[
        "group relative flex flex-col gap-1.5 p-2 transition-all duration-150",
        day.isToday && "bg-primary/[0.03]",
        isOver && "bg-primary/10 ring-inset ring-2 ring-primary/30",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Task cards */}
      {dayTasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          variant="week"
          onEdit={onEditTask}
          onDelete={onDeleteTask}
          onDuplicate={onDuplicateTask}
        />
      ))}

      {/* Add task button */}
      <button
        type="button"
        aria-label={`Add task on ${day.dateString}`}
        onClick={() => onAddTask(day.dateString)}
        className="mt-auto hidden w-full items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-primary/10 hover:text-primary group-hover:flex"
      >
        <Plus className="h-3.5 w-3.5" />
        Add
      </button>

      {/* Drop indicator */}
      {isOver && (
        <div className="pointer-events-none absolute inset-0 border-2 border-dashed border-primary/40" />
      )}
    </div>
  );
});
