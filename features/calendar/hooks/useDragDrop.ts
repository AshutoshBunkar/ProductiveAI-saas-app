"use client";

import { useState, useCallback } from "react";
import type {
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import type { DragData, DropData } from "../types/task";
import { useTaskActions } from "./useTaskActions";
import { useCalendarStore } from "../store/calendarStore";
import type { Task } from "../types/task";

// ─── useDragDrop ──────────────────────────────────────────────────────────────
//
// Manages the DnD Kit lifecycle:
//   onDragStart  → captures active task for DragOverlay
//   onDragOver   → tracks which droppable the task is hovering
//   onDragEnd    → commits the drop action (schedule / unschedule / move)

export function useDragDrop() {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const { scheduleTask, unscheduleTask } = useTaskActions();
  const tasks = useCalendarStore((s) => s.tasks);

  // ── Drag start: capture the task being dragged ─────────────────────────────

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const data = event.active.data.current as DragData | undefined;
      if (data?.type === "task") {
        setActiveTask(data.task);
      }
    },
    []
  );

  // ── Drag over: track hover target ─────────────────────────────────────────

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      setOverId(event.over ? String(event.over.id) : null);
    },
    []
  );

  // ── Drag end: commit the drop ──────────────────────────────────────────────

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActiveTask(null);
      setOverId(null);

      if (!over) return;

      const dragData = active.data.current as DragData | undefined;
      const dropData = over.data.current as DropData | undefined;

      if (!dragData || dragData.type !== "task") return;

      const taskId = dragData.task.id;
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;

      // ── Drop onto a calendar day ──
      if (dropData?.type === "day" && dropData.date) {
        const targetDate = dropData.date;

        // Same date — no-op
        if (task.scheduledDate === targetDate && task.status === "scheduled") {
          return;
        }

        scheduleTask(taskId, targetDate);
        return;
      }

      // ── Drop onto the draft panel ──
      if (dropData?.type === "draft") {
        if (task.status === "draft") return; // already draft

        unscheduleTask(taskId);
        return;
      }
    },
    [tasks, scheduleTask, unscheduleTask]
  );

  // ── Drag cancel ───────────────────────────────────────────────────────────

  const handleDragCancel = useCallback(() => {
    setActiveTask(null);
    setOverId(null);
  }, []);

  return {
    activeTask,
    overId,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
  };
}
