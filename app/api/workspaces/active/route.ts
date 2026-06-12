import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { users, userSettings, workspaces, workspaceMembers } from "@/db/schema";
import { and } from "drizzle-orm";

export async function PUT(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { workspaceId } = body;

    if (!workspaceId) return new NextResponse("Workspace ID required", { status: 400 });

    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkId, clerkUser.id))
      .limit(1);

    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify user is a member of this workspace
    const [membership] = await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, dbUser.id)
        )
      )
      .limit(1);

    if (!membership) {
      return new NextResponse("Forbidden: You are not a member of this workspace", { status: 403 });
    }

    // Upsert userSettings
    const [settings] = await db
      .select({ id: userSettings.id })
      .from(userSettings)
      .where(eq(userSettings.userId, dbUser.id))
      .limit(1);

    if (settings) {
      await db
        .update(userSettings)
        .set({ activeWorkspaceId: workspaceId, updatedAt: new Date() })
        .where(eq(userSettings.userId, dbUser.id));
    } else {
      await db.insert(userSettings).values({
        userId: dbUser.id,
        activeWorkspaceId: workspaceId,
      });
    }

    return NextResponse.json({ success: true, activeWorkspaceId: workspaceId });
  } catch (error) {
    console.error("[WORKSPACES_ACTIVE_PUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
