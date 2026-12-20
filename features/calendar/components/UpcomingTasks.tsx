"use client";

import React, { memo, useMemo } from "react";
import { CalendarDays, Clock, ListChecks } from "lucide-react";
import type { Task } from "../types/task";
import { TaskCard } from "./TaskCard";
import {
  selectUpcomingGroups,
} from "../store/calendarStore";

// ─── Props ────────────────────────────────────────────────────────────────────

interface UpcomingTasksProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

// ─── UpcomingTasks ────────────────────────────────────────────────────────────

export const UpcomingTasks = memo(function UpcomingTasks({
  tasks,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: UpcomingTasksProps) {
  const groups = useMemo(() => selectUpcomingGroups(tasks), [tasks]);

  const hasAnyTask =
    groups.today.length > 0 ||
    groups.tomorrow.length > 0 ||
    groups.thisWeek.length > 0;

  return (
    <section
      aria-label="Upcoming tasks"
      className="rounded-[24px] border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      {/* Section header */}
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-primary">
          <CalendarDays className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-xl font-medium tracking-tight text-foreground">
            Upcoming Tasks
          </h2>
          <p className="text-xs text-muted-foreground">
            {hasAnyTask
              ? `${groups.today.length + groups.tomorrow.length + groups.thisWeek.length} scheduled`
              : "Nothing scheduled yet"}
          </p>
        </div>
      </div>

      {hasAnyTask ? (
        <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))]">
          <UpcomingGroup
            label="Today"
            icon={Clock}
            tasks={groups.today}
            accentClass="bg-rose-100 text-rose-700"
            emptyText="Nothing today"
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onDuplicateTask={onDuplicateTask}
          />
          <UpcomingGroup
            label="Tomorrow"
            icon={CalendarDays}
            tasks={groups.tomorrow}
            accentClass="bg-amber-100 text-amber-700"
            emptyText="Nothing tomorrow"
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onDuplicateTask={onDuplicateTask}
          />
          <UpcomingGroup
            label="This Week"
            icon={ListChecks}
            tasks={groups.thisWeek}
            accentClass="bg-sky-100 text-sky-700"
            emptyText="All clear this week"
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onDuplicateTask={onDuplicateTask}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            No upcoming tasks scheduled
          </p>
          <p className="text-xs text-muted-foreground">
            Drag tasks from the Draft panel onto the calendar to schedule them
          </p>
        </div>
      )}
    </section>
  );
});

// ─── UpcomingGroup ────────────────────────────────────────────────────────────

interface UpcomingGroupProps {
  label: string;
  icon: React.ElementType;
  tasks: Task[];
  accentClass: string;
  emptyText: string;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
}

function UpcomingGroup({
  label,
  icon: Icon,
  tasks,
  accentClass,
  emptyText,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
}: UpcomingGroupProps) {
  return (
    <div>
      {/* Group header */}
      <div className="mb-3 flex items-center gap-2">
        <span
          className={[
            "grid h-7 w-7 place-items-center rounded-lg text-xs",
            accentClass,
          ].join(" ")}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-semibold text-foreground">{label}</span>
        {tasks.length > 0 && (
          <span className="ml-auto rounded-full bg-secondary px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
            {tasks.length}
          </span>
        )}
      </div>

      {/* Task list */}
      {tasks.length > 0 ? (
        <div className="flex flex-col gap-2">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              variant="panel"
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onDuplicate={onDuplicateTask}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
          {emptyText}
        </p>
      )}
    </div>
  );
}
