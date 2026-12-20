import type {
  Board,
  BoardTask,
  Column,
  CreateBoardPayload,
  CreateColumnPayload,
  CreateTaskPayload,
  CreateLabelPayload,
  Label,
  MoveTaskPayload,
  UpdateBoardPayload,
  UpdateLabelPayload,
  UpdateTaskPayload,
} from "../types";

const BASE = "/api/tasks";

// ─── Boards ───────────────────────────────────────────────────────────────────

export async function fetchBoards(): Promise<Board[]> {
  const res = await fetch(`${BASE}/boards`);
  if (!res.ok) throw new Error("Failed to fetch boards");
  return res.json();
}

export async function fetchBoardDetail(boardId: number) {
  const res = await fetch(`${BASE}/boards/${boardId}`);
  if (!res.ok) throw Object.assign(new Error("Failed to fetch board detail"), {status: res.status});
  return res.json() as Promise<{ board: Board; columns: Array<Column & { tasks: BoardTask[] }> }>;
}

export async function apiCreateBoard(payload: CreateBoardPayload) {
  const res = await fetch(`${BASE}/boards`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create board");
  return res.json() as Promise<{ board: Board; columns: Column[] }>;
}

export async function apiUpdateBoard(boardId: number, payload: UpdateBoardPayload) {
  const res = await fetch(`${BASE}/boards/${boardId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update board");
  return res.json() as Promise<Board>;
}

export async function apiDeleteBoard(boardId: number) {
  const res = await fetch(`${BASE}/boards/${boardId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete board");
}

// ─── Columns ──────────────────────────────────────────────────────────────────

export async function apiCreateColumn(payload: CreateColumnPayload) {
  const res = await fetch(`${BASE}/columns`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to create column");
  }
  return res.json() as Promise<Column>;
}

export async function apiUpdateColumn(columnId: number, payload: { name?: string; position?: number }) {
  const res = await fetch(`${BASE}/columns/${columnId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update column");
  return res.json() as Promise<Column>;
}

export async function apiDeleteColumn(columnId: number) {
  const res = await fetch(`${BASE}/columns/${columnId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete column");
}

export async function apiReorderColumns(columns: { id: number; position: number }[]) {
  const res = await fetch(`${BASE}/columns/reorder`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ columns }),
  });
  if (!res.ok) throw new Error("Failed to reorder columns");
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

export async function apiCreateTask(payload: CreateTaskPayload) {
  const res = await fetch(`${BASE}/board-tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create task");
  return res.json() as Promise<BoardTask>;
}

export async function apiUpdateTask(taskId: number, payload: UpdateTaskPayload) {
  const res = await fetch(`${BASE}/board-tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update task");
  return res.json() as Promise<BoardTask>;
}

export async function apiDeleteTask(taskId: number) {
  const res = await fetch(`${BASE}/board-tasks/${taskId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete task");
}

export async function apiMoveTask(payload: MoveTaskPayload) {
  const res = await fetch(`${BASE}/board-tasks/move`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to move task");
}

// ─── Labels ───────────────────────────────────────────────────────────────────

export async function fetchLabels(): Promise<Label[]> {
  const res = await fetch(`${BASE}/labels`);
  if (!res.ok) throw new Error("Failed to fetch labels");
  return res.json();
}

export async function apiCreateLabel(payload: CreateLabelPayload) {
  const res = await fetch(`${BASE}/labels`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create label");
  return res.json() as Promise<Label>;
}

export async function apiUpdateLabel(labelId: number, payload: UpdateLabelPayload) {
  const res = await fetch(`${BASE}/labels/${labelId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update label");
  return res.json() as Promise<Label>;
}

export async function apiDeleteLabel(labelId: number) {
  const res = await fetch(`${BASE}/labels/${labelId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete label");
}
