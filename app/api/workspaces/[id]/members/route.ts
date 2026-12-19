import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaceMembers } from "@/db/schema";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify requesting user is a member
    const [membership] = await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership) return new NextResponse("Forbidden", { status: 403 });

    const members = await db
      .select({
        id: workspaceMembers.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        imageUrl: users.imageUrl,
        role: workspaceMembers.role,
        createdAt: workspaceMembers.createdAt,
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, workspaceId));

    return NextResponse.json(members.map(member => ({ ...member, isSelf: member.userId === dbUser.id })));
  } catch (error) {
    console.error("[WORKSPACE_MEMBERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
