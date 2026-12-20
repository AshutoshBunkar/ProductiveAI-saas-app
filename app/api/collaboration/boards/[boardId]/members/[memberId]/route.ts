import { actorFor, boardRole } from "@/db/access";
// ─── Member Detail Route ──────────────────────────────────────────────────────
// PATCH  /api/collaboration/boards/[boardId]/members/[memberId]  → update role
// DELETE /api/collaboration/boards/[boardId]/members/[memberId]  → remove member

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { boardMembers } from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string; memberId: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await actorFor(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr, memberId: memberIdStr } = await params;
  const boardId = Number(boardIdStr);
  const memberId = Number(memberIdStr);
  if (![boardIdStr, memberIdStr].every(value => /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2147483647)) {
    return NextResponse.json({ error: "Invalid board or member ID" }, { status: 400 });
  }

  const callerRole = await boardRole(dbUser, boardId);
  if (!callerRole) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  if (callerRole !== "owner") return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });

  const role = (await req.json().catch(() => null))?.role;
  if (!["editor", "viewer"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const [updated] = await db
    .update(boardMembers)
    .set({ role })
    .where(and(eq(boardMembers.id, memberId), eq(boardMembers.boardId, boardId), ne(boardMembers.role, "owner"), ne(boardMembers.userId, dbUser.id)))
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

  const dbUser = await actorFor(clerkId);
  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { boardId: boardIdStr, memberId: memberIdStr } = await params;
  const boardId = Number(boardIdStr);
  const memberId = Number(memberIdStr);
  if (![boardIdStr, memberIdStr].every(value => /^[1-9]\d{0,9}$/.test(value) && Number(value) <= 2147483647)) {
    return NextResponse.json({ error: "Invalid board or member ID" }, { status: 400 });
  }

  const callerRole = await boardRole(dbUser, boardId);
  if (!callerRole || callerRole !== "owner") {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const [removed] = await db
    .delete(boardMembers)
    .where(and(eq(boardMembers.id, memberId), eq(boardMembers.boardId, boardId), ne(boardMembers.role, "owner"), ne(boardMembers.userId, dbUser.id)))
    .returning();

  if (!removed) return NextResponse.json({ error: "Member not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
