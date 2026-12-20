"use client";

import { Glass } from "@/app/components/Glass";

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
        className="glass-host liquid-search relative flex h-11 min-w-[160px] max-w-[300px] flex-1 items-center gap-2 rounded-full border border-border px-3 text-sm text-muted-foreground ring-inset transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        aria-label="Search tasks"
      >
        <Glass />
        <Search className="h-3.5 w-3.5 shrink-0" />
        <input
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Search tasks…"
          type="search"
          value={filters.searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </label>

      {/* Priority filters */}
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by priority">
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
                "flex min-h-11 max-w-full wrap-anywhere items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all",
                isActive
                  ? `${cfg.bg} ${cfg.color} ${cfg.border} shadow-sm`
                  : "border-border bg-card text-foreground hover:bg-secondary",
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
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by due date">
        {DUE_DATE_OPTIONS.map((opt) => {
          const isActive = filters.dueDateFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterDueDate(opt.key)}
              aria-pressed={isActive}
              className={[
                "flex min-h-11 max-w-full wrap-anywhere items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:bg-secondary",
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
                  "flex min-h-11 max-w-full wrap-anywhere items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all",
                  isActive
                    ? "shadow-sm ring-1"
                    : "border-border bg-card text-foreground hover:bg-secondary",
                ].join(" ")}
                style={
                  isActive
                    ? {
                        backgroundColor: `${label.color}18`,
                        borderColor: label.color,
                        color: "hsl(var(--foreground))",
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
          className="flex min-h-11 max-w-full wrap-anywhere items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-secondary hover:text-foreground"
          aria-label="Clear all filters"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      )}
    </div>
  );
}
