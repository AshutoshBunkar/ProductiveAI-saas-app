"use client";

// ─── TaskDetailPanel ──────────────────────────────────────────────────────────
// Full task detail overlay with two-column layout (≥lg: side-by-side, <lg: stacked).
// Left: task information. Right: Liveblocks comment thread.

import { useEffect, useRef } from "react";
import {
  X, Calendar, Flag, Tag, FileText, GripHorizontal,
  Clock, ArrowRight
} from "lucide-react";
import type { BoardTask } from "../../tasks/types";
import { PRIORITY_CONFIG } from "../../tasks/constants";
import { formatDueDate } from "../../tasks/utils";
import { useBoardStore } from "../../tasks/store/useBoardStore";
import TaskThread from "./TaskThread";
import { usePresence } from "../hooks/usePresence";

interface TaskDetailPanelProps {
  task: BoardTask;
  isOpen: boolean;
  onClose: () => void;
}

const PRIORITY_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  low:    { label: "Low",    color: "text-slate-600", bg: "bg-slate-100" },
  medium: { label: "Medium", color: "text-sky-700",   bg: "bg-sky-50"   },
  high:   { label: "High",   color: "text-red-700",   bg: "bg-red-50"   },
};

export default function TaskDetailPanel({ task, isOpen, onClose }: TaskDetailPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { setEditingTask, clearActivity } = usePresence();
  const labels = useBoardStore((s) => s.labels);

  // Announce activity to collaborators
  useEffect(() => {
    if (isOpen) setEditingTask(task.id);
    return () => clearActivity();
  }, [isOpen, task.id, setEditingTask, clearActivity]);

  // Escape key close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Scroll lock
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  if (!isOpen) return null;

  const priorityCfg = PRIORITY_CONFIG[task.priority];
  const pLabel = PRIORITY_LABELS[task.priority];
  const dueDate = formatDueDate(task.dueDate ?? null);
  const taskLabels = labels.filter((l) => task.labels.some((tl) => tl.id === l.id));

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden
      />

      {/* Modal */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Task: ${task.title}`}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      >
        <div className="relative flex w-full max-w-4xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl animate-in zoom-in-95 duration-200 lg:flex-row">

          {/* ── LEFT: Task Details ──────────────────────────────────────── */}
          <div className="flex flex-1 flex-col overflow-y-auto border-b border-border lg:border-b-0 lg:border-r">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <div
                  className="h-1 w-5 rounded-full"
                  style={{
                    backgroundColor:
                      task.priority === "high" ? "#ef4444" :
                      task.priority === "medium" ? "#3b82f6" : "#94a3b8",
                  }}
                  aria-hidden
                />
                <h2 className="text-base font-semibold text-slate-900 leading-tight">
                  {task.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-secondary hover:text-slate-700"
                aria-label="Close task detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex flex-col gap-5 p-5">
              {/* Description */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</span>
                </div>
                {task.description ? (
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{task.description}</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No description provided.</p>
                )}
              </div>

              {/* Meta grid */}
              <div className="grid grid-cols-2 gap-3">
                {/* Priority */}
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Priority</span>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${pLabel.bg} ${pLabel.color}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${priorityCfg.dot}`} aria-hidden />
                    {pLabel.label}
                  </span>
                </div>

                {/* Due Date */}
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Due Date</span>
                  </div>
                  {task.dueDate ? (
                    <span className="text-sm font-medium text-slate-700">{dueDate}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">No due date</span>
                  )}
                </div>

                {/* Created */}
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Created</span>
                  </div>
                  <span className="text-sm text-slate-700">
                    {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Integrations */}
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Linked</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {task.calendarSync && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-100">
                        📅 Calendar
                      </span>
                    )}
                    {task.linkedNoteId && (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-100">
                        📝 Note
                      </span>
                    )}
                    {!task.calendarSync && !task.linkedNoteId && (
                      <span className="text-sm text-muted-foreground">None</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Labels */}
              {task.labels.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Labels</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {task.labels.map((label) => (
                      <span
                        key={label.id}
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ backgroundColor: `${label.color}20`, color: label.color }}
                      >
                        {label.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Comments ─────────────────────────────────────────── */}
          <div className="flex w-full flex-col overflow-y-auto lg:w-[360px] lg:shrink-0">
            <div className="border-b border-border px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">Discussion</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Live-synced with collaborators</p>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <TaskThread taskId={task.id} taskTitle={task.title} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
