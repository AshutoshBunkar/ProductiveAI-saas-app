"use client";

import { ActivityDots } from "@/app/components/Loading";
import { useCalendarPreferences } from "./CalendarPreferences";

import React, { useEffect, useCallback } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  X,
  AlignLeft,
  Calendar,
  Bell,
  Clock,
  Tag,
  Palette,
  AlertTriangle,
  } from "lucide-react";
import { taskSchema, defaultTaskValues } from "../validators/taskSchema";
import type { TaskFormValues } from "../validators/taskSchema";
import type { Task } from "../types/task";
import {
  PRIORITY_CONFIG,
  TASK_COLORS,
} from "../constants/categories";

// ─── Props ────────────────────────────────────────────────────────────────────

interface TaskDialogProps {
  open: boolean;
  error: string | null;
  /** When editing, the existing task. When creating, optional prefill date. */
  task?: Task | null;
  defaultDate?: string;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
}

// ─── TaskDialog ───────────────────────────────────────────────────────────────

export function TaskDialog({
  open,
  error,
  task,
  defaultDate,
  isSaving,
  onClose,
  onSubmit,
}: TaskDialogProps) {
  const {categories,priority,destination} = useCalendarPreferences();
  const isEditing = !!task;

  const {
    register,
    getValues,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: defaultTaskValues,
  });

  const watchedStatus = useWatch({control, name:"status"});

  // ── Populate form when opening ──────────────────────────────────────────────
  useEffect(() => {
    if (!open) return;

    if (task) {
      // Edit mode
      reset({
        title: task.title,
        description: task.description ?? "",
        categorySlug: task.categorySlug,
        priority: task.priority,
        color: task.color ?? "default",
        status: task.status,
        scheduledDate: task.scheduledDate ?? "",
        reminderDate: task.reminderDate ?? "",
        reminderTime: task.reminderTime ?? "",
        dueDate: task.dueDate ?? "",
      });
    } else {
      // Create mode — prefill date if provided
      reset({
        ...defaultTaskValues,
        priority,
        scheduledDate: defaultDate ?? "",
        status: defaultDate ? "scheduled" : "draft",
      });
    }
  }, [open, task, defaultDate, reset, priority]);

  // ── Keyboard: Escape to close ───────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const handleFormSubmit = useCallback(
    (values: TaskFormValues) => {
      onSubmit(values);
    },
    [onSubmit]
  );

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? "Edit task" : "Create task"}
        className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border border-border bg-card shadow-[var(--shadow-panel)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-secondary/30 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">
              {isEditing ? "Edit task" : "New task"}
            </h2>
            <p className="truncate text-sm text-muted-foreground" title={destination}>{destination}</p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex max-h-[calc(100dvh-112px)] flex-col overflow-y-auto"
          noValidate
        >
          <div className="space-y-4 p-5">
            {/* Title */}
            <div>
              <input
                id="task-title"
                {...register("title")}
                placeholder="Task title"
                autoFocus
                aria-label="Task title"
                aria-describedby={errors.title ? "title-error" : undefined}
                className={[
                  "w-full rounded-lg border px-3 py-2.5 text-xl font-medium tracking-tight text-foreground outline-none transition",
                  "placeholder:text-muted-foreground",
                  errors.title
                    ? "border-rose-300 bg-rose-50 dark:bg-rose-950 focus:border-rose-400 focus:ring-1 focus:ring-rose-300"
                    : "border-border bg-secondary/30 focus:border-primary/40 focus:ring-1 focus:ring-primary/20",
                ].join(" ")}
              />
              {errors.title && (
                <p id="title-error" className="mt-1 flex items-center gap-1 text-xs text-rose-500">
                  <AlertTriangle className="h-3 w-3" />
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="relative">
              <AlignLeft className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <textarea
                id="task-description"
                {...register("description")}
                placeholder="Add description..."
                rows={2}
                aria-label="Task description"
                className="w-full resize-none rounded-2xl border border-border bg-secondary/30 py-2.5 pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/40 focus:ring-1 focus:ring-primary/20"
              />
            </div>

            {/* Category grid */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Tag className="h-3.5 w-3.5" />
                Category
              </label>
              <Controller
                name="categorySlug"
                control={control}
                render={({ field }) => (
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => {
                      const isActive = field.value === cat.slug;
                      return (
                        <button
                          key={cat.slug}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => field.onChange(cat.slug)}
                          className={[
                            "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                            isActive
                              ? `${cat.bgClass} ${cat.textClass} ${cat.borderClass} shadow-sm`
                              : "border-border bg-secondary/40 text-muted-foreground hover:border-primary/20 hover:bg-secondary",
                          ].join(" ")}
                        >
                          <cat.icon style={{color:cat.color}} className="h-3.5 w-3.5" />
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
              {errors.categorySlug && (
                <p className="mt-1 text-xs text-rose-500">
                  {errors.categorySlug.message}
                </p>
              )}
            </div>

            {/* Priority */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Priority
              </label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <div className="flex gap-2">
                    {(["low", "medium", "high", "urgent"] as const).map((p) => {
                      const cfg = PRIORITY_CONFIG[p];
                      const isActive = field.value === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => field.onChange(p)}
                          className={[
                            "flex-1 rounded-lg border py-2 text-xs font-semibold capitalize transition",
                            isActive
                              ? `${cfg.bgClass} ${cfg.textClass} border-transparent shadow-sm`
                              : "border-border bg-secondary/40 text-muted-foreground hover:bg-secondary",
                          ].join(" ")}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
            </div>

            {/* Color swatch */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Palette className="h-3.5 w-3.5" />
                Color
              </label>
              <Controller
                name="color"
                control={control}
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2">
                    {TASK_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        aria-label={`Color: ${c.label}`}
                        aria-pressed={field.value === c.value}
                        onClick={() => field.onChange(c.value)}
                        className={[
                          "h-7 w-7 rounded-full border-2 transition hover:scale-110",
                          c.class,
                          field.value === c.value
                            ? "border-primary ring-2 ring-primary/30"
                            : "border-white shadow-sm",
                        ].join(" ")}
                      />
                    ))}
                  </div>
                )}
              />
            </div>

            {task && !task.columnId && (
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="size-5 accent-primary"
                  checked={watchedStatus === "completed"}
                  onChange={e => setValue("status", e.target.checked ? "completed" : getValues("scheduledDate") ? "scheduled" : "draft", {shouldDirty:true})}
                />
                Completed
              </label>
            )}
            {/* Workflow status stays with the board when scheduling. */}
            {watchedStatus === "in_progress" || watchedStatus === "completed" || watchedStatus === "cancelled" ? (
              task?.columnId || watchedStatus !== "completed" ? (
                <p className="text-sm">Status · {watchedStatus.replace("_", " ")}{task?.columnId && " (managed in Kanban)"}</p>
              ) : null
            ) : (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Status
              </label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <div className="flex overflow-hidden rounded-lg border border-border">
                    {(["draft", "scheduled"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={field.value === s}
                        onClick={() => { field.onChange(s); if (s === "draft") setValue("scheduledDate", ""); }}
                        className={[
                          "flex-1 py-2 text-xs font-semibold capitalize transition",
                          field.value === s
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-secondary",
                        ].join(" ")}
                      >
                        {s === "draft" ? "Unscheduled" : s}
                      </button>
                    ))}
                  </div>
                )}
              />
            </div>

            )}
            <p className="text-xs text-muted-foreground">The scheduled date sets the calendar day. Without it, the due date is shown.</p>
            {/* Date fields grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Scheduled date */}
              <FormDateField
                id="task-scheduled-date"
                label="Scheduled Date"
                icon={Calendar}
                {...register("scheduledDate", {
                  onChange: event => {
                    if (watchedStatus === "scheduled" || watchedStatus === "draft")
                      setValue("status", event.target.value ? "scheduled" : "draft");
                  },
                })}
                error={errors.scheduledDate?.message}
                required={watchedStatus === "scheduled"}
              />

              {/* Due date */}
              <FormDateField
                id="task-due-date"
                label="Due Date"
                icon={Calendar}
                {...register("dueDate")}
                error={errors.dueDate?.message}
              />

              {/* Reminder date */}
              <FormDateField
                id="task-reminder-date"
                label="Reminder Date"
                icon={Bell}
                {...register("reminderDate")}
                error={errors.reminderDate?.message}
              />

              {/* Reminder time */}
              <div>
                <label
                  htmlFor="task-reminder-time"
                  className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Reminder Time
                </label>
                <input
                  id="task-reminder-time"
                  type="time"
                  {...register("reminderTime")}
                  className="w-full rounded-2xl border border-border bg-secondary/30 px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary/40 focus:ring-1 focus:ring-primary/20"
                />
                {errors.reminderTime && (
                  <p className="mt-1 text-xs text-rose-500">
                    {errors.reminderTime.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-card px-5 py-3.5 backdrop-blur">
            {error && <p role="alert" className="w-full text-sm text-rose-700 dark:text-rose-300">{error}</p>}
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-2xl border border-border bg-secondary/40 px-4 text-sm font-semibold text-foreground transition hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <ActivityDots />
                  Saving…
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Create task"
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

// ─── FormDateField ────────────────────────────────────────────────────────────

interface FormDateFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: React.ElementType;
  error?: string;
}

const FormDateField = React.forwardRef<HTMLInputElement, FormDateFieldProps>(
  ({ id, label, icon: Icon, error, required, ...props }, ref) => (
    <div>
      <label
        htmlFor={id}
        className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
        {required && <span className="text-rose-500">*</span>}
      </label>
      <input
        ref={ref}
        id={id}
        type="date"
        {...props}
        className={[
          "w-full rounded-lg border px-3 py-2 text-sm text-foreground outline-none transition",
          error
            ? "border-rose-300 bg-rose-50 dark:bg-rose-950 focus:border-rose-400 focus:ring-1 focus:ring-rose-300"
            : "border-border bg-secondary/30 focus:border-primary/40 focus:ring-1 focus:ring-primary/20",
        ].join(" ")}
      />
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  )
);
FormDateField.displayName = "FormDateField";
