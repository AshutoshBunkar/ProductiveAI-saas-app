"use client";

import { useMemo, useCallback } from "react";
import { useCalendarStore } from "../store/calendarStore";
import {
  getMonthGrid,
  getWeekDays,
  formatMonthYear,
  formatWeekLabel,
  toISODate,
} from "../utils/dateHelpers";
import { MONTH_NAMES } from "../constants/categories";

// ─── useCalendar ──────────────────────────────────────────────────────────────
//
// Encapsulates all calendar navigation logic and grid generation.
// Components only need this hook + the store for task data.

export function useCalendar() {
  const view = useCalendarStore((s) => s.view);
  const currentDate = useCalendarStore((s) => s.currentDate);
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const setView = useCalendarStore((s) => s.setView);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setCurrentDate = useCalendarStore((s) => s.setCurrentDate);
  const goToPrevious = useCalendarStore((s) => s.goToPrevious);
  const goToNext = useCalendarStore((s) => s.goToNext);
  const goToToday = useCalendarStore((s) => s.goToToday);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // ── Month grid (42 cells) ──
  const monthGrid = useMemo(
    () => getMonthGrid(year, month, selectedDate),
    [year, month, selectedDate]
  );

  // ── Week grid (7 days) ──
  const weekDays = useMemo(
    () => getWeekDays(currentDate),
    [currentDate]
  );

  // ── Header label ──
  const headerLabel = useMemo(() => {
    if (view === "month") return formatMonthYear(currentDate);
    return formatWeekLabel(currentDate);
  }, [view, currentDate]);

  // ── Month / year picker ──
  const currentMonth = month;
  const currentYear = year;

  const handleMonthSelect = useCallback(
    (m: number) => {
      const d = new Date(currentDate);
      d.setMonth(m, 1);
      setCurrentDate(d);
    },
    [currentDate, setCurrentDate]
  );

  const handleYearSelect = useCallback(
    (y: number) => {
      const d = new Date(currentDate);
      d.setFullYear(y);
      setCurrentDate(d);
    },
    [currentDate, setCurrentDate]
  );

  // ── Day cell click ──
  const handleDayClick = useCallback(
    (dateStr: string) => {
      setSelectedDate(selectedDate === dateStr ? null : dateStr);
    },
    [selectedDate, setSelectedDate]
  );

  // ── Today string for highlighting ──
  const todayString = useMemo(() => toISODate(new Date()), []);

  return {
    // State
    view,
    currentDate,
    selectedDate,
    year,
    month,
    currentMonth,
    currentYear,
    todayString,
    headerLabel,

    // Grids
    monthGrid,
    weekDays,

    // Navigation
    goToPrevious,
    goToNext,
    goToToday,
    setView,
    setSelectedDate,

    // Pickers
    monthNames: MONTH_NAMES,
    handleMonthSelect,
    handleYearSelect,
    handleDayClick,
  };
}
