"use client";

import { useState, useEffect } from "react";
import { useOthers, useSelf, useStatus, useEventListener } from "../liveblocks/config";
import { fetchBoardMembers } from "../services/collaborationService";
import type { BoardMember } from "../types";
import type { ActivityStatus } from "../liveblocks/types";

export interface CollaboratorDisplay extends BoardMember {
  isOnline: boolean;
  activity?: ActivityStatus;
}

export function useCollaborators(boardId: number) {
  const [members, setMembers] = useState<BoardMember[]>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const others = useOthers();
  const self = useSelf();
  const connected = useStatus() === "connected";
  const identities = [...new Set(others.map(other => other.id))].sort().join(",");
  const refetch = () => refresh(value => value + 1);
  useEventListener(({event}) => {
    if (event.type === "MEMBERS_CHANGED") refetch();
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchBoardMembers(boardId, controller.signal).then(rows => {
      if (!controller.signal.aborted) {
        setMembers(rows);
        setError("");
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load board members.");
    });
    return () => controller.abort();
  }, [boardId, identities, revision]);

  const collaborators: CollaboratorDisplay[] = (members ?? []).map(member => {
    const user = self?.id === member.clerkId ? self : others.find(o => o.id === member.clerkId);
    return { ...member, isOnline: connected && !!user, activity: connected ? user?.presence.activity : undefined };
  });
  const onlineCount = collaborators.filter(c => c.isOnline).length;
  return { collaborators, onlineCount, isLoading: !members && !error, error, refetch };
}
