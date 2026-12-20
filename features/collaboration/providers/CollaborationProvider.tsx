"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { RoomProvider } from "../liveblocks/config";
import BoardSync from "./BoardSync";

export default function CollaborationProvider({ boardId, children }: {
  boardId: number; children: React.ReactNode;
}) {
  const [enteredAt] = useState(Date.now);
  const { user } = useUser();
  if (!user) return <p className="p-4">Connecting to your workspace…</p>;
  return (
    <RoomProvider key={user.id + ":" + boardId} id={"board_" + boardId}
      initialPresence={{activity: {type: "viewing"}, cursor: null, lastSeen: enteredAt}}
      initialStorage={{}}>
      <BoardSync boardId={boardId} />
      {children}
    </RoomProvider>
  );
}
