"use client";

// ─── useBoardPermission ───────────────────────────────────────────────────────
// Returns the current user's role on the active board and a `can()` helper.
// Falls back to "viewer" if the user is not a member.

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { fetchBoardMembers } from "../services/collaborationService";
import { canPerform, ROLE_PERMISSIONS } from "../types";
import type { BoardMemberRole, BoardAction } from "../types";

export function useBoardPermission(boardId: number | null) {
  const { user } = useUser();
  const [role, setRole] = useState<BoardMemberRole>("viewer");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!boardId || !user) {
      setIsLoading(false);
      return;
    }
    fetchBoardMembers(boardId)
      .then((members) => {
        const me = members.find(
          (m) =>
            m.email === user.primaryEmailAddress?.emailAddress ||
            String(m.userId) === user.id
        );
        setRole(me?.role ?? "viewer");
      })
      .catch(() => setRole("viewer"))
      .finally(() => setIsLoading(false));
  }, [boardId, user]);

  /** Check if the current user can perform a specific action */
  const can = (action: BoardAction): boolean => canPerform(role, action);

  /** All actions the current user is allowed to perform */
  const allowedActions = ROLE_PERMISSIONS[role];

  const isOwner = role === "owner";
  const isEditor = role === "editor" || role === "owner";
  const isViewer = role === "viewer";

  return { role, can, allowedActions, isOwner, isEditor, isViewer, isLoading };
}
