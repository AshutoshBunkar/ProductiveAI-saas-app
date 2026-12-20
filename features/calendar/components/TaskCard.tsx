"use client";

import { useCalendarPreferences } from "./CalendarPreferences";

import React, { memo, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Bell, Copy, Pencil, Trash2 } from "lucide-react";
import type { Task } from "../types/task";
import type { DragData } from "../types/task";
import { PRIORITY_CONFIG } from "../constants/categories";

// ─── Props ────────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  variant?: "month" | "week" | "panel";
  onEdit?: (task: Task) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  /** When true, renders without drag wrapper (e.g. inside DragOverlay) */
  isDragOverlay?: boolean;
}

// ─── TaskCard ─────────────────────────────────────────────────────────────────

export const TaskCard = memo(function TaskCard({
  task,
  variant = "month",
  onEdit,
  onDelete,
  onDuplicate,
  isDragOverlay = false,
}: TaskCardProps) {
  const [showActions, setShowActions] = useState(false);

  const {categories} = useCalendarPreferences();
  const category = categories.find(c=>c.slug===task.categorySlug) ?? categories[0];
  const priority = PRIORITY_CONFIG[task.priority];

  // ── DnD Setup ──────────────────────────────────────────────────────────────
  const dragData: DragData = {
    type: "task",
    task,
    origin: !task.scheduledDate && !task.dueDate ? "draft-panel" : "calendar",
  };

  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `task-${isDragOverlay ? "overlay" : variant}-${task.id}`,
      data: dragData,
      disabled: isDragOverlay,
    });

  const style = isDragOverlay
    ? {}
    : {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.4 : 1,
        transition: isDragging ? undefined : "opacity 150ms",
      };

  // ── Month Variant (compact pill) ───────────────────────────────────────────
  if (variant === "month") {
    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={[
          "group relative flex h-7 shrink-0 cursor-grab items-center gap-1 rounded-lg px-1.5 text-xs font-medium select-none",
          "border-l-2 transition-all duration-150",
          category.bgClass,
          category.textClass,
          priority.borderClass,
          isDragOverlay &&
            "rotate-1 scale-105 shadow-xl ring-2 ring-primary/30",
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={event => { if (!event.currentTarget.matches(":focus-within")) setShowActions(false); }}
        onFocus={() => setShowActions(true)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setShowActions(false); }}
        aria-label={`Task: ${task.title}`}
      >
        {/* Category dot */}
        <span
          style={{backgroundColor: category.color}} className={["h-1.5 w-1.5 shrink-0 rounded-full", category.dotClass].join(" ")}
        />
        {/* Title */}
        <span className="min-w-0 flex-1 truncate">{task.status === "completed" && "✓ "}{task.title}</span>
        {/* Reminder icon */}
        {task.reminderDate && (
          <Bell className="h-3 w-3 shrink-0 opacity-80" />
        )}

        {/* Hover actions */}
        {showActions && !isDragOverlay && (
          <div
            className="absolute bottom-full right-0 z-20 flex items-center gap-0.5 rounded-full border border-border bg-card p-0.5 shadow-lg"
          >
            <ActionButton
              icon={Pencil}
              label="Edit"
              onClick={() => onEdit?.(task)}
            />
            <ActionButton
              icon={Copy}
              label="Duplicate"
              onClick={() => onDuplicate?.(task.id)}
            />
            <ActionButton
              icon={Trash2}
              label="Delete"
              onClick={() => { if (!task.columnId || confirm("Delete this task from both Calendar and Kanban?")) onDelete?.(task.id); }}
              danger
            />
          </div>
        )}
      </div>
    );
  }

  // ── Week / Panel Variant (expanded card) ───────────────────────────────────
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={[
        "group relative min-w-0 cursor-grab rounded-2xl border border-l-[3px] bg-card p-3 text-foreground select-none",
        "transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md",
        priority.borderClass,
        variant === "week" ? "min-h-[52px]" : "min-h-[60px]",
        isDragOverlay &&
          "rotate-1 scale-105 shadow-xl ring-2 ring-primary/30",
      ]
        .filter(Boolean)
        .join(" ")}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={event => { if (!event.currentTarget.matches(":focus-within")) setShowActions(false); }}
      onFocus={() => setShowActions(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setShowActions(false); }}
      aria-label={`Task: ${task.title}`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-auto basis-20 wrap-anywhere text-sm font-semibold leading-snug line-clamp-2">
          {task.status === "completed" && "✓ "}{task.title}
        </p>
        <span
          className={[
            "shrink-0 rounded-full px-1.5 py-0.5 text-xs font-semibold",
            priority.bgClass,
            priority.textClass,
          ].join(" ")}
        >
          {priority.label}
        </span>
      </div>

      {/* Meta row */}
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {/* Category chip */}
        <span
          className={[
            "flex max-w-full wrap-anywhere items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
            "border",
            category.bgClass,
            category.textClass,
            category.borderClass,
          ].join(" ")}
        >
          <category.icon style={{color:category.color}} className="h-2.5 w-2.5" />
          {category.name}
        </span>

        {/* Reminder */}
        {task.reminderDate && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Bell className="h-3 w-3" />
            {task.reminderTime ?? "Reminder set"}
          </span>
        )}

        {/* Due date */}
        {task.dueDate && (
          <span className="ml-auto text-xs text-muted-foreground">
            Due {task.dueDate}
          </span>
        )}
      </div>

      {/* Description preview */}
      {task.description && (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-1">
          {task.description}
        </p>
      )}

      {/* Hover actions */}
      {showActions && !isDragOverlay && (
        <div
          className="absolute right-2 top-2 z-20 flex items-center gap-0.5 rounded-full border border-border bg-card p-0.5 shadow-lg"
        >
          <ActionButton
            icon={Pencil}
            label="Edit"
            onClick={() => onEdit?.(task)}
          />
          <ActionButton
            icon={Copy}
            label="Duplicate"
            onClick={() => onDuplicate?.(task.id)}
          />
          <ActionButton
            icon={Trash2}
            label="Delete"
            onClick={() => { if (!task.columnId || confirm("Delete this task from both Calendar and Kanban?")) onDelete?.(task.id); }}
            danger
          />
        </div>
      )}
    </div>
  );
});

// ─── ActionButton ─────────────────────────────────────────────────────────────

function ActionButton({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: {
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={[
        "grid size-6 place-items-center rounded-full transition hover:scale-110",
        danger
          ? "text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
          : "text-muted-foreground hover:bg-secondary",
      ].join(" ")}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
