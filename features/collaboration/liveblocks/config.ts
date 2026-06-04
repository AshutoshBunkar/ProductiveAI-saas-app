// ─── Liveblocks Client Configuration ─────────────────────────────────────────
// Creates the typed Liveblocks client and React context hooks.
// Import typed hooks from this file everywhere in the app.

import { createClient } from "@liveblocks/client";
import { createRoomContext } from "@liveblocks/react";
import type { Presence, Storage, UserMeta, RoomEvent } from "./types";

// ─── Client ───────────────────────────────────────────────────────────────────

const client = createClient({
  /**
   * Authentication endpoint. The server exchanges the Clerk session
   * for a signed Liveblocks token scoped to the requested room.
   */
  authEndpoint: "/api/liveblocks-auth",

  /**
   * Throttle presence updates to reduce network noise.
   * 80ms is the sweet spot between smooth UX and bandwidth.
   */
  throttle: 80,
});

// ─── Typed Room Context ───────────────────────────────────────────────────────
// All hooks are fully typed against our Presence/Storage/UserMeta/RoomEvent.

const {
  RoomProvider,
  useRoom,
  useMyPresence,
  useUpdateMyPresence,
  useSelf,
  useOthers,
  useOthersMapped,
  useOthersListener,
  useBroadcastEvent,
  useEventListener,
  useStatus,
  useThreads,
  useCreateThread,
  useCreateComment,
  useEditComment,
  useDeleteComment,
} = createRoomContext<Presence, Storage, UserMeta, RoomEvent>(client);

export {
  RoomProvider,
  useRoom,
  useMyPresence,
  useUpdateMyPresence,
  useSelf,
  useOthers,
  useOthersMapped,
  useOthersListener,
  useBroadcastEvent,
  useEventListener,
  useStatus,
  useThreads,
  useCreateThread,
  useCreateComment,
  useEditComment,
  useDeleteComment,
};

export type { Presence, Storage, UserMeta, RoomEvent };
