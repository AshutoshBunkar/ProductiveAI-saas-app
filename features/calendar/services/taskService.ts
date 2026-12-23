import type { Task, CreateTaskPayload, UpdateTaskPayload } from "../types/task";

const BASE_URL = "/api/calendar/tasks";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.error ?? `HTTP ${res.status}`), { status: res.status });
  }
  return res.json() as Promise<T>;
}

// ─── Task Service ─────────────────────────────────────────────────────────────

export const taskService = {
  /** Fetch all tasks for the authenticated user */
  async getAll(scope: string, params?: {
    status?: string;
    month?: string;
    date?: string;
  }): Promise<Task[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.month) query.set("month", params.month);
    if (params?.date) query.set("date", params.date);

    const url = query.toString() ? `${BASE_URL}?${query}` : BASE_URL;
    const res = await fetch(url, { headers: {"x-calendar-scope": scope}, cache: "no-store" });
    return handleResponse<Task[]>(res);
  },

  /** Create a new task */
  async create(scope: string, payload: CreateTaskPayload): Promise<Task> {
    const res = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-calendar-scope": scope },
      body: JSON.stringify(payload),
    });
    return handleResponse<Task>(res);
  },

  /** Update a task by id */
  async update(id: string, patch: UpdateTaskPayload, expectedUpdatedAt?: string): Promise<Task> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...patch, expectedUpdatedAt }),
    });
    return handleResponse<Task>(res);
  },

  /** Delete a task by id */
  async remove(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
  },

  /** Schedule a draft task (moves to scheduled status) */
  async schedule(id: string, date: string): Promise<Task> {
    return taskService.update(id, { scheduledDate: date });
  },

  /** Unschedule a task (moves back to draft) */
  async unschedule(id: string): Promise<Task> {
    return taskService.update(id, {
      scheduledDate: null,
      calendarSync: true,
    });
  },
};
