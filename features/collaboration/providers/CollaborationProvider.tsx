"use client";

// ─── CollaborationProvider ────────────────────────────────────────────────────
// Generic RoomProvider wrapper. Pass any roomId to use in any module:
//   Kanban:     getRoomId("board", boardId)
//   Notes:      getRoomId("note", noteId)
//   Whiteboard: getRoomId("whiteboard", id)

import { useUser } from "@clerk/nextjs";
import { RoomProvider } from "../liveblocks/config";
import type { Presence } from "../liveblocks/types";

interface CollaborationProviderProps {
  roomId: string;
  children: React.ReactNode;
}

function buildInitialPresence(
  userId: string,
  name: string,
  email: string,
  avatarUrl: string | null
): Presence {
  return {
    userId,
    name,
    email,
    avatarUrl,
    activity: { type: "viewing" },
    cursor: null,
    lastSeen: Date.now(),
  };
}

export default function CollaborationProvider({
  roomId,
  children,
}: CollaborationProviderProps) {
  const { user } = useUser();

  if (!user) return <>{children}</>;

  const initialPresence = buildInitialPresence(
    user.id,
    user.fullName ?? user.firstName ?? "Anonymous",
    user.primaryEmailAddress?.emailAddress ?? "",
    user.imageUrl ?? null
  );

  return (
    <RoomProvider
      id={roomId}
      initialPresence={initialPresence}
      initialStorage={{}}
    >
      {children}
    </RoomProvider>
  );
}
