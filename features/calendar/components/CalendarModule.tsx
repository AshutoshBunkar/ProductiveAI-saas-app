"use client";

import { LoadingSkeleton } from "@/app/components/Loading";
import React, { useCallback, useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import { CalendarHeader } from "./CalendarHeader";
import { CalendarGrid } from "./CalendarGrid";
import { DraftTaskPanel } from "./DraftTaskPanel";
import { UpcomingTasks } from "./UpcomingTasks";
import { TaskDialog } from "./TaskDialog";
import { TaskCard } from "./TaskCard";

import { useCalendar } from "../hooks/useCalendar";
import { useDragDrop } from "../hooks/useDragDrop";
import { useTaskActions } from "../hooks/useTaskActions";
import { useCalendarStore } from "../store/calendarStore";

import type { Task } from "../types/task";
import type { TaskFormValues } from "../validators/taskSchema";

// ─── CalendarModule ───────────────────────────────────────────────────────────
// Root client component. Mounts DndContext and orchestrates all state.

export default function CalendarModule() {
  const loading = useCalendarStore(s => s.isLoading);
  const tasks = useCalendarStore((s) => s.tasks);
  const error = useCalendarStore((s) => s.error);

  const cal = useCalendar();
  const dnd = useDragDrop();
  const actions = useTaskActions();

  // ── Dialog state ────────────────────────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();

  // ── DnD Kit sensors ────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // ── Load tasks on mount ─────────────────────────────────────────────────────
  const { loadTasks } = actions;
  useEffect(() => {
    let active = true;
    loadTasks().then(() => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      const id = params.get("task");
      const store = useCalendarStore.getState();
      if (params.get("new") === "task") {
        setDialogOpen(true);
      } else if (id) {
        const task = store.tasks.find(row => row.id === id);
        if (!task) {
          if (!store.error) store.setError("Task unavailable in this workspace.");
          return;
        }
        const date = task.scheduledDate ?? task.dueDate;
        if (date) store.setCurrentDate(new Date(date + "T12:00:00"));
        setEditingTask(task);
        setDialogOpen(true);
      }
    });
    const refresh = () => {
      if (!document.hidden && !document.querySelector('[role="dialog"],[aria-pressed="true"][aria-roledescription="draggable"]')) void loadTasks(true);
    };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [loadTasks]);

  // ── Dialog handlers ─────────────────────────────────────────────────────────

  const openCreateDialog = useCallback((date?: string) => {
    setEditingTask(null);
    setDefaultDate(date);
    setDialogOpen(true);
  }, []);

  const openEditDialog = useCallback((task: Task) => {
    setEditingTask(task);
    setDefaultDate(undefined);
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("task") || params.has("new")) window.history.replaceState(null, "", "/calendar");
    setDialogOpen(false);
    setEditingTask(null);
    setDefaultDate(undefined);
  }, []);

  const handleDialogSubmit = useCallback(
    async (values: TaskFormValues) => {
      if (editingTask) {
        const ok = await actions.editTask(editingTask.id, values);
        if (ok) closeDialog();
      } else {
        const created = await actions.createTask(values);
        if (created) closeDialog();
      }
    },
    [editingTask, actions, closeDialog]
  );

  // ── Task actions (wired to TaskCards) ──────────────────────────────────────

  const handleDeleteTask = useCallback(
    async (id: string) => {
      await actions.deleteTask(id);
    },
    [actions]
  );

  const handleDuplicateTask = useCallback(
    async (id: string) => {
      await actions.duplicateTask(id);
    },
    [actions]
  );

  // ── Auto-clear error after 4 seconds ─────────────────────────────────────
  const clearError = useCalendarStore((s) => s.setError);
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => clearError(null), 4000);
    return () => clearTimeout(t);
  }, [error, clearError]);

  // ─────────────────────────────────────────────────────────────────────────────

  if (loading && !tasks.length && !error && !dialogOpen) return <LoadingSkeleton kind="calendar" />;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={dnd.handleDragStart}
      onDragOver={dnd.handleDragOver}
      onDragEnd={dnd.handleDragEnd}
      onDragCancel={dnd.handleDragCancel}
    >
      {/* Error toast — auto-dismissing */}
      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 dark:bg-rose-950 dark:text-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 shadow-sm"
        >
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => clearError(null)}
            className="ml-4 text-rose-400 hover:text-rose-600"
          >
            ✕
          </button>
        </div>
      )}


      {/* ── Calendar Header ── */}
      <CalendarHeader
        view={cal.view}
        headerLabel={cal.headerLabel}
        currentMonth={cal.currentMonth}
        currentYear={cal.currentYear}
        onPrev={cal.goToPrevious}
        onNext={cal.goToNext}
        onToday={cal.goToToday}
        onViewChange={cal.setView}
        onMonthSelect={cal.handleMonthSelect}
        onYearSelect={cal.handleYearSelect}
        onAddTask={() => openCreateDialog()}
      />

      {/* ── Main content grid ── */}
      <div className="calendar-layout mt-4 grid gap-4">
        {/* Left: Calendar */}
        <div className="@container min-w-0">
          <p id="calendar-scroll-help" className={`mb-2 px-2 text-sm text-foreground ${cal.view === "week" ? "@min-[980px]:hidden" : "@min-[700px]:hidden"}`}>
            Scroll sideways to see all seven days.
          </p>
          <div className="min-w-0 overflow-x-auto rounded-[24px]" role="region" aria-label="Calendar grid" aria-describedby="calendar-scroll-help" tabIndex={0}>
            <CalendarGrid
              view={cal.view}
              monthGrid={cal.monthGrid}
              weekDays={cal.weekDays}
              tasks={tasks}
              onDayClick={cal.handleDayClick}
              onAddTask={openCreateDialog}
              onEditTask={openEditDialog}
              onDeleteTask={handleDeleteTask}
              onDuplicateTask={handleDuplicateTask}
            />
          </div>
        </div>

        {/* Right: Draft panel */}
        <div className="min-w-0">
          <DraftTaskPanel
            tasks={tasks}
            onEditTask={openEditDialog}
            onDeleteTask={handleDeleteTask}
            onDuplicateTask={handleDuplicateTask}
            onAddDraftTask={() => openCreateDialog()}
          />
        </div>
      </div>

      {/* ── Upcoming Tasks ── */}
      <div className="mt-4">
        <UpcomingTasks
          tasks={tasks}
          onEditTask={openEditDialog}
          onDeleteTask={handleDeleteTask}
          onDuplicateTask={handleDuplicateTask}
        />
      </div>

      {/* ── Mobile FAB ── */}
      <button
        type="button"
        aria-label="Add new task"
        onClick={() => openCreateDialog()}
        className="fixed bottom-[max(24px,env(safe-area-inset-bottom))] right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition hover:bg-primary/90 hover:scale-105 lg:hidden"
      >
        <span className="text-2xl font-light leading-none">+</span>
      </button>

      {/* ── Drag Overlay ── */}
      <DragOverlay>
        {dnd.activeTask ? (
          <TaskCard
            task={dnd.activeTask}
            variant="panel"
            isDragOverlay
          />
        ) : null}
      </DragOverlay>

      {/* ── Task Dialog ── */}
      <TaskDialog
        open={dialogOpen}
        task={editingTask}
        defaultDate={defaultDate}
        isSaving={actions.isSaving}
        onClose={closeDialog}
        onSubmit={handleDialogSubmit}
      />
    </DndContext>
  );
}
