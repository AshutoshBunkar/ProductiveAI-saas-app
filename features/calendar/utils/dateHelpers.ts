import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  parseISO,
  isAfter,
  isBefore,
  startOfDay,
  endOfDay,
  addDays,
  isWithinInterval,
  differenceInCalendarDays,
} from "date-fns";
import type { CalendarDay, WeekDay } from "../types/task";

// ─── Format Helpers ───────────────────────────────────────────────────────────

/** Returns "YYYY-MM-DD" string from a Date */
export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Formats date for display: "June 2026" */
export function formatMonthYear(date: Date): string {
  return format(date, "MMMM yyyy");
}

/** Formats date for display: "Week of Jun 2" */
export function formatWeekLabel(date: Date): string {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  if (format(start, "MMM") === format(end, "MMM")) {
    return `Week of ${format(start, "MMM d")}`;
  }
  return `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
}

/** Short day label: "Mon", "Tue", etc. */
export function getDayLabel(date: Date): string {
  return format(date, "EEE");
}

/** Short display: "Jun 2" */
export function formatShortDate(date: Date): string {
  return format(date, "MMM d");
}

/** Full display: "Monday, June 2" */
export function formatFullDate(date: Date): string {
  return format(date, "EEEE, MMMM d");
}

/** Time display: "2:30 PM" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

// ─── Calendar Grid Generation ─────────────────────────────────────────────────

/**
 * Generates a 42-cell (6×7) month grid. Week starts on Monday.
 * Includes overflow days from previous/next month.
 */
export function getMonthGrid(
  year: number,
  month: number, // 0-indexed
  selectedDateStr: string | null
): CalendarDay[] {
  const monthDate = new Date(year, month, 1);
  const gridStart = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  // Ensure exactly 42 cells
  while (days.length < 42) {
    days.push(addDays(days[days.length - 1], 1));
  }

  return days.slice(0, 42).map((date) => {
    const dateString = toISODate(date);
    return {
      date,
      dateString,
      isCurrentMonth: isSameMonth(date, monthDate),
      isToday: isToday(date),
      isSelected: selectedDateStr === dateString,
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
    };
  });
}

/**
 * Returns 7 days (Mon–Sun) for the week containing the given date.
 */
export function getWeekDays(date: Date): WeekDay[] {
  const weekStart = startOfWeek(date, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return {
      date: d,
      dateString: toISODate(d),
      isToday: isToday(d),
      dayName: format(d, "EEE"),
      dayNumber: d.getDate(),
    };
  });
}

// ─── Navigation ───────────────────────────────────────────────────────────────

export function navigatePreviousMonth(date: Date): Date {
  return subMonths(date, 1);
}

export function navigateNextMonth(date: Date): Date {
  return addMonths(date, 1);
}

export function navigatePreviousWeek(date: Date): Date {
  return subWeeks(date, 1);
}

export function navigateNextWeek(date: Date): Date {
  return addWeeks(date, 1);
}

// ─── Task Grouping ────────────────────────────────────────────────────────────

export function getTodayString(): string {
  return toISODate(new Date());
}

export function getTomorrowString(): string {
  return toISODate(addDays(new Date(), 1));
}

export function isTaskToday(scheduledDate: string): boolean {
  return scheduledDate === getTodayString();
}

export function isTaskTomorrow(scheduledDate: string): boolean {
  return scheduledDate === getTomorrowString();
}

export function isTaskThisWeek(scheduledDate: string): boolean {
  const date = parseISO(scheduledDate);
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
  return isWithinInterval(date, { start: weekStart, end: weekEnd });
}

export function isTaskOverdue(scheduledDate: string): boolean {
  return isBefore(parseISO(scheduledDate), startOfDay(new Date()));
}

/** Relative label: "Today", "Tomorrow", "Jun 15", etc. */
export function getRelativeDateLabel(dateStr: string): string {
  const date = parseISO(dateStr);
  const today = new Date();
  const diff = differenceInCalendarDays(date, today);

  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return format(date, "EEEE");
  return format(date, "MMM d");
}

// ─── Year/Month Options ───────────────────────────────────────────────────────

export function getYearOptions(
  centerYear: number,
  range = 5
): { value: number; label: string }[] {
  return Array.from({ length: range * 2 + 1 }, (_, i) => {
    const year = centerYear - range + i;
    return { value: year, label: String(year) };
  });
}
