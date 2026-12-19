import type { TaskStatus } from "./types";

type Dates = { scheduledDate?: string | null; dueDate?: string | null };
type CalendarTask = Dates & { columnId?: number | null; calendarSync?: boolean; status: TaskStatus };

export function calendarDate(task: Dates) {
  return task.scheduledDate || task.dueDate || undefined;
}

export function onCalendar(task: CalendarTask) {
  return task.status !== "cancelled" &&
    (task.columnId == null || task.calendarSync || !!calendarDate(task));
}

export function schedulingStatus(status: TaskStatus, date?: string | null): TaskStatus {
  if (status !== "draft" && status !== "scheduled") return status;
  return date ? "scheduled" : "draft";
}

// Only conventional workflow columns imply a status. Custom lanes retain it.
export function columnStatus(name: string, status: TaskStatus, scheduledDate?: string | null): TaskStatus {
  switch (name.trim().toLowerCase()) {
    case "done": case "completed": return "completed";
    case "in progress": case "in_progress": return "in_progress";
    case "todo": case "to do": return schedulingStatus("draft", scheduledDate);
    default: return schedulingStatus(status, scheduledDate);
  }
}

// Both the client and server receive rows in position/id order.
export function moveRows<T extends { id: number; columnId?: number | null; status: TaskStatus; scheduledDate?: string | null }>(
  rows: T[], taskId: number, target: { id: number; name: string }, position: number
) {
  const task = rows.find(row => row.id === taskId);
  if (!task?.columnId) throw new Error("Missing board task");
  const source = rows.filter(row => row.columnId === task.columnId && row.id !== taskId);
  const destination = target.id === task.columnId ? source : rows.filter(row => row.columnId === target.id);
  destination.splice(position, 0, {
    ...task, columnId: target.id,
    status: target.id === task.columnId ? task.status : columnStatus(target.name, task.status, task.scheduledDate),
  });
  const numbered = (row: T, position: number) => ({ ...row, position });
  return target.id === task.columnId ? destination.map(numbered) : [...source.map(numbered), ...destination.map(numbered)];
}
