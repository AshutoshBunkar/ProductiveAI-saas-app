import { format } from "date-fns";
import type { TaskStatus, Priority } from "@/features/tasks/types";

type Item = { id: number; title: string; updatedAt: Date };
export type DashboardTask = Item & {
  boardId: number | null;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  scheduledDate: string | null;
  reminderDate: string | null;
  reminderTime: string | null;
};

export type DashboardData = {
  userId: string;
  firstName?: string;
  workspaceId: number | null;
  workspaceName: string;
  tasks: DashboardTask[];
  boards: Item[];
  spaces: Item[];
  pages: (Item & { spaceId: number })[];
  chatCount: number;
};

export type RecentItem = {
  id: string;
  type: "Note" | "Whiteboard" | "Board" | "Page" | "Space" | "Task";
  title: string;
  href: string;
  timestamp: number;
};

export function taskHref(task: DashboardTask) {
  return task.boardId == null ? `/calendar?task=${task.id}` : `/tasks?board=${task.boardId}&task=${task.id}`;
}

export function taskSummary(tasks: DashboardTask[], now: Date) {
  const today = format(now, "yyyy-MM-dd");
  const time = format(now, "HH:mm");
  const included = tasks.filter(task => task.status !== "cancelled");
  const open = included.filter(task => task.status !== "completed");
  const completed = included.length - open.length;
  const overdue = open.filter(task => task.dueDate && task.dueDate < today)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  // A scheduled day and a deadline are different commitments. Group them when they coincide.
  const agenda = open.flatMap(task => {
    const dates = new Map<string, string[]>();
    function add(day: string | null, label: string) {
      if (day && day >= today) dates.set(day, [...(dates.get(day) ?? []), label]);
    }
    add(task.dueDate, "Due");
    add(task.scheduledDate, "Scheduled");
    if (task.reminderDate !== today || !task.reminderTime || task.reminderTime >= time) {
      add(task.reminderDate, task.reminderTime ? `Reminder ${task.reminderTime}` : "Reminder");
    }
    return Array.from(dates, ([day, labels]) => ({
      task, day, labels, time: day === task.reminderDate && labels.some(l => l.startsWith("Reminder")) ? task.reminderTime : null,
    }));
  }).sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? "24:00").localeCompare(b.time ?? "24:00")
    || a.task.title.localeCompare(b.task.title));
  return {
    completed, total: included.length, open, overdue, agenda,
    today: agenda.filter(row => row.day === today),
    progress: included.length ? Math.round(100 * completed / included.length) : 0,
  };
}

export function localKey(area: "notes" | "whiteboard", userId: string, workspaceId: number | null) {
  return `zspace:${area}:${userId}:${workspaceId ?? "personal"}`;
}

export function localItems(area: "notes" | "whiteboard", raw: string | null): RecentItem[] {
  if (raw === null) return [];
  const notes = area === "notes";
  const rows: unknown = JSON.parse(raw)?.state?.[notes ? "notes" : "whiteboards"];
  if (!Array.isArray(rows)) throw new Error("Invalid storage format");
  return rows.filter(row => !row.isDeleted).map(row => {
    const timestamp = Date.parse(row.updatedAt);
    if (typeof row.id !== "string" || !Number.isFinite(timestamp)) throw new Error("Invalid document");
    return {
      id: row.id,
      type: notes ? "Note" : "Whiteboard",
      title: String((notes ? row.title : row.name) || "Untitled"),
      timestamp, href: `/${area}?item=${encodeURIComponent(row.id)}`,
    };
  });
}

export function recentItems(data: DashboardData, local: RecentItem[]): RecentItem[] {
  const items = [...local];
  function add(item: Item, type: RecentItem["type"], href: string) {
    items.push({ id: String(item.id), type, title: item.title, href, timestamp: item.updatedAt.getTime() });
  }
  data.tasks.filter(t => t.status !== "cancelled").forEach(t => add(t, "Task", taskHref(t)));
  data.pages.forEach(p => add(p, "Page", `/pages-spaces/${p.spaceId}/pages/${p.id}`));
  data.spaces.forEach(s => add(s, "Space", `/pages-spaces/${s.id}`));
  data.boards.forEach(b => add(b, "Board", `/tasks?board=${b.id}`));
  return items.sort((a, b) => b.timestamp - a.timestamp);
}
