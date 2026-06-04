"use client";

// ─── CollaboratorAvatar ───────────────────────────────────────────────────────
// Single avatar circle with initials fallback, online ring, and tooltip.

import { useState } from "react";
import type { BoardMemberRole } from "../types";
import { getActivityLabel } from "../liveblocks/types";
import type { ActivityStatus } from "../liveblocks/types";

interface CollaboratorAvatarProps {
  name: string;
  email: string;
  avatarUrl?: string | null;
  role?: BoardMemberRole;
  isOnline?: boolean;
  activity?: ActivityStatus;
  size?: "sm" | "md" | "lg";
  showTooltip?: boolean;
  className?: string;
}

const ROLE_COLORS: Record<BoardMemberRole, string> = {
  owner: "#6366f1",
  editor: "#0ea5e9",
  viewer: "#94a3b8",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function stringToColor(str: string): string {
  const PALETTE = [
    "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e",
    "#f97316", "#eab308", "#22c55e", "#14b8a6",
    "#0ea5e9", "#3b82f6",
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

const SIZE_MAP = {
  sm: { outer: 28, text: "10px", ring: 2 },
  md: { outer: 34, text: "12px", ring: 2 },
  lg: { outer: 40, text: "14px", ring: 2 },
};

export default function CollaboratorAvatar({
  name,
  email,
  avatarUrl,
  role,
  isOnline = false,
  activity,
  size = "md",
  showTooltip = true,
  className = "",
}: CollaboratorAvatarProps) {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const { outer, text, ring } = SIZE_MAP[size];
  const initials = getInitials(name || email);
  const bgColor = stringToColor(email || name);

  return (
    <div
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: outer, height: outer }}
      onMouseEnter={() => setTooltipVisible(true)}
      onMouseLeave={() => setTooltipVisible(false)}
    >
      {/* Avatar circle */}
      <div
        className="flex items-center justify-center rounded-full border-2 border-background overflow-hidden transition-transform duration-150 hover:scale-110 hover:z-10"
        style={{
          width: outer,
          height: outer,
          backgroundColor: avatarUrl ? "transparent" : bgColor,
          boxShadow: isOnline
            ? `0 0 0 ${ring}px #22c55e`
            : `0 0 0 ${ring}px #e2e8f0`,
        }}
        aria-label={`${name} — ${isOnline ? "online" : "offline"}`}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            className="w-full h-full object-cover rounded-full"
          />
        ) : (
          <span
            className="font-semibold text-white select-none"
            style={{ fontSize: text }}
          >
            {initials}
          </span>
        )}
      </div>

      {/* Online dot */}
      {isOnline && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2 border-background bg-emerald-500"
          style={{ width: 9, height: 9 }}
          aria-hidden
        />
      )}

      {/* Tooltip */}
      {showTooltip && tooltipVisible && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 min-w-[160px] rounded-xl border border-border bg-card/95 px-3 py-2.5 shadow-xl backdrop-blur-sm pointer-events-none"
          role="tooltip"
        >
          <p className="text-xs font-semibold text-slate-900 leading-tight">{name}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{email}</p>
          {role && (
            <span
              className="mt-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: ROLE_COLORS[role] }}
            >
              {role}
            </span>
          )}
          {activity && (
            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${isOnline ? "bg-emerald-500" : "bg-slate-300"}`}
              />
              {getActivityLabel(activity)}
            </p>
          )}
          {/* Tooltip arrow */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-border" />
        </div>
      )}
    </div>
  );
}
