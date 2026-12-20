"use client";

import React, { memo, useMemo, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import type { CalendarDay, Task } from "../types/task";
import type { DropData } from "../types/task";
import { TaskCard } from "./TaskCard";
import { selectTasksForDate } from "../store/calendarStore";

// ─── Props ────────────────────────────────────────────────────────────────────

interface DayCellProps {
  day: CalendarDay;
  tasks: Task[];
  onDayClick: (dateStr: string) => void;
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

// ─── DayCell ──────────────────────────────────────────────────────────────────

export const DayCell = memo(function DayCell({
  day,
  tasks,
  onDayClick,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: DayCellProps) {
  const dropData: DropData = {
    type: "day",
    date: day.dateString,
  };

  const { setNodeRef, isOver } = useDroppable({
    id: `day-${day.dateString}`,
    data: dropData,
  });

  const dayTasks = useMemo(
    () => selectTasksForDate(tasks, day.dateString),
    [tasks, day.dateString]
  );

  const [expanded, setExpanded] = useState(false);
  const visibleTasks = expanded ? dayTasks : dayTasks.slice(0, 3);
  const overflowCount = dayTasks.length - 3;

  return (
    <div
      ref={setNodeRef}
      role="gridcell"
      aria-label={`${day.dateString}${day.isToday ? ", today" : ""}, ${dayTasks.length} tasks`}
      onClick={() => onDayClick(day.dateString)}
      className={[
        "group relative flex min-h-[108px] min-w-0 flex-col rounded-2xl border p-1.5 transition-all duration-150",
        "cursor-pointer focus-within:z-10",
        // Base state
        !day.isCurrentMonth && "opacity-70",
        // Today ring
        day.isToday
          ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
          : "border-border bg-card hover:border-primary/20 hover:bg-primary/[0.02]",
        // Selected
        day.isSelected && !day.isToday && "border-primary/30 bg-primary/5",
        // Weekend tint
        day.isWeekend && day.isCurrentMonth && !day.isToday
          ? "bg-secondary/40"
          : "",
        // DnD hover
        isOver &&
          "border-primary/60 bg-primary/10 ring-2 ring-primary/30 shadow-md",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Day number */}
      <div className="relative mb-1 flex items-center justify-between px-0.5">
        <span
          className={[
            "flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors",
            day.isToday
              ? "bg-primary text-primary-foreground"
              : day.isCurrentMonth
              ? "text-foreground"
              : "text-muted-foreground",
          ].join(" ")}
        >
          {day.date.getDate()}
        </span>

        {/* Add task button (appears on hover) */}
        <button
          type="button"
          aria-label={`Add task on ${day.dateString}`}
          onClick={(e) => {
            e.stopPropagation();
            onAddTask(day.dateString);
          }}
          className="planner-reveal grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Task pills */}
      <div className="-mt-8 flex max-h-68 flex-col gap-0.5 overflow-y-auto pt-8">
        {visibleTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            variant="month"
            onEdit={onEditTask}
            onDelete={onDeleteTask}
            onDuplicate={onDuplicateTask}
          />
        ))}

        {/* Overflow badge */}
        {overflowCount > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={event => { event.stopPropagation(); setExpanded(value => !value); }}
            className="shrink-0 px-1.5 text-left text-xs font-medium text-primary hover:underline"
          >
            {expanded ? "Show less" : `+${overflowCount} more`}
          </button>
        )}
      </div>

      {/* Drop indicator overlay */}
      {isOver && (
        <div className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-dashed border-primary/40" />
      )}
    </div>
  );
});
