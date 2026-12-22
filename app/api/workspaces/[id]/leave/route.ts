import { endMembership } from "@/app/api/workspaces/endMembership";
import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaceMembers } from "@/db/schema";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Check membership
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership) return new NextResponse("Not a member", { status: 400 });

    if (!await endMembership(workspaceId, dbUser.id, "leave")) {
      return new NextResponse("The sole owner cannot leave the workspace.", { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[WORKSPACE_LEAVE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
