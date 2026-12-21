"use client";

import { InlineActivity } from "@/app/components/Loading";
import { useEffect, useState } from "react";
import { X, Calendar, FileText, ChevronDown } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createTaskSchema } from "../validators";
import { useBoardStore } from "../store/useBoardStore";
import { PRIORITY_CONFIG } from "../constants";
import type { BoardTask, Priority } from "../types";

// Use the schema's output type (with defaults resolved) for the form
type TaskFormValues = z.output<typeof createTaskSchema>;

interface CreateProps {
  mode: "create";
  columnId: number;
  isOpen: boolean;
  onClose: () => void;
  task?: never;
}

interface EditProps {
  mode: "edit";
  task: BoardTask;
  isOpen: boolean;
  onClose: () => void;
  columnId?: never;
}

type Props = CreateProps | EditProps;

const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export default function TaskDialog(props: Props) {
  const { mode, isOpen, onClose } = props;
  const labels = useBoardStore((s) => s.labels);
  const createTask = useBoardStore((s) => s.createTask);
  const updateTask = useBoardStore((s) => s.updateTask);

  const [saveError, setSaveError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedLabelIds, setSelectedLabelIds] = useState<number[]>([]);
  const [showLabelPicker, setShowLabelPicker] = useState(false);

  const task = mode === "edit" ? props.task : undefined;
  const columnId = mode === "create" ? props.columnId : task!.columnId;

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(createTaskSchema) as any,
    defaultValues: {
      columnId,
      title: task?.title ?? "",
      description: task?.description ?? "",
      priority: task?.priority ?? "medium",
      dueDate: task?.dueDate ?? "",
      calendarSync: task?.calendarSync ?? false,
      labelIds: task?.labels.map((l) => l.id) ?? [],
    },
  });

  useEffect(() => {
    if (task) {
      setSelectedLabelIds(task.labels.map((l) => l.id));
    }
  }, [task]);

  const watchedPriority = watch("priority");
  const hasCalendarDay = !!(watch("dueDate") || task?.scheduledDate);

  const toggleLabel = (id: number) => {
    setSelectedLabelIds((prev) =>
      prev.includes(id) ? prev.filter((lid) => lid !== id) : [...prev, id]
    );
  };

  const onSubmit = async (data: TaskFormValues) => {
    setIsSubmitting(true);
    setSaveError("");
    try {
      // Send only fields owned by this dialog. Schema defaults must not reset
      // scheduling, workflow state or the category on an existing task.
      const payload = {
        title: data.title, description: data.description || null,
        priority: data.priority, dueDate: data.dueDate || null, calendarSync: data.calendarSync,
        labelIds: selectedLabelIds,
      };
      if (mode === "create") {
        await createTask({ ...payload, columnId });
      } else {
        const { labelIds, ...fields } = payload;
        const previous = task!.labels.map(label => label.id);
        const changed = previous.length !== labelIds.length || previous.some(id => !labelIds.includes(id));
        await updateTask(task!.id, task!.columnId!, changed ? payload : fields);
      }
      reset();
      setSelectedLabelIds([]);
      onClose();
    } catch {
      setSaveError("Could not save this task. Check your access and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedLabelIds([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-dialog-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={handleClose}
        aria-label="Close dialog"
      />

      {/* Panel */}
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg animate-dialog-in flex-col rounded-[28px] border border-border bg-card shadow-[0_32px_80px_rgba(15,23,42,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 id="task-dialog-title" className="text-xl font-medium tracking-tight text-foreground">
            {mode === "create" ? "Add task" : "Edit task"}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="space-y-4 px-5 py-5">
            {/* Title */}
            <div>
              <label htmlFor="task-title" className="mb-1.5 block text-sm font-medium text-foreground">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="task-title"
                {...register("title")}
                autoFocus
                placeholder="What needs to be done?"
                className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm text-foreground outline-none ring-inset transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="task-desc" className="mb-1.5 block text-sm font-medium text-foreground">
                Description
              </label>
              <textarea
                id="task-desc"
                {...register("description")}
                rows={3}
                placeholder="Add more context…"
                className="w-full resize-none rounded-2xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none ring-inset transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Priority + Due Date row */}
            <div className="grid grid-cols-2 gap-3">
              {/* Priority */}
              <div>
                <p className="mb-1.5 text-sm font-medium text-foreground">Priority</p>
                <div className="flex gap-1.5">
                  {PRIORITIES.map((p) => {
                    const cfg = PRIORITY_CONFIG[p];
                    const isActive = watchedPriority === p;
                    return (
                      <Controller
                        key={p}
                        name="priority"
                        control={control}
                        render={({ field }) => (
                          <button
                            type="button"
                            onClick={() => field.onChange(p)}
                            aria-pressed={isActive}
                            className={[
                              "flex-1 rounded-lg border py-1.5 text-xs font-semibold transition-all",
                              isActive
                                ? `${cfg.bg} ${cfg.color} ${cfg.border} shadow-sm`
                                : "border-border bg-background text-muted-foreground hover:bg-secondary",
                            ].join(" ")}
                          >
                            {cfg.label}
                          </button>
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label htmlFor="task-due" className="mb-1.5 block text-sm font-medium text-foreground">
                  Due date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="task-due"
                    type="date"
                    {...register("dueDate")}
                    className="h-11 w-full rounded-2xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none ring-inset transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>

            {/* Labels */}
            <div>
              <p className="mb-1.5 text-sm font-medium text-foreground">Labels</p>
              {labels.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No labels yet. Create some from the Labels manager.
                </p>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowLabelPicker((v) => !v)}
                    className="flex h-10 w-full items-center justify-between rounded-2xl border border-border bg-background px-3 text-sm text-foreground transition focus-within:border-primary hover:bg-secondary"
                  >
                    <div className="flex min-w-0 flex-wrap gap-1.5">
                      {selectedLabelIds.length === 0 ? (
                        <span className="text-muted-foreground">Select labels…</span>
                      ) : (
                        labels
                          .filter((l) => selectedLabelIds.includes(l.id))
                          .map((l) => (
                            <span
                              key={l.id}
                              className="rounded-full px-2 py-0.5 text-xs font-semibold"
                              style={{
                                backgroundColor: `${l.color}20`,
                                color: "hsl(var(--foreground))",
                              }}
                            >
                              {l.name}
                            </span>
                          ))
                      )}
                    </div>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                  {showLabelPicker && (
                    <>
                      <button
                        type="button"
                        className="fixed inset-0 z-10"
                        onClick={() => setShowLabelPicker(false)}
                        aria-label="Close label picker"
                      />
                      <div className="absolute left-0 top-full z-20 mt-1.5 w-full rounded-xl border border-border bg-card py-1 shadow-lg">
                        {labels.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => toggleLabel(l.id)}
                            className={[
                              "flex w-full items-center gap-3 px-3 py-2 text-sm transition hover:bg-secondary",
                              selectedLabelIds.includes(l.id) ? "bg-secondary/50" : "",
                            ].join(" ")}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: l.color }}
                            />
                            <span className="flex-1 text-left font-medium text-foreground">
                              {l.name}
                            </span>
                            {selectedLabelIds.includes(l.id) && (
                              <span className="text-xs font-semibold text-emerald-600">✓</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Integrations */}
            <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-4">
              <p className="text-sm font-semibold text-foreground">Integrations</p>

              {/* Calendar sync */}
              <Controller
                name="calendarSync"
                control={control}
                render={({ field }) => (
                  <label className="flex cursor-pointer items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-11 place-items-center rounded-full bg-amber-100 text-amber-600">
                        <Calendar className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">Sync with Calendar</p>
                        <p className="text-xs text-muted-foreground">{hasCalendarDay ? "Dated tasks appear automatically. Keep in drafts if dates are cleared." : "Show this undated task in Calendar drafts."}</p>
                      </div>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        role="switch"
                        aria-label="Keep undated tasks in Calendar"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={[
                          "relative inline-flex h-6 w-11 rounded-full border-2 border-transparent transition-colors duration-200",
                          field.value ? "bg-amber-500" : "bg-border",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200",
                            field.value ? "translate-x-5" : "translate-x-0",
                          ].join(" ")}
                        />
                      </button>
                    </div>
                  </label>
                )}
              />

              {/* Notes link */}
              <label className="flex cursor-pointer items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-11 place-items-center rounded-full bg-rose-100 text-rose-500">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">Link to Notes</p>
                    <p className="text-xs text-muted-foreground">Connect an existing note</p>
                  </div>
                </div>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Coming soon
                </span>
              </label>
            </div>
          </div>

          {saveError && <p role="alert" className="px-5 text-sm text-red-600 dark:text-red-300">{saveError}</p>}
          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-border px-5 py-4">
            <button
              type="button"
              onClick={handleClose}
              className="h-11 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting
                ? mode === "create"
                  ? <InlineActivity label="Adding" />
                  : <InlineActivity label="Saving" />
                : mode === "create"
                ? "Add task"
                : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
