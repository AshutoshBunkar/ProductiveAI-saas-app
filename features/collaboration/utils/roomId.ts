// ─── Room ID Utilities ────────────────────────────────────────────────────────
// Central place for room ID construction. Import this everywhere instead of
// hand-crafting strings so that naming stays consistent across modules.

export type RoomEntityType =
  | "board"
  | "note"
  | "whiteboard"
  | "calendar"
  | "space";

/**
 * Returns the canonical Liveblocks room ID for a given entity.
 *
 * @example
 * getRoomId("board", 42)      // → "board_42"
 * getRoomId("whiteboard", 7)  // → "whiteboard_7"
 * getRoomId("note", "abc")    // → "note_abc"
 */
export function getRoomId(type: RoomEntityType, id: number | string): string {
  return `${type}_${id}`;
}

/**
 * Returns the canonical Liveblocks thread ID for a board task.
 * Thread IDs live inside a room and must be unique per room.
 *
 * @example
 * getTaskThreadId(123) // → "task_123"
 */
export function getTaskThreadId(taskId: number | string): string {
  return `task_${taskId}`;
}

/**
 * Parse a room ID back into its entity type and numeric/string ID.
 *
 * @example
 * parseRoomId("board_42") // → { type: "board", id: "42" }
 */
export function parseRoomId(roomId: string): { type: RoomEntityType; id: string } | null {
  const idx = roomId.indexOf("_");
  if (idx === -1) return null;
  const type = roomId.slice(0, idx) as RoomEntityType;
  const id = roomId.slice(idx + 1);
  return { type, id };
}
