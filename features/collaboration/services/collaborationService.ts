// ─── Collaboration Service ────────────────────────────────────────────────────
// All HTTP calls for board members, invites, and activity.

import type { BoardMember, CollaborationInvite, InviteUserPayload, BoardMemberRole } from "../types";

const base = (boardId: number) => `/api/collaboration/boards/${boardId}`;

// ─── Members ──────────────────────────────────────────────────────────────────

export async function fetchBoardMembers(boardId: number, signal?: AbortSignal): Promise<BoardMember[]> {
  const res = await fetch(`${base(boardId)}/members`, {signal, cache:"no-store"});
  if (!res.ok) throw new Error("Failed to fetch board members");
  return res.json();
}

export async function inviteUserToBoard(
  boardId: number,
  payload: InviteUserPayload
): Promise<{ invite: CollaborationInvite; inviteLink: string }> {
  const res = await fetch(`${base(boardId)}/members`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Failed to create invitation");
  }
  return res.json();
}

export async function updateMemberRole(
  boardId: number,
  memberId: number,
  role: BoardMemberRole
): Promise<BoardMember> {
  const res = await fetch(`${base(boardId)}/members/${memberId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  if (!res.ok) throw new Error("Failed to update member role");
  return res.json();
}

export async function removeBoardMember(boardId: number, memberId: number): Promise<void> {
  const res = await fetch(`${base(boardId)}/members/${memberId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to remove member");
}

// ─── Invites ──────────────────────────────────────────────────────────────────

export async function acceptInvite(token: string): Promise<{ boardId: number; workspaceId: number | null }> {
  const res = await fetch(`/api/collaboration/invites/${encodeURIComponent(token)}`, { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to accept invite");
  return data;
}
