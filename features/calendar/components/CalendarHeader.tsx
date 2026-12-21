"use client";

import { Glass } from "@/app/components/Glass";

import React, { memo, useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  LayoutGrid,
  Plus,
  ChevronDown,
} from "lucide-react";
import type { CalendarView } from "../types/task";
import { MONTH_NAMES } from "../constants/categories";
import { getYearOptions } from "../utils/dateHelpers";

// ─── Props ────────────────────────────────────────────────────────────────────

interface CalendarHeaderProps {
  view: CalendarView;
  headerLabel: string;
  currentMonth: number;
  currentYear: number;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onViewChange: (view: CalendarView) => void;
  onMonthSelect: (month: number) => void;
  onYearSelect: (year: number) => void;
  onAddTask: () => void;
}

// ─── CalendarHeader ───────────────────────────────────────────────────────────

export const CalendarHeader = memo(function CalendarHeader({
  view,
  headerLabel,
  currentMonth,
  currentYear,
  onPrev,
  onNext,
  onToday,
  onViewChange,
  onMonthSelect,
  onYearSelect,
  onAddTask,
}: CalendarHeaderProps) {
  return (
    <header className="planner-banner flex flex-wrap items-center justify-between gap-3">
      {/* Left group: title + month/year pickers */}
      <div className="min-w-0">
        {/* Month/Year label as dropdown trigger */}
        <MonthYearPicker
          currentMonth={currentMonth}
          currentYear={currentYear}
          label={headerLabel}
          onMonthSelect={onMonthSelect}
          onYearSelect={onYearSelect}
        />
        <p className="pl-2 text-sm text-muted-foreground">Schedule tasks and review upcoming deadlines.</p>
      </div>

      {/* Right group: actions */}
      <div className="calendar-controls flex flex-wrap items-center gap-2">
        {/* Navigation */}
        <div className="glass-host planner-dock relative flex items-center">
          <Glass />
          <button
            type="button"
            aria-label={"Previous " + view}
            onClick={onPrev}
            className="planner-tool"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="planner-tool"
          >
            Today
          </button>
          <button
            type="button"
            aria-label={"Next " + view}
            onClick={onNext}
            className="planner-tool"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* View switcher */}
        <div className="glass-host planner-dock relative flex items-center">
          <Glass />
          <ViewButton
            active={view === "month"}
            label="Month"
            icon={LayoutGrid}
            onClick={() => onViewChange("month")}
          />
          <ViewButton
            active={view === "week"}
            label="Week"
            icon={CalendarDays}
            onClick={() => onViewChange("week")}
          />
        </div>

        {/* Add task CTA */}
        <button
          type="button"
          id="calendar-add-task-btn"
          aria-label="Add new task"
          onClick={onAddTask}
          className="planner-add liquid-action bg-primary text-primary-foreground"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New task</span>
        </button>
      </div>
    </header>
  );
});

// ─── ViewButton ───────────────────────────────────────────────────────────────

function ViewButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ElementType;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        "planner-tool",
        active
          ? "bg-primary text-primary-foreground"
          : "text-foreground",
      ].join(" ")}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

// ─── MonthYearPicker ──────────────────────────────────────────────────────────

function MonthYearPicker({
  currentMonth,
  currentYear,
  label,
  onMonthSelect,
  onYearSelect,
}: {
  currentMonth: number;
  currentYear: number;
  label: string;
  onMonthSelect: (m: number) => void;
  onYearSelect: (y: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"month" | "year">("month");
  const ref = useRef<HTMLDivElement>(null);

  const yearOptions = getYearOptions(currentYear, 6);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 items-center gap-2 rounded-full px-2 text-left workspace-title transition hover:bg-secondary"
      >
        {label}
        <ChevronDown
          className={[
            "h-4 w-4 text-muted-foreground transition-transform duration-200",
            open ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 glass-host glass-menu w-[min(256px,80vw)] p-2">
          <Glass />
          {/* Tab row */}
          <div className="flex border-b border-border">
            {(["month", "year"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={[
                  "flex-1 py-2 text-xs font-semibold capitalize transition",
                  tab === t
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground",
                ].join(" ")}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Month grid */}
          {tab === "month" && (
            <div className="grid grid-cols-3 gap-1 p-2">
              {MONTH_NAMES.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    onMonthSelect(i);
                    setOpen(false);
                  }}
                  className={[
                    "rounded-lg py-2 text-xs font-medium transition",
                    i === currentMonth
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-secondary",
                  ].join(" ")}
                >
                  {name.slice(0, 3)}
                </button>
              ))}
            </div>
          )}

          {/* Year list */}
          {tab === "year" && (
            <div className="max-h-48 overflow-y-auto p-2">
              {yearOptions.map(({ value, label: yearLabel }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    onYearSelect(value);
                    setOpen(false);
                  }}
                  className={[
                    "w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition",
                    value === currentYear
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-secondary",
                  ].join(" ")}
                >
                  {yearLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
