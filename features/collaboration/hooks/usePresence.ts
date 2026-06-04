"use client";

// ─── usePresence ──────────────────────────────────────────────────────────────
// Typed wrapper around Liveblocks presence hooks.
// Provides self-presence updates and a snapshot of all online users.

import { useCallback } from "react";
import { useMyPresence, useUpdateMyPresence, useSelf, useOthers } from "../liveblocks/config";
import type { ActivityStatus } from "../liveblocks/types";

export function usePresence() {
  const [myPresence] = useMyPresence();
  const updateMyPresence = useUpdateMyPresence();
  const self = useSelf();
  const others = useOthers();

  /** Update what this user is currently doing */
  const setActivity = useCallback(
    (activity: ActivityStatus) => {
      updateMyPresence({ activity, lastSeen: Date.now() });
    },
    [updateMyPresence]
  );

  /** Update cursor position (for Whiteboard module) */
  const setCursor = useCallback(
    (cursor: { x: number; y: number } | null) => {
      updateMyPresence({ cursor });
    },
    [updateMyPresence]
  );

  /** Convenience: mark user as viewing the board */
  const setViewing = useCallback(() => setActivity({ type: "viewing" }), [setActivity]);

  /** Convenience: mark user as editing a specific task */
  const setEditingTask = useCallback(
    (taskId: number) => setActivity({ type: "editing_task", taskId }),
    [setActivity]
  );

  /** Convenience: mark user as commenting on a task */
  const setCommenting = useCallback(
    (taskId: number) => setActivity({ type: "commenting", taskId }),
    [setActivity]
  );

  /** Convenience: mark user as dragging a task */
  const setDraggingTask = useCallback(
    (taskId: number) => setActivity({ type: "dragging_task", taskId }),
    [setActivity]
  );

  /** Clear activity back to idle */
  const clearActivity = useCallback(() => setActivity({ type: "idle" }), [setActivity]);

  return {
    myPresence,
    self,
    others,
    setActivity,
    setCursor,
    setViewing,
    setEditingTask,
    setCommenting,
    setDraggingTask,
    clearActivity,
  };
}
