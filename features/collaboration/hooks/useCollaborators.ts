"use client";

// ─── useCollaborators ─────────────────────────────────────────────────────────
// Merges live Liveblocks presence (online users) with DB board members.
// Returns a unified list with isOnline flag, role, and display info.

import { useState, useEffect } from "react";
import { useOthers, useSelf } from "../liveblocks/config";
import { fetchBoardMembers } from "../services/collaborationService";
import type { BoardMember } from "../types";

export interface CollaboratorDisplay extends BoardMember {
  isOnline: boolean;
  connectionId?: number;
}

export function useCollaborators(boardId: number | null) {
  const [members, setMembers] = useState<BoardMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const others = useOthers();
  const self = useSelf();

  // Load DB members when board changes
  useEffect(() => {
    if (!boardId) return;
    setIsLoading(true);
    fetchBoardMembers(boardId)
      .then((data) => {
        setMembers(data);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setIsLoading(false));
  }, [boardId]);

  // Merge live presence with DB records
  const collaborators: CollaboratorDisplay[] = members.map((member) => {
    const liveUser = others.find(
      (o) => o.presence.userId === String(member.userId) || o.presence.email === member.email
    );
    const isSelf =
      self?.presence.userId === String(member.userId) ||
      self?.presence.email === member.email;

    return {
      ...member,
      isOnline: !!liveUser || isSelf,
      connectionId: liveUser?.connectionId,
    };
  });

  // Online users from Liveblocks not yet in DB (just joined)
  const onlineEmails = new Set(members.map((m) => m.email));
  const unknownOnline = others
    .filter((o) => !onlineEmails.has(o.presence.email))
    .map((o): CollaboratorDisplay => ({
      id: -o.connectionId,
      boardId: boardId ?? 0,
      userId: null,
      email: o.presence.email,
      role: "viewer",
      invitedBy: null,
      createdAt: new Date().toISOString(),
      name: o.presence.name,
      avatarUrl: o.presence.avatarUrl,
      isOnline: true,
      connectionId: o.connectionId,
    }));

  const allCollaborators = [...collaborators, ...unknownOnline];
  const onlineCount = allCollaborators.filter((c) => c.isOnline).length;

  const refetch = () => {
    if (!boardId) return;
    fetchBoardMembers(boardId).then(setMembers).catch(() => {});
  };

  return { collaborators: allCollaborators, onlineCount, isLoading, error, refetch };
}
