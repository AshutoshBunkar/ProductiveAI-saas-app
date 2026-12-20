"use client";

import { useMemo } from "react";
import { CheckCircle2, Clock, AlertCircle, ListTodo } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { computeBoardStats } from "../utils";

export default function BoardInsights() {
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);

  const cols = useMemo(() => activeBoardId ? (columns[activeBoardId] ?? []) : [], [activeBoardId, columns]);
  const stats = useMemo(() => computeBoardStats(cols, tasks), [cols, tasks]);

  if (cols.length === 0) return null;

  const statCards = [
    {
      label: "Total tasks",
      value: stats.total,
      icon: ListTodo,
      iconClass: "bg-card text-primary",
      valueClass: "text-foreground",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      iconClass: "bg-card text-primary",
      valueClass: "text-primary",
    },
    {
      label: "In progress",
      value: stats.inProgress,
      icon: Clock,
      iconClass: "bg-card text-primary",
      valueClass: "text-primary",
    },
    {
      label: "Overdue",
      value: stats.overdue,
      icon: AlertCircle,
      iconClass: "bg-red-100 text-red-500",
      valueClass: stats.overdue > 0 ? "text-red-700 dark:text-red-300" : "text-foreground",
    },
  ];

  return (
    <section
      className="rounded-[24px] border border-border bg-card p-4"
      aria-label="Board insights"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Board Insights
        </p>

        {/* Progress bar */}
        {stats.total > 0 && (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-32 rounded-full bg-secondary">
              <div
                className="h-1.5 rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${stats.completionPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-primary">
              {stats.completionPct}%
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] gap-2">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center gap-3 rounded-2xl bg-secondary/50 px-3 py-2"
            >
              <span
                className={[
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                  card.iconClass,
                ].join(" ")}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className={["text-xl font-semibold tabular-nums", card.valueClass].join(" ")}>
                  {card.value}
                </p>
                <p className="text-xs text-muted-foreground">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
