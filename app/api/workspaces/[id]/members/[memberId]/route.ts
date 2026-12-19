import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaceMembers } from "@/db/schema";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string, memberId: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id, memberId } = await params;
    const workspaceId = parseInt(id);
    const targetUserId = parseInt(memberId);
    if (isNaN(workspaceId) || isNaN(targetUserId)) return new NextResponse("Invalid ID", { status: 400 });

    const body = await req.json();
    const { role } = body;
    if (!["owner", "admin", "member"].includes(role)) return new NextResponse("Invalid role", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Ensure requester is owner
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership || membership.role !== "owner") {
      return new NextResponse("Forbidden: Only owners can manage roles", { status: 403 });
    }

    if (targetUserId === dbUser.id && role !== "owner") {
      return new NextResponse("Another owner must change your role", { status: 403 });
    }

    // Update role
    const [updated] = await db
      .update(workspaceMembers)
      .set({ role })
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, targetUserId)))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[WORKSPACE_MEMBERS_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string, memberId: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id, memberId } = await params;
    const workspaceId = parseInt(id);
    const targetUserId = parseInt(memberId);
    if (isNaN(workspaceId) || isNaN(targetUserId)) return new NextResponse("Invalid ID", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Get requester role
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    // Can delete if requester is admin/owner OR if target is self
    if (!membership) return new NextResponse("Forbidden", { status: 403 });
    
    if (targetUserId !== dbUser.id && membership.role !== "owner" && membership.role !== "admin") {
      return new NextResponse("Forbidden: Only admins can remove others", { status: 403 });
    }

    // Admins cannot remove owners
    if (membership.role === "admin" && targetUserId !== dbUser.id) {
      const [targetMembership] = await db
        .select({ role: workspaceMembers.role })
        .from(workspaceMembers)
        .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, targetUserId)))
        .limit(1);
      
      if (targetMembership?.role === "owner") {
        return new NextResponse("Forbidden: Admins cannot remove owners", { status: 403 });
      }
    }

    if (targetUserId === dbUser.id) return new NextResponse("Use the leave workspace action", { status: 403 });
    await db.delete(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, targetUserId)));

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[WORKSPACE_MEMBERS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
