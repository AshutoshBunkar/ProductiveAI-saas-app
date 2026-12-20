"use client";

import { useBoardStore } from "../../tasks/store/useBoardStore";
import { canPerform, ROLE_PERMISSIONS, type BoardAction } from "../types";

export function useBoardPermission(boardId: number | null) {
  const permission = useBoardStore(state => state.boards.find(b => b.id === boardId)?.role);
  const role = permission ?? "viewer";
  return {
    role, isLoading: !permission, isOwner: role === "owner", isViewer: role === "viewer",
    isEditor: role !== "viewer", allowedActions: ROLE_PERMISSIONS[role],
    can: (action: BoardAction) => canPerform(role, action),
  };
}
