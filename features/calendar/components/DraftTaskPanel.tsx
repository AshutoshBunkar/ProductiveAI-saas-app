"use client";

import { Glass } from "@/app/components/Glass";

import { useCalendarPreferences } from "./CalendarPreferences";

import React, { memo, useMemo, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  Search,
  X,
  SlidersHorizontal,
  InboxIcon,
} from "lucide-react";
import type { Task, TaskFilter, DropData } from "../types/task";
import { TaskCard } from "./TaskCard";
import {
  selectDraftTasks,
  applyFilters,
} from "../store/calendarStore";
import { useCalendarStore } from "../store/calendarStore";
import { PRIORITY_CONFIG } from "../constants/categories";

// ─── Props ────────────────────────────────────────────────────────────────────

interface DraftTaskPanelProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
  onAddDraftTask: () => void;
}

// ─── DraftTaskPanel ───────────────────────────────────────────────────────────

export const DraftTaskPanel = memo(function DraftTaskPanel({
  tasks,
  onEditTask,
  onDeleteTask,
  onDuplicateTask,
  onAddDraftTask,
}: DraftTaskPanelProps) {
  const {categories} = useCalendarPreferences();
  const filters = useCalendarStore((s) => s.filters);
  const setFilters = useCalendarStore((s) => s.setFilters);
  const clearFilters = useCalendarStore((s) => s.clearFilters);
  const [showFilters, setShowFilters] = useState(false);

  const dropData: DropData = { type: "draft" };
  const { setNodeRef, isOver } = useDroppable({
    id: "draft-panel",
    data: dropData,
  });

  const completed = tasks.filter(t => !t.columnId && !t.scheduledDate && !t.dueDate && t.status === "completed");
  const draftTasks = useMemo(() => selectDraftTasks(tasks), [tasks]);
  const filteredTasks = useMemo(
    () => applyFilters(draftTasks, filters),
    [draftTasks, filters]
  );

  const hasActiveFilters =
    !!filters.search ||
    !!filters.categorySlug ||
    !!filters.priority;

  return (
    <aside
      ref={setNodeRef}
      id="draft-task-panel"
      aria-label="Draft tasks panel"
      className={[
        "draft-panel flex min-h-0 flex-col overflow-hidden rounded-[24px] border transition-all duration-200",
        "bg-card shadow-sm",
        isOver
          ? "border-primary/60 ring-2 ring-primary/25 bg-primary/5"
          : "border-border",
      ].join(" ")}
    >
      {/* Panel header */}
      <div className="border-b border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-medium tracking-tight text-foreground">
              Draft Tasks
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {draftTasks.length} unscheduled
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Toggle filters"
              aria-pressed={showFilters}
              onClick={() => setShowFilters((v) => !v)}
              className={[
                "flex size-11 items-center justify-center rounded-full border transition",
                showFilters || hasActiveFilters
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Add draft task"
              onClick={onAddDraftTask}
              className="flex h-11 items-center gap-1.5 rounded-full bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              + Draft
            </button>
          </div>
        </div>

        {/* Search */}
        <label className="glass-host liquid-search relative mt-3 flex h-11 items-center gap-2 rounded-full border border-border px-3">
          <Glass />
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search drafts</span>
          <input
            type="search"
            placeholder="Search drafts..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => setFilters({ search: "" })}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {/* Expanded filters */}
        {showFilters && (
          <div className="mt-3 space-y-2">
            {/* Category filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Category
              </label>
              <div className="flex flex-wrap gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() =>
                      setFilters({
                        categorySlug:
                          filters.categorySlug === cat.slug ? null : cat.slug,
                      })
                    }
                    className={[
                      "rounded-full px-2.5 py-1 text-xs font-semibold transition",
                      filters.categorySlug === cat.slug
                        ? `${cat.bgClass} ${cat.textClass} ring-1 ${cat.borderClass}`
                        : "bg-secondary text-muted-foreground hover:bg-secondary/80",
                    ].join(" ")}
                  >
                    {cat.color && <span className="mr-1 inline-block size-2 rounded-full" style={{backgroundColor:cat.color}}/>}{cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority filter */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Priority
              </label>
              <div className="flex flex-wrap gap-1">
                {(["low", "medium", "high", "urgent"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setFilters({
                        priority: filters.priority === p ? null : p,
                      })
                    }
                    className={[
                      "rounded-full px-2.5 py-1 text-xs font-semibold transition capitalize",
                      filters.priority === p
                        ? `${PRIORITY_CONFIG[p].bgClass} ${PRIORITY_CONFIG[p].textClass}`
                        : "bg-secondary text-muted-foreground hover:bg-secondary/80",
                    ].join(" ")}
                  >
                    {PRIORITY_CONFIG[p].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort + Clear */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Sort:
                </label>
                <select
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters({ sortBy: e.target.value as TaskFilter["sortBy"] })
                  }
                  className="rounded border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground outline-none"
                >
                  <option value="createdAt">Created</option>
                  <option value="dueDate">Due date</option>
                  <option value="priority">Priority</option>
                  <option value="title">Title</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setFilters({
                      sortDir: filters.sortDir === "asc" ? "desc" : "asc",
                    })
                  }
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {filters.sortDir === "asc" ? "↑ Asc" : "↓ Desc"}
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-700"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Task list */}
      <div
        className={[
          "max-h-[max(280px,60dvh)] overflow-y-auto p-3",
          "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border",
        ].join(" ")}
      >
        {filteredTasks.length === 0 ? (
          <EmptyState
            hasFilters={hasActiveFilters || !!filters.search}
            onAddTask={onAddDraftTask}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {filteredTasks.map((task) => (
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
        )}

        {/* Drop hint when dragging over */}
        {isOver && (
          <div className="mt-2 rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 py-4 text-center text-xs font-medium text-primary">
            Drop here to unschedule
          </div>
        )}
      </div>
      {completed.length > 0 && (
        <details className="border-t border-border p-4 text-sm">
          <summary className="cursor-pointer font-semibold">Completed without a date ({completed.length})</summary>
          {completed.map(task => (
            <button key={task.id} type="button" onClick={() => onEditTask(task)}
              className="block min-h-11 w-full truncate text-left text-muted-foreground hover:text-foreground">
              ✓ {task.title}
            </button>
          ))}
        </details>
      )}
    </aside>
  );
});

// ─── EmptyState ───────────────────────────────────────────────────────────────

function EmptyState({
  hasFilters,
  onAddTask,
}: {
  hasFilters: boolean;
  onAddTask: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
        <InboxIcon className="h-6 w-6 text-muted-foreground" />
      </div>
      {hasFilters ? (
        <>
          <p className="text-sm font-medium text-foreground">No results</p>
          <p className="text-xs text-muted-foreground">
            Try adjusting your filters
          </p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-foreground">
            No draft tasks yet
          </p>
          <p className="text-xs text-muted-foreground">
            Tasks without a date live here
          </p>
          <button
            type="button"
            onClick={onAddTask}
            className="mt-1 min-h-11 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Create draft
          </button>
        </>
      )}
    </div>
  );
}
