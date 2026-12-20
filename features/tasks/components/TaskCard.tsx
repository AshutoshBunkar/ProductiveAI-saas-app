"use client";

import { Glass } from "@/app/components/Glass";

import { useUpdateMyPresence } from "../../collaboration/liveblocks/config";
import { memo, useEffect, useState } from "react";
import {
  Calendar,
  Copy,
  FileText,
  GripVertical,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import type { BoardTask } from "../types";
import { useBoardStore } from "../store/useBoardStore";
import { PRIORITY_CONFIG } from "../constants";
import {
  formatDueDate,
  getDueDateColorClass,
  getDueDateStatus,
} from "../utils";
import TaskDialog from "../dialogs/TaskDialog";
import { useThreads } from "../../collaboration/liveblocks/config";
import TaskDetailPanel from "../../collaboration/components/TaskDetailPanel";

interface Props {
  task: BoardTask;
  dragHandleProps?: Record<string, unknown>;
  isDragging?: boolean;
}

/** Lightweight hook: returns the comment count for a given task's thread */
function useCommentCount(taskId: number) {
  const { threads, error } = useThreads({ query: { metadata: { taskId: String(taskId) } } });
  if (error || !threads) return null;
  return threads.reduce((sum, thread) => sum + thread.comments.filter(c => !c.deletedAt).length, 0);
}

const TaskCard = memo(function TaskCard({ task, dragHandleProps, isDragging }: Props) {
  const deleteTask = useBoardStore((s) => s.deleteTask);
  const duplicateTask = useBoardStore((s) => s.duplicateTask);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const updatePresence = useUpdateMyPresence();
  useEffect(() => {
    if (!showEdit) return;
    updatePresence({activity:{type:"editing_task", taskId: task.id}});
    return () => updatePresence({activity:{type:"viewing"}});
  }, [showEdit, task.id, updatePresence]);

  const priorityCfg = PRIORITY_CONFIG[task.priority];
  const dueDateStatus = task.status === "completed" || task.status === "cancelled" ? "none" : getDueDateStatus(task.dueDate ?? null);
  const dueDateColor = getDueDateColorClass(dueDateStatus);
  const formattedDate = formatDueDate(task.dueDate ?? null);
  const commentCount = useCommentCount(task.id);

  const handleDelete = async () => {
    setMenuOpen(false);
    await deleteTask(task.id, task.columnId!);
  };

  const handleDuplicate = async () => {
    setMenuOpen(false);
    try {
      await duplicateTask(task);
    } catch {
      useBoardStore.setState({ error: "Could not duplicate the task. Check your labels and permissions." });
    }
  };

  return (
    <>
      <article
        className={[
          "group relative rounded-[20px] border border-border bg-card px-3.5 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-all duration-200 hover:shadow-[0_4px_16px_rgba(15,23,42,0.1)]",
          isDragging ? "opacity-50 ring-2 ring-primary/40" : "",
        ].join(" ")}
        aria-label={`Task: ${task.title}`}
      >
        {/* Priority left border */}
        <div
          className="absolute inset-y-5 left-0 w-[3px] rounded-full"
          style={{
            backgroundColor:
              task.priority === "high" || task.priority === "urgent"
                ? "#ef4444"
                : task.priority === "medium"
                ? "#3b82f6"
                : "#94a3b8",
          }}
          aria-hidden="true"
        />

        {/* Top row: drag handle + 3-dot menu */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            {...(dragHandleProps as Record<string, unknown>)}
            className="planner-reveal grid size-8 place-items-center cursor-grab touch-none text-muted-foreground transition-opacity active:cursor-grabbing"
            aria-label="Drag task"
            tabIndex={-1}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Task options"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
            {menuOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-10"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-full z-20 mt-1 glass-host glass-menu w-40 p-2">
                  <Glass />
                  <button
                    type="button"
                    onClick={() => { setShowDetail(true); setMenuOpen(false); }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    Comments
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowEdit(true); setMenuOpen(false); }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary"
                  >
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicate}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary"
                  >
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    Duplicate
                  </button>
                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-300 transition hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Title — opens detail panel */}
        <button
          type="button"
          onClick={() => setShowDetail(true)}
          className="mt-1.5 block w-full wrap-anywhere text-left text-sm font-semibold leading-snug text-foreground transition hover:text-primary"
        >
          {task.title}
        </button>

        {/* Description excerpt */}
        {task.description && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {task.description}
          </p>
        )}

        {/* Labels */}
        {task.labels.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {task.labels.map((label) => (
              <span
                key={label.id}
                className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: `${label.color}20`,
                  color: "hsl(var(--foreground))",
                }}
              >
                {label.name}
              </span>
            ))}
          </div>
        )}

        {/* Footer: priority + due date + comment badge + integrations */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* Priority badge */}
          <span
            className={[
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
              priorityCfg.bg,
              priorityCfg.color,
            ].join(" ")}
          >
            <span className={["h-1.5 w-1.5 rounded-full", priorityCfg.dot].join(" ")} aria-hidden="true" />
            {priorityCfg.label}
          </span>

          {task.scheduledDate && (
            <span className="text-xs text-muted-foreground">Scheduled {formatDueDate(task.scheduledDate)}</span>
          )}
          {/* Due date */}
          {task.dueDate && (
            <span
              className={[
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                dueDateColor,
              ].join(" ")}
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Due {formattedDate}
            </span>
          )}

          {/* ── Comment badge ─────────────────────────── */}
          <button
            type="button"
            onClick={() => setShowDetail(true)}
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
            aria-label={`${commentCount ?? "View"} comments`}
          >
            <MessageCircle className="h-3 w-3" />
            {commentCount ?? "…"}
          </button>

          {/* Integration icons */}
          <div className="flex items-center gap-1.5">
            {(task.calendarSync || task.dueDate || task.scheduledDate) && (
              <span
                title="Synced to calendar"
                className="grid h-5 w-5 place-items-center rounded-md bg-amber-50 text-amber-600"
              >
                <Calendar className="h-3 w-3" />
              </span>
            )}
            {task.linkedNoteId && (
              <span
                title="Linked to a note"
                className="grid h-5 w-5 place-items-center rounded-md bg-rose-50 text-rose-500"
              >
                <FileText className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>
      </article>

      {/* Edit dialog */}
      {showEdit && (
        <TaskDialog
          mode="edit"
          task={task}
          isOpen={showEdit}
          onClose={() => setShowEdit(false)}
        />
      )}

      {/* Detail + comments panel */}
      {showDetail && (
        <TaskDetailPanel
          task={task}
          isOpen={showDetail}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
});

export default TaskCard;
