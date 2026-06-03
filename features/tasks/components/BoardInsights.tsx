"use client";

import { useMemo } from "react";
import { CheckCircle2, Clock, AlertCircle, ListTodo } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import { computeBoardStats } from "../utils";

export default function BoardInsights() {
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);

  const cols = activeBoardId ? (columns[activeBoardId] ?? []) : [];
  const stats = useMemo(() => computeBoardStats(cols, tasks), [cols, tasks]);

  if (cols.length === 0) return null;

  const statCards = [
    {
      label: "Total tasks",
      value: stats.total,
      icon: ListTodo,
      iconClass: "bg-sky-100 text-sky-600",
      valueClass: "text-slate-950",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      iconClass: "bg-emerald-100 text-emerald-600",
      valueClass: "text-emerald-700",
    },
    {
      label: "In progress",
      value: stats.inProgress,
      icon: Clock,
      iconClass: "bg-blue-100 text-blue-600",
      valueClass: "text-blue-700",
    },
    {
      label: "Overdue",
      value: stats.overdue,
      icon: AlertCircle,
      iconClass: "bg-red-100 text-red-500",
      valueClass: stats.overdue > 0 ? "text-red-600" : "text-slate-950",
    },
  ];

  return (
    <section
      className="border-t border-border bg-background/60 px-5 py-4 backdrop-blur-sm"
      aria-label="Board insights"
    >
      <div className="flex items-center justify-between">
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
            <span className="text-xs font-semibold text-emerald-600">
              {stats.completionPct}%
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.05)] transition hover:shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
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
                <p className={["text-2xl font-bold tabular-nums", card.valueClass].join(" ")}>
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
