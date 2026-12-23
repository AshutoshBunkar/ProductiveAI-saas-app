import { calendarDate, onCalendar, schedulingStatus } from "@/features/tasks/taskRules";
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { Task, CalendarView, TaskFilter } from "../types/task";
import {
  getTodayString,
  getTomorrowString,
  isTaskThisWeek,
} from "../utils/dateHelpers";

// ─── State Shape ──────────────────────────────────────────────────────────────

interface CalendarSlice {
  view: CalendarView;
  currentDate: Date;
  selectedDate: string | null;
}

interface TaskSlice {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  filters: TaskFilter;
}

interface CalendarActions {
  // Calendar navigation
  setView: (view: CalendarView) => void;
  setCurrentDate: (date: Date) => void;
  setSelectedDate: (date: string | null) => void;
  goToPrevious: () => void;
  goToNext: () => void;
  goToToday: () => void;

  // Task CRUD
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;

  // Task scheduling
  scheduleTask: (id: string, date: string) => void;
  unscheduleTask: (id: string) => void;

  // UI state
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setFilters: (filters: Partial<TaskFilter>) => void;
  clearFilters: () => void;
}

// ─── Derived Selectors (pure functions, used with useMemo in components) ──────

export function selectTasksForDate(tasks: Task[], date: string): Task[] {
  return tasks.filter(
    (t) => onCalendar(t) && calendarDate(t) === date
  );
}

export function selectDraftTasks(tasks: Task[]): Task[] {
  return tasks.filter(t => onCalendar(t) && !calendarDate(t) && t.status !== "completed");
}

export function selectScheduledTasks(tasks: Task[]): Task[] {
  return tasks.filter(
    (t) => onCalendar(t) && !!calendarDate(t)
  );
}

export function selectUpcomingGroups(tasks: Task[]) {
  const scheduled = selectScheduledTasks(tasks).filter(t => t.status !== "completed");
  const today = getTodayString();
  const tomorrow = getTomorrowString();

  return {
    today: scheduled
      .filter((t) => calendarDate(t) === today)
      .sort((a, b) => a.title.localeCompare(b.title)),
    tomorrow: scheduled
      .filter((t) => calendarDate(t) === tomorrow)
      .sort((a, b) => a.title.localeCompare(b.title)),
    thisWeek: scheduled
      .filter(
        (t) =>
          calendarDate(t) !== today &&
          calendarDate(t) !== tomorrow &&
          calendarDate(t)! > tomorrow && isTaskThisWeek(calendarDate(t)!)
      )
      .sort((a, b) =>
        calendarDate(a)!.localeCompare(calendarDate(b)!)
      ),
  };
}

export function applyFilters(tasks: Task[], filters: TaskFilter): Task[] {
  let result = [...tasks];

  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q)
    );
  }

  if (filters.categorySlug) {
    result = result.filter((t) => t.categorySlug === filters.categorySlug);
  }

  if (filters.priority) {
    result = result.filter((t) => t.priority === filters.priority);
  }

  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

  result.sort((a, b) => {
    if (filters.sortBy === "priority") {
      const diff =
        priorityOrder[a.priority] - priorityOrder[b.priority];
      return filters.sortDir === "asc" ? diff : -diff;
    }
    if (filters.sortBy === "title") {
      const diff = a.title.localeCompare(b.title);
      return filters.sortDir === "asc" ? diff : -diff;
    }
    if (filters.sortBy === "dueDate") {
      const aDate = a.dueDate ?? "9999-12-31";
      const bDate = b.dueDate ?? "9999-12-31";
      const diff = aDate.localeCompare(bDate);
      return filters.sortDir === "asc" ? diff : -diff;
    }
    // createdAt (default)
    const diff = a.createdAt.localeCompare(b.createdAt);
    return filters.sortDir === "asc" ? diff : -diff;
  });

  return result;
}

// ─── Default Values ───────────────────────────────────────────────────────────

const defaultFilters: TaskFilter = {
  search: "",
  categorySlug: null,
  priority: null,
  sortBy: "createdAt",
  sortDir: "desc",
};

// ─── Store ────────────────────────────────────────────────────────────────────

type CalendarStore = CalendarSlice & TaskSlice & CalendarActions;

export const useCalendarStore = create<CalendarStore>()(
  devtools(
    persist(
      (set, get) => ({
        // ── Calendar slice defaults ──
        view: "month",
        currentDate: new Date(),
        selectedDate: null,

        // ── Task slice defaults ──
        tasks: [],
        isLoading: false,
        error: null,
        filters: defaultFilters,

        // ── Calendar actions ──
        setView: (view) => set({ view }, false, "setView"),

        setCurrentDate: (date) =>
          set({ currentDate: date }, false, "setCurrentDate"),

        setSelectedDate: (date) =>
          set({ selectedDate: date }, false, "setSelectedDate"),

        goToPrevious: () => {
          const { view, currentDate } = get();
          if (view === "month") {
            const d = new Date(currentDate);
            d.setDate(1);
            d.setMonth(d.getMonth() - 1);
            set({ currentDate: d }, false, "goToPrevious");
          } else {
            const d = new Date(currentDate);
            d.setDate(d.getDate() - 7);
            set({ currentDate: d }, false, "goToPrevious");
          }
        },

        goToNext: () => {
          const { view, currentDate } = get();
          if (view === "month") {
            const d = new Date(currentDate);
            d.setDate(1);
            d.setMonth(d.getMonth() + 1);
            set({ currentDate: d }, false, "goToNext");
          } else {
            const d = new Date(currentDate);
            d.setDate(d.getDate() + 7);
            set({ currentDate: d }, false, "goToNext");
          }
        },

        goToToday: () =>
          set(
            { currentDate: new Date(), selectedDate: null },
            false,
            "goToToday"
          ),

        // ── Task actions ──
        setTasks: (tasks) => set({ tasks }, false, "setTasks"),

        addTask: (task) =>
          set(
            (state) => ({ tasks: [task, ...state.tasks.filter(t => t.id !== task.id)] }),
            false,
            "addTask"
          ),

        updateTask: (id, patch) =>
          set(
            (state) => ({
              tasks: state.tasks.map((t) =>
                t.id === id
                  ? { ...t, ...patch, updatedAt: patch.updatedAt ?? t.updatedAt }
                  : t
              ),
            }),
            false,
            "updateTask"
          ),

        removeTask: (id) =>
          set(
            (state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }),
            false,
            "removeTask"
          ),

        scheduleTask: (id, date) =>
          set(
            (state) => ({
              tasks: state.tasks.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      status: schedulingStatus(t.status, date),
                      scheduledDate: date,
                      updatedAt: new Date().toISOString(),
                    }
                  : t
              ),
            }),
            false,
            "scheduleTask"
          ),

        unscheduleTask: (id) =>
          set(
            (state) => ({
              tasks: state.tasks.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      status: schedulingStatus(t.status),
                      scheduledDate: undefined,
                      updatedAt: new Date().toISOString(),
                    }
                  : t
              ),
            }),
            false,
            "unscheduleTask"
          ),

        setLoading: (isLoading) => set({ isLoading }, false, "setLoading"),
        setError: (error) => set({ error }, false, "setError"),

        setFilters: (partial) =>
          set(
            (state) => ({ filters: { ...state.filters, ...partial } }),
            false,
            "setFilters"
          ),

        clearFilters: () =>
          set({ filters: defaultFilters }, false, "clearFilters"),
      }),
      {
        name: "antigravity-calendar-preferences",
        partialize: (state) => ({
          view: state.view,
        }),
      }
    ),
    { name: "CalendarStore" }
  )
);
