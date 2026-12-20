"use client";

// ─── AvatarStack ──────────────────────────────────────────────────────────────
// Live avatar row shown in the board header.
// Displays up to `maxVisible` avatars, then shows +N overflow badge.
// Updates in real-time as users join/leave the Liveblocks room.

import { useOthers, useSelf, useStatus } from "../liveblocks/config";
import CollaboratorAvatar from "./CollaboratorAvatar";
import type { BoardMemberRole } from "../types";

interface AvatarStackMember {
  email: string;
  name: string;
  avatarUrl?: string | null;
  role?: BoardMemberRole;
}

interface AvatarStackProps {
  /** Static DB members (provides role info) */
  dbMembers?: AvatarStackMember[];
  maxVisible?: number;
}

export default function AvatarStack({ dbMembers = [], maxVisible = 4 }: AvatarStackProps) {
  const others = useOthers();
  const self = useSelf();

  const status = useStatus();
  if (status !== "connected") return (
    <span className="text-xs text-muted-foreground" role="status">
      {status === "disconnected" ? "Live updates offline" : "Connecting…"}
    </span>
  );
  const users = self ? [self, ...others] : [...others];
  const liveUsers = users.filter((user, index) => users.findIndex(u => u.id === user.id) === index);
  const visible = liveUsers.slice(0, maxVisible);
  const overflow = liveUsers.length - maxVisible;

  return (
    <div
      className="flex items-center"
      aria-label={`${liveUsers.length} user${liveUsers.length !== 1 ? "s" : ""} online`}
    >
      {/* Avatar stack with overlap */}
      <div className="flex items-center">
        {visible.map((user, i) => {
          const presence = user.info;
          const dbMember = dbMembers.find((m) => m.email === presence.email);
          return (
            <div
              key={user.connectionId}
              style={{ marginLeft: i === 0 ? 0 : -10, zIndex: visible.length - i }}
              className="relative"
            >
              <CollaboratorAvatar
                name={presence.name}
                email={presence.email}
                avatarUrl={presence.avatarUrl}
                role={dbMember?.role}
                isOnline
                activity={user.presence.activity}
                size="sm"
              />
            </div>
          );
        })}

        {/* Overflow badge */}
        {overflow > 0 && (
          <div
            style={{ marginLeft: -10, zIndex: 0 }}
            className="relative"
          >
            <span
              className="flex items-center justify-center rounded-full border-2 border-background bg-slate-100 text-[10px] font-bold text-slate-600"
              style={{ width: 28, height: 28 }}
              aria-label={`${overflow} more users`}
            >
              +{overflow}
            </span>
          </div>
        )}
      </div>

      {/* Online count label */}
      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
        {liveUsers.length} online
      </span>
    </div>
  );
}
