"use client";

// ─── MemberList ───────────────────────────────────────────────────────────────
// Renders the list of board collaborators with role badges, presence status,
// and remove/role-change controls for owners.

import { useState } from "react";
import { Crown, Eye, Pencil, Trash2, ChevronDown } from "lucide-react";
import type { BoardMemberRole } from "../types";
import type { CollaboratorDisplay } from "../hooks/useCollaborators";
import CollaboratorAvatar from "./CollaboratorAvatar";
import PresenceBadge from "./PresenceBadge";

interface MemberListProps {
  members: CollaboratorDisplay[];
  currentUserRole: BoardMemberRole;
  onRemove: (memberId: number) => Promise<void>;
  onRoleChange: (memberId: number, role: BoardMemberRole) => Promise<void>;
}

const ROLE_META: Record<BoardMemberRole, { label: string; icon: React.ReactNode; color: string }> = {
  owner: {
    label: "Owner",
    icon: <Crown className="h-3 w-3" />,
    color: "text-amber-700 bg-amber-50 ring-1 ring-amber-200",
  },
  editor: {
    label: "Editor",
    icon: <Pencil className="h-3 w-3" />,
    color: "text-sky-700 bg-sky-50 ring-1 ring-sky-200",
  },
  viewer: {
    label: "Viewer",
    icon: <Eye className="h-3 w-3" />,
    color: "text-muted-foreground bg-secondary ring-1 ring-border",
  },
};

function RoleBadge({ role }: { role: BoardMemberRole }) {
  const meta = ROLE_META[role];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${meta.color}`}>
      {meta.icon}
      {meta.label}
    </span>
  );
}

function RoleSelector({
  current,
  memberId,
  onChange,
}: {
  current: BoardMemberRole;
  memberId: number;
  onChange: (memberId: number, role: BoardMemberRole) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSelect = async (role: BoardMemberRole) => {
    setLoading(true);
    setOpen(false);
    await onChange(memberId, role).finally(() => setLoading(false));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-secondary disabled:opacity-50"
      >
        <RoleBadge role={current} />
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </button>
      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            aria-label="Close role menu"
          />
          <div className="absolute right-0 top-full z-20 mt-1 w-32 rounded-xl border border-border bg-card py-1 shadow-lg">
            {(["editor", "viewer"] as BoardMemberRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSelect(r)}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-secondary"
              >
                <RoleBadge role={r} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function MemberList({
  members,
  currentUserRole,
  onRemove,
  onRoleChange,
}: MemberListProps) {
  const [removingId, setRemovingId] = useState<number | null>(null);

  const canManage = currentUserRole === "owner";

  const handleRemove = async (memberId: number) => {
    setRemovingId(memberId);
    await onRemove(memberId).finally(() => setRemovingId(null));
  };

  if (members.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-muted-foreground">
        No members yet. Invite someone to collaborate!
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {members.map((member) => {
        const activity = member.activity;
        const isRemoving = removingId === member.id;

        return (
          <li
            key={member.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-card/50 px-3 py-2.5 transition hover:bg-card"
          >
            <CollaboratorAvatar
              name={member.name ?? member.email}
              email={member.email}
              avatarUrl={member.avatarUrl}
              role={member.role}
              isOnline={member.isOnline}
              activity={activity}
              size="md"
            />

            <div className="flex flex-1 flex-col min-w-0">
              <span className="text-sm font-medium text-foreground leading-tight truncate">
                {member.name ?? member.email}
              </span>
              <span className="text-xs text-muted-foreground truncate">{member.email}</span>
              <PresenceBadge isOnline={member.isOnline} activity={activity} showActivity />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {member.role === "owner" ? (
                <RoleBadge role="owner" />
              ) : canManage ? (
                <RoleSelector
                  current={member.role}
                  memberId={member.id}
                  onChange={onRoleChange}
                />
              ) : (
                <RoleBadge role={member.role} />
              )}

              {canManage && member.role !== "owner" && (
                <button
                  type="button"
                  onClick={() => handleRemove(member.id)}
                  disabled={isRemoving}
                  className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                  aria-label={`Remove ${member.name ?? member.email}`}
                >
                  {isRemoving ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-red-500" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
