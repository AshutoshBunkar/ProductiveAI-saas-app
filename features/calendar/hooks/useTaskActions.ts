"use client";

import { useCallback, useState } from "react";
import { useCalendarStore } from "../store/calendarStore";
import { taskService } from "../services/taskService";
import type { Task, CreateTaskPayload, UpdateTaskPayload } from "../types/task";
import type { TaskFormValues } from "../validators/taskSchema";

// ─── useTaskActions ───────────────────────────────────────────────────────────
//
// Bridges the Zustand store with the API layer.
// All mutations are optimistic: store updated immediately, API syncs in background.
// On API failure: mutations are kept locally (localStorage persistence covers it).
// loadTasks: silently merges server tasks into store without clearing local ones.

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
  // Silently merges server tasks. API failure is non-fatal (tasks in localStorage).

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const fetched = await taskService.getAll();
      // Merge: server tasks take precedence over local temp tasks
      // Keep local temp tasks (id starts with "temp-") that haven't synced yet
      const tempTasks = tasks.filter((t) => t.id.startsWith("temp-"));
      setTasks([...fetched, ...tempTasks]);
    } catch {
      // API unavailable — silently continue with localStorage tasks
      // Don't show an error banner; tasks already visible from localStorage
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTasks, tasks]);

  // ── Create task ────────────────────────────────────────────────────────────

  const createTask = useCallback(
    async (formValues: TaskFormValues): Promise<Task | null> => {
      setIsSaving(true);
      setError(null);

      const tempId = `temp-${Date.now()}`;
      const optimistic: Task = {
        id: tempId,
        userId: "local",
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Add to store immediately (optimistic)
      addTask(optimistic);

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
        // Replace temp with real server task (persisted in DB)
        removeTask(tempId);
        addTask(created);
        return created;
      } catch {
        // API failed — keep optimistic task in store (localStorage persists it)
        // Return the optimistic task so the dialog can close
        return optimistic;
      } finally {
        setIsSaving(false);
      }
    },
    [addTask, removeTask, setError]
  );

  // ── Edit task ──────────────────────────────────────────────────────────────

  const editTask = useCallback(
    async (id: string, formValues: TaskFormValues): Promise<boolean> => {
      setIsSaving(true);
      setError(null);

      const original = tasks.find((t) => t.id === id);
      if (!original) return false;

      const patch: UpdateTaskPayload = {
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

      // Optimistic update
      updateTask(id, patch);

      try {
        // Don't try to PUT temp tasks (they haven't been persisted yet)
        if (!id.startsWith("temp-")) {
          await taskService.update(id, patch);
        }
        return true;
      } catch {
        // Revert on API failure
        updateTask(id, original);
        setError("Failed to save changes. Please try again.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [tasks, updateTask, setError]
  );

  // ── Delete task ────────────────────────────────────────────────────────────

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      const original = tasks.find((t) => t.id === id);
      if (!original) return false;

      // Optimistic remove
      removeTask(id);

      try {
        if (!id.startsWith("temp-")) {
          await taskService.remove(id);
        }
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
        if (!id.startsWith("temp-")) {
          await taskService.schedule(id, date);
        }
        return true;
      } catch {
        updateTask(id, original);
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

      unscheduleTask(id);

      try {
        if (!id.startsWith("temp-")) {
          await taskService.unschedule(id);
        }
        return true;
      } catch {
        updateTask(id, original);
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

      // Optimistic copy
      const tempId = `temp-${Date.now()}`;
      const optimistic: Task = {
        ...original,
        id: tempId,
        title: payload.title!,
        status: "draft",
        scheduledDate: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      addTask(optimistic);

      try {
        const created = await taskService.create(payload);
        removeTask(tempId);
        addTask(created);
        return created;
      } catch {
        // Keep optimistic duplicate in store
        return optimistic;
      }
    },
    [tasks, addTask, removeTask]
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
