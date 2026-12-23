import { isToday, isThisWeek, isPast, parseISO, format } from "date-fns";
import type { BoardTask, Column, FilterState } from "../types";

// ─── Position Helpers ─────────────────────────────────────────────────────────

/** Re-assigns contiguous integer positions to an ordered array of items. */
export function reorderItems<T extends { id: number }>(
  items: T[],
  activeId: number,
  overId: number
): T[] {
  const oldIndex = items.findIndex((i) => i.id === activeId);
  const newIndex = items.findIndex((i) => i.id === overId);
  if (oldIndex === -1 || newIndex === -1) return items;

  const result = [...items];
  const [moved] = result.splice(oldIndex, 1);
  result.splice(newIndex, 0, moved);
  return result;
}

/** Returns position deltas for a batch update after drag-reorder. */
export function buildPositionMap(
  items: { id: number }[]
): { id: number; position: number }[] {
  return items.map((item, idx) => ({ id: item.id, position: idx }));
}

// ─── Due Date Helpers ─────────────────────────────────────────────────────────

export type DueDateStatus = "overdue" | "today" | "upcoming" | "none";

export function getDueDateStatus(dueDate: string | null): DueDateStatus {
  if (!dueDate) return "none";
  const date = parseISO(dueDate);
  if (isPast(date) && !isToday(date)) return "overdue";
  if (isToday(date)) return "today";
  return "upcoming";
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "";
  return format(parseISO(dueDate), "MMM d");
}

export function getDueDateColorClass(status: DueDateStatus): string {
  switch (status) {
    case "overdue":
      return "text-red-600 bg-red-50";
    case "today":
      return "text-amber-600 bg-amber-50";
    default:
      return "text-slate-500 bg-slate-50";
  }
}

// ─── Filter Logic ─────────────────────────────────────────────────────────────

export function filterTasks(
  tasks: BoardTask[],
  filters: FilterState
): BoardTask[] {
  let result = tasks;

  if (filters.priority) {
    result = result.filter((t) => t.priority === filters.priority);
  }

  if (filters.labelIds.length > 0) {
    result = result.filter((t) =>
      filters.labelIds.every((lid) => t.labels.some((l) => l.id === lid))
    );
  }

  if (filters.dueDateFilter) {
    result = result.filter((t) => {
      if (!t.dueDate) return false;
      const date = parseISO(t.dueDate);
      switch (filters.dueDateFilter) {
        case "today":
          return isToday(date);
        case "week":
          return isThisWeek(date, { weekStartsOn: 1 });
        case "overdue":
          return t.status !== "completed" && t.status !== "cancelled" && isPast(date) && !isToday(date);
        default:
          return true;
      }
    });
  }

  if (filters.searchQuery.trim()) {
    const q = filters.searchQuery.trim().toLowerCase();
    result = result.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false)
    );
  }

  return result;
}

// ─── Statistics ───────────────────────────────────────────────────────────────

export interface BoardStats {
  total: number;
  completed: number;
  inProgress: number;
  overdue: number;
  completionPct: number;
}

export function computeBoardStats(
  columns: Column[],
  tasksByColumn: Record<number, BoardTask[]>
): BoardStats {
  const allTasks = columns.flatMap((c) => tasksByColumn[c.id] ?? []).filter(task => task.status !== "cancelled");

  const completed = allTasks.filter(task => task.status === "completed").length;
  const inProgress = allTasks.filter(task => task.status === "in_progress").length;
  const overdue = allTasks.filter(task =>
    task.status !== "completed" && task.status !== "cancelled" &&
    getDueDateStatus(task.dueDate ?? null) === "overdue"
  ).length;
  const total = allTasks.length;
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, inProgress, overdue, completionPct };
}

// ─── ID generation (client-side optimistic) ───────────────────────────────────

/** Temporary negative IDs for optimistic items (replaced on server response). */
let _tmpId = -1;
export function tempId(): number {
  return _tmpId--;
}
