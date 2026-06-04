// ─── Liveblocks Core Type Definitions ────────────────────────────────────────
// These types define the shape of real-time data for all collaboration rooms.
// Reusable across: Kanban, Notes, Whiteboard, Calendar, Pages.

// ─── Activity Status ──────────────────────────────────────────────────────────
// Describes what a user is currently doing in the room.
// Extensible: add new activity types as modules grow.

export type ActivityStatus =
  | { type: "viewing" }
  | { type: "editing_task"; taskId: number }
  | { type: "commenting"; taskId: number }
  | { type: "dragging_task"; taskId: number }
  | { type: "editing_note"; blockId?: string }       // Notes module (future)
  | { type: "drawing"; tool?: string }               // Whiteboard module (future)
  | { type: "viewing_date"; date: string }           // Calendar module (future)
  | { type: "idle" };

// ─── Presence ─────────────────────────────────────────────────────────────────
// Broadcast by every connected user. Ephemeral — lost on disconnect.
// Updated in real-time as the user moves, edits, or switches focus.

export type Presence = {
  /** Clerk user ID — stable cross-session identifier */
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  /** Current activity in the room */
  activity: ActivityStatus;
  /**
   * Cursor position for live-cursor tracking.
   * Set to null until the Whiteboard module activates it.
   */
  cursor: { x: number; y: number } | null;
  /** Unix ms — used to derive "last active N seconds ago" labels */
  lastSeen: number;
};

// ─── Storage ──────────────────────────────────────────────────────────────────
// Persistent synced state stored inside the Liveblocks room.
// Kanban state lives in PostgreSQL — Storage is empty here.
// Whiteboard will populate this with canvas elements.

export type Storage = {
  // Reserved for future modules:
  // canvas?: LiveMap<string, WhiteboardElement>; // Whiteboard
  // pageBlocks?: LiveList<PageBlock>;            // Pages
  [key: string]: never;
};

// ─── UserMeta ─────────────────────────────────────────────────────────────────
// Static info attached to each connection by the auth endpoint.
// Visible to all room members via `other.info`.

export type UserMeta = {
  /** Clerk user ID */
  id: string;
  info: {
    name: string;
    email: string;
    avatarUrl: string | null;
  };
};

// ─── RoomEvent ────────────────────────────────────────────────────────────────
// Broadcast-only events (fire-and-forget). Not persisted.
// Use for lightweight notifications that don't need Storage.

export type RoomEvent =
  | { type: "TASK_UPDATED"; taskId: number; columnId: number }
  | { type: "TASK_MOVED"; taskId: number; fromColumnId: number; toColumnId: number }
  | { type: "COLUMN_REORDERED"; boardId: number }
  | { type: "BOARD_RENAMED"; name: string }
  | { type: "MEMBER_INVITED"; email: string }
  | { type: "MEMBER_REMOVED"; userId: string };

// ─── Helper: derive display label from ActivityStatus ─────────────────────────

export function getActivityLabel(activity: ActivityStatus): string {
  switch (activity.type) {
    case "viewing":
      return "Viewing board";
    case "editing_task":
      return "Editing a task";
    case "commenting":
      return "Commenting";
    case "dragging_task":
      return "Moving a task";
    case "editing_note":
      return "Editing note";
    case "drawing":
      return "Drawing";
    case "viewing_date":
      return `Viewing ${activity.date}`;
    case "idle":
      return "Idle";
    default:
      return "Online";
  }
}
