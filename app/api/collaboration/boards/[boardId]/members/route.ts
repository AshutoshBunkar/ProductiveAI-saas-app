import { actorFor, boardRole } from "@/db/access";
// ─── Board Members Route ──────────────────────────────────────────────────────
// GET  /api/collaboration/boards/[boardId]/members  → list members
// POST /api/collaboration/boards/[boardId]/members  → invite by email

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { boards, users, workspaceMembers, boardMembers, collaborationInvites } from "@/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";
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
  if (!/^[1-9]\d{0,9}$/.test(boardIdStr) || boardId > 2147483647) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const role = await boardRole(dbUser, boardId);
  if (!role) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  // Board ownership lives on boards, independently of the membership table.
  const [owner] = await db.select({
    userId: users.id, clerkId: users.clerkId, name: users.name, email: users.email,
    avatarUrl: users.imageUrl, createdAt: boards.createdAt,
  }).from(boards).innerJoin(users, eq(boards.userId, users.id)).where(eq(boards.id, boardId));
  if (!owner) return NextResponse.json({ error: "Board not found" }, { status: 404 });
  const members = await db
    .select({
      id: boardMembers.id,
      boardId: boardMembers.boardId,
      userId: boardMembers.userId,
      email: boardMembers.email,
      role: boardMembers.role,
      invitedBy: boardMembers.invitedBy,
      createdAt: boardMembers.createdAt,
      clerkId: users.clerkId,
      name: users.name,
      avatarUrl: users.imageUrl,
    })
    .from(boardMembers)
    .leftJoin(users, eq(boardMembers.userId, users.id))
    .where(and(eq(boardMembers.boardId, boardId), dbUser.workspaceId === null ? undefined :
      inArray(boardMembers.userId, db.select({id: workspaceMembers.userId}).from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, dbUser.workspaceId)))));

  return NextResponse.json([
    { ...owner, id: 0, boardId, role: "owner", invitedBy: null },
    ...members.filter(m => m.userId !== owner.userId && m.role !== "owner"),
  ], { headers: { "X-Board-Role": role, "Cache-Control": "private, no-store" } });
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
  if (!/^[1-9]\d{0,9}$/.test(boardIdStr) || boardId > 2147483647) return NextResponse.json({ error: "Invalid board ID" }, { status: 400 });

  const caller = await boardRole(dbUser, boardId);
  if (caller !== "owner" && caller !== "editor") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body.email !== "string") return NextResponse.json({error:"Enter an email address."}, {status:400});
  if (body.role !== undefined && !["editor", "viewer"].includes(body.role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  const email = body.email.trim().toLowerCase();
  const role: "editor" | "viewer" = body.role ?? "editor";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const [owner] = await db.select({email:users.email}).from(boards)
    .innerJoin(users,eq(boards.userId,users.id)).where(eq(boards.id,boardId));
  if (!owner || [dbUser.email, owner.email].some(address => address.toLowerCase() === email)) {
    return NextResponse.json({error:"You or the board owner already have access."}, {status:409});
  }
  const [existing] = await db
    .select()
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), sql`lower(${boardMembers.email}) = ${email}`))
    .limit(1);

  if (existing) {
    return NextResponse.json({ error: "User is already a member of this board" }, { status: 409 });
  }

  // Generate invite token
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const [, created] = await db.batch([
    db.update(collaborationInvites).set({status:"expired"}).where(and(
      eq(collaborationInvites.boardId,boardId), eq(collaborationInvites.status,"pending"),
      sql`lower(${collaborationInvites.email}) = ${email}`
    )),
    db.insert(collaborationInvites).values({ boardId, email, token, role, status: "pending", expiresAt }).returning(),
  ]);
  const inviteLink = new URL("/invite/" + token, req.nextUrl.origin).href;
  return NextResponse.json({ invite: created[0], inviteLink }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
