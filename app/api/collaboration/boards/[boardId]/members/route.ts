import { actorFor, boardRole } from "@/db/access";
// ─── Board Members Route ──────────────────────────────────────────────────────
// GET  /api/collaboration/boards/[boardId]/members  → list members
// POST /api/collaboration/boards/[boardId]/members  → invite by email

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, boardMembers, collaborationInvites } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

// ─── Helpers ──────────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await actorFor(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr } = await params;
  const boardId = Number(boardIdStr);
  if (isNaN(boardId)) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const role = await boardRole(dbUser, boardId);
  if (!role) return NextResponse.json({ error: "Access denied" }, { status: 403 });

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

  return NextResponse.json(members, { headers: { "X-Board-Role": role } });
}

// ─── POST — Invite Member ─────────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await actorFor(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr } = await params;
  const boardId = Number(boardIdStr);
  if (isNaN(boardId)) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const caller = await boardRole(dbUser, boardId);
  if (caller !== "owner" && caller !== "editor") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }
  const body = await req.json();
  if (body.role !== undefined && !["editor", "viewer"].includes(body.role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  const { email, role = "editor" } = body as { email: string; role?: "editor" | "viewer" };

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
