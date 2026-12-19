import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaceMembers, workspaceInvites } from "@/db/schema";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { token } = await params;
    if (!token) return new NextResponse("Token required", { status: 400 });

    const [dbUser] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Find valid invite
    const [invite] = await db
      .select()
      .from(workspaceInvites)
      .where(and(eq(workspaceInvites.token, token), eq(workspaceInvites.status, "pending")))
      .limit(1);

    if (!invite) return new NextResponse("Invalid or expired invite", { status: 404 });
    if (invite.role === "owner" || !clerkUser.emailAddresses.some(address =>
      address.verification?.status === "verified" && address.emailAddress.toLowerCase() === invite.email.toLowerCase()
    )) return new NextResponse("Invite requires the verified recipient account", { status: 403 });
    if (new Date() > new Date(invite.expiresAt)) {
      await db.update(workspaceInvites).set({ status: "expired" }).where(eq(workspaceInvites.id, invite.id));
      return new NextResponse("Invite expired", { status: 400 });
    }

    // Check if user is already a member
    const [existingMember] = await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, invite.workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (existingMember) {
      await db.update(workspaceInvites).set({ status: "accepted" }).where(eq(workspaceInvites.id, invite.id));
      return NextResponse.json({ success: true, message: "Already a member", workspaceId: invite.workspaceId });
    }

    // Add user to workspace
    await db.insert(workspaceMembers).values({
      workspaceId: invite.workspaceId,
      userId: dbUser.id,
      role: invite.role,
    });

    // Mark invite as accepted
    await db.update(workspaceInvites).set({ status: "accepted" }).where(eq(workspaceInvites.id, invite.id));

    return NextResponse.json({ success: true, workspaceId: invite.workspaceId });
  } catch (error) {
    console.error("[WORKSPACE_INVITE_ACCEPT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
