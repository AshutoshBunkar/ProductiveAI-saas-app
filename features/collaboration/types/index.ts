// ─── Collaboration Domain Types ───────────────────────────────────────────────
// Client-side representation of DB collaboration entities.
// These mirror the Drizzle schema types but are safe to use in components.

export type BoardMemberRole = "owner" | "editor" | "viewer";
export type InviteStatus = "pending" | "accepted" | "expired";

// ─── Board Member ─────────────────────────────────────────────────────────────

export interface BoardMember {
  clerkId: string | null;
  id: number;
  boardId: number;
  userId: number | null;
  email: string;
  role: BoardMemberRole;
  invitedBy: number | null;
  createdAt: string;
  /** Denormalized from the users table for display purposes */
  name?: string | null;
  avatarUrl?: string | null;
  /** Whether this member is currently online (derived from Liveblocks presence) */
  isOnline?: boolean;
}

// ─── Collaboration Invite ─────────────────────────────────────────────────────

export interface CollaborationInvite {
  id: number;
  boardId: number;
  email: string;
  token: string;
  role: Exclude<BoardMemberRole, "owner">;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

// ─── Activity Record ──────────────────────────────────────────────────────────

export interface ActivityRecord {
  id: number;
  boardId: number;
  userId: number | null;
  action: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  /** Denormalized user display info */
  actorName?: string | null;
  actorAvatarUrl?: string | null;
}

// ─── Invite Payload ───────────────────────────────────────────────────────────

export interface InviteUserPayload {
  email: string;
  role: "editor" | "viewer";
}

// ─── Permission helpers ───────────────────────────────────────────────────────

export type BoardAction =
  | "create_task"
  | "edit_task"
  | "delete_task"
  | "move_task"
  | "create_column"
  | "edit_column"
  | "delete_column"
  | "invite_member"
  | "remove_member"
  | "change_role"
  | "delete_board"
  | "rename_board";

/** Role-based permission matrix */
export const ROLE_PERMISSIONS: Record<BoardMemberRole, BoardAction[]> = {
  owner: [
    "create_task", "edit_task", "delete_task", "move_task",
    "create_column", "edit_column", "delete_column",
    "invite_member", "remove_member", "change_role",
    "delete_board", "rename_board",
  ],
  editor: [
    "create_task", "edit_task", "delete_task", "move_task",
    "create_column", "edit_column", "delete_column",
    "invite_member",
  ],
  viewer: [],
};

export function canPerform(role: BoardMemberRole, action: BoardAction): boolean {
  return ROLE_PERMISSIONS[role].includes(action);
}
