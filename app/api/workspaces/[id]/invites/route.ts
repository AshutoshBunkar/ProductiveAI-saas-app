import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { users, workspaceMembers, workspaceInvites } from "@/db/schema";
import crypto from "crypto";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const workspaceId = parseInt(id);
    if (isNaN(workspaceId)) return new NextResponse("Invalid ID", { status: 400 });

    const body = await req.json();
    const { email, role } = body;

    if (typeof email !== "string" || !email.trim()) return new NextResponse("Email required", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found", { status: 404 });

    // Verify role (must be owner or admin)
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      return new NextResponse("Forbidden: Only owners and admins can invite", { status: 403 });
    }

    if (role !== undefined && role !== "member" && !(role === "admin" && membership.role === "owner")) {
      return new NextResponse("Invalid invite role", { status: 403 });
    }
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    const [invite] = await db.insert(workspaceInvites).values({
      workspaceId,
      email: email.trim().toLowerCase(),
      role: role || "member",
      token,
      expiresAt,
    }).returning();

    // In a real app, send email here. For now, we'll return the token URL so the UI can display it
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/workspaces/invite/${token}`;

    return NextResponse.json({ ...invite, inviteUrl });
  } catch (error) {
    console.error("[WORKSPACE_INVITES_POST]", error);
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

    // Verify role
    const [membership] = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, dbUser.id)))
      .limit(1);

    if (!membership || membership.role === "member") return new NextResponse("Forbidden", { status: 403 });

    const invites = await db
      .select()
      .from(workspaceInvites)
      .where(eq(workspaceInvites.workspaceId, workspaceId));

    return NextResponse.json(invites);
  } catch (error) {
    console.error("[WORKSPACE_INVITES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
