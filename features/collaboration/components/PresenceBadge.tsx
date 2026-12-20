"use client";

// ─── PresenceBadge ────────────────────────────────────────────────────────────
// Small status indicator showing Online / Offline and current activity.

import { getActivityLabel } from "../liveblocks/types";
import type { ActivityStatus } from "../liveblocks/types";

interface PresenceBadgeProps {
  isOnline: boolean;
  activity?: ActivityStatus;
  showActivity?: boolean;
}

export default function PresenceBadge({
  isOnline,
  activity,
  showActivity = true,
}: PresenceBadgeProps) {
  const activityLabel = activity ? getActivityLabel(activity) : "";

  return (
    <div className="flex items-center gap-1.5">
      {/* Status dot */}
      <span
        className={`h-2 w-2 rounded-full ${isOnline ? "bg-emerald-500 shadow-[0_0_0_2px_rgba(34,197,94,0.2)]" : "bg-slate-300"}`}
        aria-hidden
      />
      <span className={`text-xs font-medium ${isOnline ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}>
        {isOnline ? "Online" : "Offline"}
      </span>
      {showActivity && isOnline && activity && activity.type !== "viewing" && (
        <>
          <span className="text-xs text-muted-foreground">&middot;</span>
          <span className="text-xs text-muted-foreground">{activityLabel}</span>
        </>
      )}
    </div>
  );
}
