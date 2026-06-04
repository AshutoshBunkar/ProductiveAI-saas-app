// ─── Liveblocks Auth Route ────────────────────────────────────────────────────
// Exchanges a Clerk session for a signed Liveblocks access token.
// Validates that the requesting user is a member of the requested room.

import { Liveblocks } from "@liveblocks/node";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, boardMembers } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { parseRoomId } from "@/features/collaboration/utils/roomId";

const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY!,
});

export async function POST(req: NextRequest) {
  // 1. Authenticate with Clerk
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Get Clerk user profile
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return NextResponse.json({ error: "User not found" }, { status: 401 });
  }

  // 3. Look up the DB user record
  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);

  if (!dbUser) {
    return NextResponse.json({ error: "User not registered" }, { status: 401 });
  }

  // 4. Parse the requested room ID
  const body = await req.json().catch(() => ({}));
  const roomId: string | undefined = body?.room;

  if (!roomId) {
    return NextResponse.json({ error: "Room ID required" }, { status: 400 });
  }

  const parsed = parseRoomId(roomId);

  // 5. Validate board access (for board rooms)
  if (parsed?.type === "board") {
    const boardId = parseInt(parsed.id, 10);
    if (!isNaN(boardId)) {
      // Check if user is owner (userId matches board.userId) OR is a member
      const [membership] = await db
        .select()
        .from(boardMembers)
        .where(
          and(
            eq(boardMembers.boardId, boardId),
            eq(boardMembers.email, dbUser.email)
          )
        )
        .limit(1);

      // Also allow board owners — they may not have a membership row yet
      const { boards } = await import("@/db/schema");
      const [board] = await db
        .select({ userId: boards.userId })
        .from(boards)
        .where(eq(boards.id, boardId))
        .limit(1);

      const isOwner = board?.userId === dbUser.id;
      const isMember = !!membership;

      if (!isOwner && !isMember) {
        return NextResponse.json({ error: "Access denied to this board" }, { status: 403 });
      }
    }
  }

  // 6. Issue a Liveblocks token
  const name =
    clerkUser.fullName ??
    ([clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || "Anonymous");

  const session = liveblocks.prepareSession(clerkId, {
    userInfo: {
      name,
      email: dbUser.email,
      avatarUrl: clerkUser.imageUrl ?? null,
    },
  });

  // Grant full access to the requested room
  session.allow(roomId, session.FULL_ACCESS);

  const { status, body: tokenBody } = await session.authorize();
  return new NextResponse(tokenBody, { status });
}
