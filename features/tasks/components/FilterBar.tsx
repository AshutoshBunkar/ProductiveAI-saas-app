"use client";

import { useMemo } from "react";
import { Search, X, Calendar, Tag } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { PRIORITY_CONFIG } from "../constants";
import type { Priority } from "../types";

const PRIORITIES: Priority[] = ["low", "medium", "high"];
const DUE_DATE_OPTIONS = [
  { key: "today" as const, label: "Today" },
  { key: "week" as const, label: "This week" },
  { key: "overdue" as const, label: "Overdue" },
];

export default function FilterBar() {
  const filters = useBoardStore((s) => s.filters);
  const labels = useBoardStore((s) => s.labels);
  const setFilterPriority = useBoardStore((s) => s.setFilterPriority);
  const toggleFilterLabel = useBoardStore((s) => s.toggleFilterLabel);
  const setFilterDueDate = useBoardStore((s) => s.setFilterDueDate);
  const setSearchQuery = useBoardStore((s) => s.setSearchQuery);
  const clearFilters = useBoardStore((s) => s.clearFilters);

  const hasActiveFilters = useMemo(
    () =>
      filters.priority !== null ||
      filters.labelIds.length > 0 ||
      filters.dueDateFilter !== null ||
      filters.searchQuery.trim() !== "",
    [filters]
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <label
        className="flex h-8 min-w-[180px] max-w-[260px] flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm text-muted-foreground ring-inset transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        aria-label="Search tasks"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <input
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-muted-foreground"
          placeholder="Search tasks…"
          type="search"
          value={filters.searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </label>

      {/* Priority filters */}
      <div className="flex items-center gap-1" role="group" aria-label="Filter by priority">
        {PRIORITIES.map((p) => {
          const cfg = PRIORITY_CONFIG[p];
          const isActive = filters.priority === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setFilterPriority(p)}
              aria-pressed={isActive}
              className={[
                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all",
                isActive
                  ? `${cfg.bg} ${cfg.color} ${cfg.border} shadow-sm`
                  : "border-border bg-background text-slate-500 hover:bg-secondary",
              ].join(" ")}
            >
              <span
                className={["h-2 w-2 rounded-full", cfg.dot].join(" ")}
                aria-hidden="true"
              />
              {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Due date filters */}
      <div className="flex items-center gap-1" role="group" aria-label="Filter by due date">
        {DUE_DATE_OPTIONS.map((opt) => {
          const isActive = filters.dueDateFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterDueDate(opt.key)}
              aria-pressed={isActive}
              className={[
                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all",
                isActive
                  ? "border-amber-300 bg-amber-50 text-amber-700 shadow-sm"
                  : "border-border bg-background text-slate-500 hover:bg-secondary",
              ].join(" ")}
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Label filters */}
      {labels.length > 0 && (
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by label">
          {labels.slice(0, 4).map((label) => {
            const isActive = filters.labelIds.includes(label.id);
            return (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleFilterLabel(label.id)}
                aria-pressed={isActive}
                className={[
                  "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all",
                  isActive
                    ? "shadow-sm ring-1"
                    : "border-border bg-background text-slate-500 hover:bg-secondary",
                ].join(" ")}
                style={
                  isActive
                    ? {
                        backgroundColor: `${label.color}18`,
                        borderColor: label.color,
                        color: label.color,
                      }
                    : undefined
                }
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                {label.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Clear */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-slate-500 transition hover:bg-secondary hover:text-slate-700"
          aria-label="Clear all filters"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      )}
    </div>
  );
}
