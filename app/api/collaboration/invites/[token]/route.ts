// ─── Invite Accept Route ──────────────────────────────────────────────────────
// POST /api/collaboration/invites/[token]
// Validates the token, marks it accepted, and adds the user as a board member.

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, collaborationInvites, boardMembers } from "@/db/schema";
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

  // Verify the accepting user's email matches (or allow any authenticated user for open invites)
  if (invite.email !== dbUser.email) {
    return NextResponse.json(
      { error: "This invite was sent to a different email address" },
      { status: 403 }
    );
  }

  // Add to board_members (upsert-style: ignore if already exists)
  const [existing] = await db
    .select()
    .from(boardMembers)
    .where(
      and(
        eq(boardMembers.boardId, invite.boardId),
        eq(boardMembers.email, dbUser.email)
      )
    )
    .limit(1);

  if (!existing) {
    await db.insert(boardMembers).values({
      boardId: invite.boardId,
      userId: dbUser.id,
      email: dbUser.email,
      role: invite.role,
    });
  }

  // Mark invite as accepted
  await db
    .update(collaborationInvites)
    .set({ status: "accepted" })
    .where(eq(collaborationInvites.id, invite.id));

  return NextResponse.json({ success: true, boardId: invite.boardId });
}
