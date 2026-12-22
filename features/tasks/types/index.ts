// ─── Task Domain Types (Unified Canonical Model) ──────────────────────────────

export type Priority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "draft" | "scheduled" | "in_progress" | "completed" | "cancelled";

export interface Label {
  id: number;
  name: string;
  color: string;
}

export interface Board {
  totalTasks?: number;
  role?: "owner" | "editor" | "viewer";
  id: number;
  userId: number;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: number;
  boardId: number;
  name: string;
  position: number;
  createdAt: string;
}

export interface Task {
  id: number;
  userId: number;
  workspaceId?: number | null;
  title: string;
  description?: string | null;
  priority: Priority;
  status: TaskStatus;
  color?: string | null;
  dueDate?: string | null;
  categorySlug?: string;
  scheduledDate?: string | null;
  reminderDate?: string | null;
  reminderTime?: string | null;
  columnId?: number | null;
  position?: number | null;
  calendarSync: boolean;
  linkedNoteId?: number | null;
  createdAt: string;
  updatedAt: string;
  labels: Label[];
}

// Alias for Kanban components
export type BoardTask = Task;

// ─── API Response Types ───────────────────────────────────────────────────────

export interface BoardWithStats extends Board {
  totalTasks: number;
  completedTasks: number; // tasks in last column (Done)
  columnCount: number;
}

export interface ColumnWithTasks extends Column {
  tasks: Task[];
}

export interface BoardDetail {
  board: Board;
  columns: ColumnWithTasks[];
}

// ─── API Payloads ─────────────────────────────────────────────────────────────

export interface CreateBoardPayload {
  name: string;
  color: string;
}

export interface UpdateBoardPayload {
  name?: string;
  color?: string;
}

export interface CreateColumnPayload {
  boardId: number;
  name: string;
}

export interface UpdateColumnPayload {
  name?: string;
  position?: number;
}

export interface ReorderColumnsPayload {
  columns: { id: number; position: number }[];
}

export interface CreateTaskPayload {
  columnId?: number | null;
  title: string;
  description?: string | null;
  priority?: Priority;
  status?: TaskStatus;
  color?: string | null;
  dueDate?: string | null;
  categorySlug?: string;
  scheduledDate?: string | null;
  reminderDate?: string | null;
  reminderTime?: string | null;
  calendarSync?: boolean;
  linkedNoteId?: number | null;
  labelIds?: number[];
}

export interface UpdateTaskPayload {
  columnId?: number | null;
  title?: string;
  description?: string | null;
  priority?: Priority;
  status?: TaskStatus;
  color?: string | null;
  dueDate?: string | null;
  categorySlug?: string;
  scheduledDate?: string | null;
  reminderDate?: string | null;
  reminderTime?: string | null;
  calendarSync?: boolean;
  linkedNoteId?: number | null;
  labelIds?: number[];
}

export interface MoveTaskPayload {
  taskId: number;
  targetColumnId: number;
  newPosition: number;
}

export interface ReorderTasksPayload {
  tasks: { id: number; position: number }[];
  columnId: number;
}

export interface CreateLabelPayload {
  name: string;
  color: string;
}

export interface UpdateLabelPayload {
  name?: string;
  color?: string;
}

// ─── Filter Types ─────────────────────────────────────────────────────────────

export type DueDateFilter = "today" | "week" | "overdue" | null;

export interface FilterState {
  priority: Priority | null;
  labelIds: number[];
  dueDateFilter: DueDateFilter;
  searchQuery: string;
}

// ─── DnD Types ────────────────────────────────────────────────────────────────

export type DragType = "task" | "column";

export interface DragData {
  type: DragType;
  taskId?: number;
  columnId?: number;
  sourceColumnId?: number;
}
