"use client";

import React, { memo } from "react";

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
        "group flex min-h-11 w-full items-center gap-3 rounded-full px-3 py-2.5 text-left transition-all duration-200",
        isActive
          ? "bg-secondary ring-1 ring-ring/30"
          : "hover:bg-secondary/70",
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
          isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground",
        ].join(" ")}
      >
        {board.name}
      </span>

      {/* Task count badge */}
      <span
        className={[
          "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums transition-colors",
          isActive
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-muted-foreground group-hover:bg-border",
        ].join(" ")}
      >
        {taskCount}
      </span>
    </button>
  );
});

export default BoardCard;
