import type { LucideIcon } from "lucide-react";

// ─── Enums / Union Types ────────────────────────────────────────────────────

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "draft" | "scheduled" | "in_progress" | "completed" | "cancelled";
export type CalendarView = "month" | "week";

// ─── Core Domain Types ──────────────────────────────────────────────────────

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  categorySlug: string;
  priority: TaskPriority;
  color?: string;
  status: TaskStatus;
  scheduledDate?: string; // ISO date "YYYY-MM-DD"
  reminderDate?: string;
  reminderTime?: string; // "HH:MM"
  dueDate?: string;
  columnId?: number | null;
  position?: number | null;
  calendarSync?: boolean;
  linkedNoteId?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCategory {
  slug: string;
  name: string;
  icon: LucideIcon;
  // Tailwind utility classes
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string; // for small indicators
}

export interface TaskFilter {
  search: string;
  categorySlug: string | null;
  priority: TaskPriority | null;
  sortBy: "createdAt" | "dueDate" | "priority" | "title";
  sortDir: "asc" | "desc";
}

// ─── Calendar Grid Types ────────────────────────────────────────────────────

export interface CalendarDay {
  date: Date;
  dateString: string; // "YYYY-MM-DD"
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isWeekend: boolean;
}

export interface WeekDay {
  date: Date;
  dateString: string;
  isToday: boolean;
  dayName: string; // "Mon"
  dayNumber: number; // 12
}

// ─── Drag & Drop Types ──────────────────────────────────────────────────────

export interface DragData {
  type: "task";
  task: Task;
  origin: "calendar" | "draft-panel";
}

export interface DropData {
  type: "day" | "draft";
  date?: string; // ISO date, only when type === 'day'
}

// ─── API Payload Types ──────────────────────────────────────────────────────

export type CreateTaskPayload = Omit<Task, "id" | "userId" | "createdAt" | "updatedAt">;
export type UpdateTaskPayload = { [K in keyof CreateTaskPayload]?: CreateTaskPayload[K] | null };

// ─── Upcoming Tasks ─────────────────────────────────────────────────────────

export interface UpcomingGroup {
  label: string;
  tasks: Task[];
  dateRange: { start: string; end: string };
}
