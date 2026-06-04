// ─── Member Detail Route ──────────────────────────────────────────────────────
// PATCH  /api/collaboration/boards/[boardId]/members/[memberId]  → update role
// DELETE /api/collaboration/boards/[boardId]/members/[memberId]  → remove member

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, boards, boardMembers } from "@/db/schema";
import { eq, and } from "drizzle-orm";

async function getDbUser(clerkId: string) {
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkId)).limit(1);
  return user ?? null;
}

async function getCallerRole(boardId: number, dbUserId: number, email: string) {
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (board?.userId === dbUserId) return "owner" as const;

  const [member] = await db
    .select()
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.email, email)))
    .limit(1);

  return member?.role ?? null;
}

// ─── PATCH — Update Role ──────────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string; memberId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await getDbUser(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr, memberId: memberIdStr } = await params;
  const boardId = parseInt(boardIdStr, 10);
  const memberId = parseInt(memberIdStr, 10);

  const callerRole = await getCallerRole(boardId, dbUser.id, dbUser.email);
  if (!callerRole) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  if (callerRole === "viewer") return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });

  const { role } = await req.json() as { role: "editor" | "viewer" };
  if (!["editor", "viewer"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const [updated] = await db
    .update(boardMembers)
    .set({ role })
    .where(and(eq(boardMembers.id, memberId), eq(boardMembers.boardId, boardId)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Member not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// ─── DELETE — Remove Member ───────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string; memberId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await getDbUser(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr, memberId: memberIdStr } = await params;
  const boardId = parseInt(boardIdStr, 10);
  const memberId = parseInt(memberIdStr, 10);

  const callerRole = await getCallerRole(boardId, dbUser.id, dbUser.email);
  if (!callerRole || callerRole === "viewer") {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const [removed] = await db
    .delete(boardMembers)
    .where(and(eq(boardMembers.id, memberId), eq(boardMembers.boardId, boardId)))
    .returning();

  if (!removed) return NextResponse.json({ error: "Member not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
