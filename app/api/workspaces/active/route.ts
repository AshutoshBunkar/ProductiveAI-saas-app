import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { users, userSettings, workspaceMembers } from "@/db/schema";
import { and } from "drizzle-orm";

export async function PUT(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { workspaceId } = body;

    if (workspaceId !== null && (!Number.isSafeInteger(workspaceId) || workspaceId <= 0)) return new NextResponse("Workspace ID required", { status: 400 });

    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkId, clerkUser.id))
      .limit(1);

    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify user is a member of this workspace
    const [membership] = workspaceId === null ? [] : await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, dbUser.id)
        )
      )
      .limit(1);

    if (workspaceId !== null && !membership) {
      return new NextResponse("Forbidden: You are not a member of this workspace", { status: 403 });
    }

    await db.insert(userSettings).values({ userId: dbUser.id, activeWorkspaceId: workspaceId })
      .onConflictDoUpdate({ target: userSettings.userId, set: { activeWorkspaceId: workspaceId, updatedAt: new Date() } });

    return NextResponse.json({ success: true, activeWorkspaceId: workspaceId });
  } catch (error) {
    console.error("[WORKSPACES_ACTIVE_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
