"use client";

import { onCalendar } from "@/features/tasks/taskRules";
import { useCallback, useState } from "react";
import { useCalendarStore } from "../store/calendarStore";
import { taskService } from "../services/taskService";
import type { Task, CreateTaskPayload, UpdateTaskPayload } from "../types/task";
import type { TaskFormValues } from "../validators/taskSchema";

// ─── useTaskActions ───────────────────────────────────────────────────────────
//
// Bridges the Zustand store with the API layer.
// All mutations are optimistic: store updated immediately, API syncs in background.
export function useTaskActions() {
  const addTask = useCalendarStore((s) => s.addTask);
  const updateTask = useCalendarStore((s) => s.updateTask);
  const removeTask = useCalendarStore((s) => s.removeTask);
  const scheduleTask = useCalendarStore((s) => s.scheduleTask);
  const unscheduleTask = useCalendarStore((s) => s.unscheduleTask);
  const setLoading = useCalendarStore((s) => s.setLoading);
  const setError = useCalendarStore((s) => s.setError);
  const setTasks = useCalendarStore((s) => s.setTasks);
  const tasks = useCalendarStore((s) => s.tasks);

  const [isSaving, setIsSaving] = useState(false);

  // ── Load all tasks ─────────────────────────────────────────────────────────

  const loadTasks = useCallback(async (quiet = false) => {
    const before = useCalendarStore.getState().tasks;
    if (!quiet) setLoading(true);
    try {
      const fetched = await taskService.getAll();
      if (quiet && (before !== useCalendarStore.getState().tasks || document.querySelector('[role="dialog"]'))) return;
      setTasks(fetched);
      setError(null);
    } catch {
      if (quiet) return;
      setTasks([]);
      setError("Unable to load tasks. Please sign in or retry.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [setLoading, setTasks, setError]);

  // ── Create task ────────────────────────────────────────────────────────────

  const createTask = useCallback(
    async (formValues: TaskFormValues): Promise<Task | null> => {
      setIsSaving(true);
      setError(null);

      try {
        const payload: CreateTaskPayload = {
          title: formValues.title,
          description: formValues.description || undefined,
          categorySlug: formValues.categorySlug,
          priority: formValues.priority,
          color: formValues.color || undefined,
          status: formValues.status,
          scheduledDate: formValues.scheduledDate || undefined,
          reminderDate: formValues.reminderDate || undefined,
          reminderTime: formValues.reminderTime || undefined,
          dueDate: formValues.dueDate || undefined,
        };

        const created = await taskService.create(payload);
        addTask(created);
        return created;
      } catch {
        setError("Task could not be saved. Please try again.");
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [addTask, setError]
  );

  // ── Edit task ──────────────────────────────────────────────────────────────

  const editTask = useCallback(
    async (id: string, formValues: TaskFormValues): Promise<boolean> => {
      if (!tasks.some(t => t.id === id)) return false;
      setIsSaving(true);
      setError(null);
      const patch: UpdateTaskPayload = {
        ...formValues,
        description: formValues.description || null,
        scheduledDate: formValues.scheduledDate || null,
        reminderDate: formValues.reminderDate || null,
        reminderTime: formValues.reminderTime || null,
        dueDate: formValues.dueDate || null,
      };

      try {
        const saved = await taskService.update(id, patch);
        if (!onCalendar(saved)) removeTask(id);
        else updateTask(id, { ...saved, description: saved.description, dueDate: saved.dueDate,
          scheduledDate: saved.scheduledDate, reminderDate: saved.reminderDate, reminderTime: saved.reminderTime });
        return true;
      } catch {
        setError("Failed to save changes. Please try again.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [tasks, updateTask, removeTask, setError]
  );

  // ── Delete task ────────────────────────────────────────────────────────────

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      const original = tasks.find((t) => t.id === id);
      if (!original) return false;

      // Optimistic remove
      removeTask(id);

      try {
        await taskService.remove(id);
        return true;
      } catch {
        // Revert on failure
        addTask(original);
        setError("Failed to delete task. Please try again.");
        return false;
      }
    },
    [tasks, removeTask, addTask, setError]
  );

  // ── Schedule task (draft → calendar) ──────────────────────────────────────

  const scheduleTaskAction = useCallback(
    async (id: string, date: string): Promise<boolean> => {
      const original = tasks.find((t) => t.id === id);
      if (!original) return false;

      scheduleTask(id, date);

      try {
        await taskService.schedule(id, date);
        return true;
      } catch {
        updateTask(id, { ...original, scheduledDate: original.scheduledDate });
        setError("Failed to schedule task. Please try again.");
        return false;
      }
    },
    [tasks, scheduleTask, updateTask, setError]
  );

  // ── Unschedule task (calendar → draft) ────────────────────────────────────

  const unscheduleTaskAction = useCallback(
    async (id: string): Promise<boolean> => {
      const original = tasks.find((t) => t.id === id);
      if (!original) return false;

      if (original.status === "completed") {
        setError("Reopen the completed task before moving it to drafts.");
        return false;
      }
      if (original.dueDate) {
        setError("Clear the due date before moving this task to drafts.");
        return false;
      }
      unscheduleTask(id);

      try {
        const saved = await taskService.unschedule(id);
        updateTask(id, { ...saved, scheduledDate: undefined });
        return true;
      } catch {
        updateTask(id, { ...original, scheduledDate: original.scheduledDate });
        setError("Failed to unschedule task. Please try again.");
        return false;
      }
    },
    [tasks, unscheduleTask, updateTask, setError]
  );

  // ── Duplicate task ─────────────────────────────────────────────────────────

  const duplicateTask = useCallback(
    async (id: string): Promise<Task | null> => {
      const original = tasks.find((t) => t.id === id);
      if (!original) return null;

      const payload: CreateTaskPayload = {
        title: `${original.title} (copy)`,
        description: original.description,
        categorySlug: original.categorySlug,
        priority: original.priority,
        color: original.color,
        status: "draft",
        scheduledDate: undefined,
        reminderDate: original.reminderDate,
        reminderTime: original.reminderTime,
        dueDate: original.dueDate,
      };

      try {
        const created = await taskService.create(payload);
        addTask(created);
        return created;
      } catch {
        setError("Task could not be saved. Please try again.");
        return null;
      }
    },
    [tasks, addTask, setError]
  );

  return {
    isSaving,
    loadTasks,
    createTask,
    editTask,
    deleteTask,
    scheduleTask: scheduleTaskAction,
    unscheduleTask: unscheduleTaskAction,
    duplicateTask,
  };
}
