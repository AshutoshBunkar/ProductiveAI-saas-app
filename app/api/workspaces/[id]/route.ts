import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaces, workspaceMembers } from "@/db/schema";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const body = await req.json();
    const { name, description, icon } = body;

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify role (must be owner or admin)
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const [updated] = await db
      .update(workspaces)
      .set({
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(icon && { icon }),
        updatedAt: new Date(),
      })
      .where(eq(workspaces.id, workspaceId))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[WORKSPACE_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify role (must be owner)
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership || membership.role !== "owner") {
      return new NextResponse("Forbidden: Only owners can delete workspaces", { status: 403 });
    }

    await db.delete(workspaces).where(eq(workspaces.id, workspaceId));

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[WORKSPACE_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const [workspace] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);

    return NextResponse.json({ ...workspace, myRole: membership.role });
  } catch (error) {
    console.error("[WORKSPACE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
