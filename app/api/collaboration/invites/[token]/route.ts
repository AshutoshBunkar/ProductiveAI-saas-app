// ─── Invite Accept Route ──────────────────────────────────────────────────────
// POST /api/collaboration/invites/[token]
// Validates the token, marks it accepted, and adds the user as a board member.

import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, boards, workspaceMembers, collaborationInvites, boardMembers } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);

  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { token } = await params;

  // Look up the invite
  const [invite] = await db
    .select()
    .from(collaborationInvites)
    .where(eq(collaborationInvites.token, token))
    .limit(1);

  if (!invite) return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  if (invite.status !== "pending") {
    return NextResponse.json(
      { error: `Invite is already ${invite.status}` },
      { status: 409 }
    );
  }
  if (new Date(invite.expiresAt) < new Date()) {
    // Mark as expired
    await db
      .update(collaborationInvites)
      .set({ status: "expired" })
      .where(eq(collaborationInvites.id, invite.id));
    return NextResponse.json({ error: "Invite has expired" }, { status: 410 });
  }

  const profile = await currentUser();
  if (!profile?.emailAddresses.some(address =>
    address.verification?.status === "verified" && address.emailAddress.toLowerCase() === invite.email.toLowerCase()
  )) {
    return NextResponse.json(
      { error: "This invite was sent to a different email address" },
      { status: 403 }
    );
  }

  const board = await db.query.boards.findFirst({ where: eq(boards.id, invite.boardId) });
  if (!board) return NextResponse.json({ error: "Board not found" }, { status: 404 });
  if (board.workspaceId !== null && !await db.query.workspaceMembers.findFirst({
    where: and(eq(workspaceMembers.userId, dbUser.id), eq(workspaceMembers.workspaceId, board.workspaceId)),
  })) return NextResponse.json({ error: "Join the board's workspace first" }, { status: 403 });

  // Add to board_members (upsert-style: ignore if already exists)
  const [existing] = await db
    .select()
    .from(boardMembers)
    .where(
      and(
        eq(boardMembers.boardId, invite.boardId),
        eq(boardMembers.userId, dbUser.id)
      )
    )
    .limit(1);

  if (!existing) {
    await db.insert(boardMembers).values({
      boardId: invite.boardId,
      userId: dbUser.id,
      email: invite.email.toLowerCase(),
      role: invite.role,
    });
  }

  // Mark invite as accepted
  await db
    .update(collaborationInvites)
    .set({ status: "accepted" })
    .where(eq(collaborationInvites.id, invite.id));

  return NextResponse.json({ success: true, boardId: invite.boardId, workspaceId: board.workspaceId });
}
