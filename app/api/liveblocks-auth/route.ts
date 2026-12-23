import { reserve } from "@/features/usage";
import { actorFor, boardRole } from "@/db/access";
// ─── Liveblocks Auth Route ────────────────────────────────────────────────────
// Exchanges a Clerk session for a signed Liveblocks access token.
// Validates that the requesting user is a member of the requested room.

import { Liveblocks } from "@liveblocks/node";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";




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
  const dbUser = await actorFor(clerkId);

  if (!dbUser) {
    return NextResponse.json({ error: "User not registered" }, { status: 401 });
  }

  // 4. Parse the requested room ID
  const body = await req.json().catch(() => ({}));
  const roomId: string | undefined = body?.room;

  if (!roomId) {
    return NextResponse.json({ error: "Room ID required" }, { status: 400 });
  }

  if (typeof roomId !== "string" || !/^board_[1-9]\d{0,9}$/.test(roomId)) {
    return NextResponse.json({ error: "Invalid board room" }, { status: 400 });
  }
  const role = await boardRole(dbUser, Number(roomId.slice(6)));
  if (!role) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  const denial = await reserve("liveblocks");
  if (denial) return denial.response();

  // 6. Issue a Liveblocks token
  const name =
    clerkUser.fullName ??
    ([clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || "Anonymous");

  try {
    const liveblocks = new Liveblocks({secret: process.env.LIVEBLOCKS_SECRET_KEY ?? ""});
    const session = liveblocks.prepareSession(clerkId, {
      userInfo: {
        name,
        email: dbUser.email,
        avatarUrl: clerkUser.imageUrl ?? null,
      },
    });

    session.allow(roomId, role === "viewer" ? session.READ_ACCESS : session.FULL_ACCESS);

    const { status, body: tokenBody } = await session.authorize();
    return new NextResponse(tokenBody, { status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({error:"Live collaboration is unavailable."}, {status:503});
  }
}
