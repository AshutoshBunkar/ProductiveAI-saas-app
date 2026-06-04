// ─── Board Members Route ──────────────────────────────────────────────────────
// GET  /api/collaboration/boards/[boardId]/members  → list members
// POST /api/collaboration/boards/[boardId]/members  → invite by email

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, boards, boardMembers, collaborationInvites } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getDbUser(clerkId: string) {
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkId)).limit(1);
  return user ?? null;
}

async function checkBoardAccess(boardId: number, dbUserId: number, dbUserEmail: string) {
  // Check ownership
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) return { board: null, member: null, isOwner: false, isMember: false };

  if (board.userId === dbUserId) return { board, member: null, isOwner: true, isMember: true };

  // Check membership
  const [member] = await db
    .select()
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.email, dbUserEmail)))
    .limit(1);

  return { board, member: member ?? null, isOwner: false, isMember: !!member };
}

// ─── GET — List Members ───────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await getDbUser(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr } = await params;
  const boardId = parseInt(boardIdStr, 10);
  if (isNaN(boardId)) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const { isMember, isOwner } = await checkBoardAccess(boardId, dbUser.id, dbUser.email);
  if (!isMember && !isOwner) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  // Get all members, joining user info for display
  const members = await db
    .select({
      id: boardMembers.id,
      boardId: boardMembers.boardId,
      userId: boardMembers.userId,
      email: boardMembers.email,
      role: boardMembers.role,
      invitedBy: boardMembers.invitedBy,
      createdAt: boardMembers.createdAt,
      name: users.name,
      avatarUrl: users.imageUrl,
    })
    .from(boardMembers)
    .leftJoin(users, eq(boardMembers.userId, users.id))
    .where(eq(boardMembers.boardId, boardId));

  return NextResponse.json(members);
}

// ─── POST — Invite Member ─────────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await getDbUser(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr } = await params;
  const boardId = parseInt(boardIdStr, 10);
  if (isNaN(boardId)) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const { isOwner, isMember, member } = await checkBoardAccess(boardId, dbUser.id, dbUser.email);
  if (!isOwner && !isMember) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  // Only owners and editors can invite
  if (!isOwner && member?.role === "viewer") {
    return NextResponse.json({ error: "Viewers cannot invite members" }, { status: 403 });
  }

  const body = await req.json();
  const { email, role = "editor" } = body as { email: string; role?: "editor" | "viewer" };

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  // Check if already a member
  const [existing] = await db
    .select()
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.email, email)))
    .limit(1);

  if (existing) {
    return NextResponse.json({ error: "User is already a member of this board" }, { status: 409 });
  }

  // Generate invite token
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const [invite] = await db
    .insert(collaborationInvites)
    .values({ boardId, email, token, role, status: "pending", expiresAt })
    .returning();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteLink = `${appUrl}/invite/${token}`;

  return NextResponse.json({ invite, inviteLink }, { status: 201 });
}
