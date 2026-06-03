"use client";

import React, { memo } from "react";
import { ClipboardList } from "lucide-react";
import type { Board } from "../types";

interface Props {
  board: Board;
  isActive: boolean;
  taskCount: number;
  onClick: () => void;
}

const BoardCard = memo(function BoardCard({ board, isActive, taskCount, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={[
        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200",
        isActive
          ? "bg-slate-950/[0.06] ring-1 ring-slate-950/10"
          : "hover:bg-slate-950/[0.04]",
      ].join(" ")}
    >
      {/* Color dot */}
      <span
        className="h-3 w-3 shrink-0 rounded-full shadow-sm"
        style={{ backgroundColor: board.color }}
        aria-hidden="true"
      />

      {/* Name */}
      <span
        className={[
          "min-w-0 flex-1 truncate text-sm font-medium transition-colors",
          isActive ? "text-slate-950" : "text-slate-600 group-hover:text-slate-900",
        ].join(" ")}
      >
        {board.name}
      </span>

      {/* Task count badge */}
      <span
        className={[
          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors",
          isActive
            ? "bg-slate-950 text-white"
            : "bg-slate-100 text-slate-500 group-hover:bg-slate-200",
        ].join(" ")}
      >
        {taskCount}
      </span>
    </button>
  );
});

export default BoardCard;
