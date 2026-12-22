"use client";

// ─── CollaborationPanel ───────────────────────────────────────────────────────
// Full slide-over panel for board collaboration management.
// Shows: board info, live member list, invite form.

import { ActivityDots } from "@/app/components/Loading";
import { useBroadcastEvent } from "../liveblocks/config";
import { useEffect, useRef, useState } from "react";
import { X, Users, Info } from "lucide-react";
import { useCollaborators } from "../hooks/useCollaborators";
import { useBoardPermission } from "../hooks/useBoardPermission";
import { updateMemberRole, removeBoardMember } from "../services/collaborationService";
import MemberList from "./MemberList";
import InviteUserForm from "./InviteUserForm";
import type { BoardMemberRole } from "../types";

interface CollaborationPanelProps {
  boardId: number;
  boardName: string;
  boardColor: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function CollaborationPanel({
  boardId,
  boardName,
  boardColor,
  isOpen,
  onClose,
}: CollaborationPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { collaborators, onlineCount, isLoading, error, refetch } = useCollaborators(boardId);
  const { role: myRole, isOwner, isEditor } = useBoardPermission(boardId);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Trap scroll
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const broadcast = useBroadcastEvent();
  const [failure, setFailure] = useState("");
  async function change(action: () => Promise<unknown>) {
    setFailure("");
    try {
      await action();
      refetch();
      broadcast({ type: "MEMBERS_CHANGED" });
    } catch {
      setFailure("Could not change board access. Refresh members and try again.");
    }
  }
  const handleRoleChange = (memberId: number, role: BoardMemberRole) =>
    change(() => updateMemberRole(boardId, memberId, role));
  const handleRemove = async (memberId: number) => {
    if (confirm("Remove the direct board role? Workspace members will regain default editor access.")) await change(() => removeBoardMember(boardId, memberId));
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Collaboration settings"
        className="fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col rounded-l-[28px] border-l border-border bg-card shadow-2xl animate-in slide-in-from-right duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="workspace-heading">Collaboration</h2>
              <p className="text-xs text-muted-foreground">Manage board access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          {/* Board Info */}
          <section aria-labelledby="board-info-heading">
            <h3 id="board-info-heading" className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Info className="h-3 w-3" />
              Board
            </h3>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
              <span
                className="h-4 w-4 shrink-0 rounded-full shadow-sm"
                style={{ backgroundColor: boardColor }}
                aria-hidden
              />
              <span className="text-sm font-semibold text-foreground">{boardName}</span>
              <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                {onlineCount} online
              </span>
            </div>
          </section>

          <p className="text-sm text-muted-foreground">Team boards are editable by workspace members by default. Direct roles below override that access. Remove a teammate in Workspace settings to revoke team access.</p>
          {/* Members */}
          <section aria-labelledby="members-heading">
            <h3 id="members-heading" className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Users className="h-3 w-3" />
              Members
              <span className="ml-1 rounded-full bg-secondary px-1.5 py-0.5 text-xs font-bold text-muted-foreground">
                {collaborators.length}
              </span>
            </h3>
            {(failure || error) && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{failure || error}
              <button onClick={() => {setFailure(""); refetch();}} className="ml-2 underline">Refresh members</button>
            </p>}
            {isLoading ? (
              <div role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <ActivityDots />
                Loading members…
              </div>
            ) : (
              <MemberList
                members={collaborators}
                currentUserRole={myRole}
                onRemove={handleRemove}
                onRoleChange={handleRoleChange}
              />
            )}
          </section>

          {/* Invite — only editors and owners can invite */}
          {(isOwner || isEditor) && (
            <section aria-labelledby="invite-heading">
              <h3 id="invite-heading" className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Invite
              </h3>
              <InviteUserForm boardId={boardId} onInvited={refetch} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
