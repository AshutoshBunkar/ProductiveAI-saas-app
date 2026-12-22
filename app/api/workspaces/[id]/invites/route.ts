import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq, and, gt, sql } from "drizzle-orm";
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

    if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return new NextResponse("Email required", { status: 400 });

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
    const recipient = email.trim().toLowerCase();
    const [member] = await db.select({ id: users.id }).from(workspaceMembers)
      .innerJoin(users, eq(users.id, workspaceMembers.userId))
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(sql`lower(${users.email})`, recipient))).limit(1);
    if (member) return NextResponse.json({ code: "member" }, { status: 409 });
    const [pending] = await db.select({ id: workspaceInvites.id }).from(workspaceInvites)
      .where(and(eq(workspaceInvites.workspaceId, workspaceId), eq(workspaceInvites.email, recipient),
        eq(workspaceInvites.status, "pending"), gt(workspaceInvites.expiresAt, new Date()))).limit(1);
    if (pending) return NextResponse.json({ code: "pending" }, { status: 409 });
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    const [invite] = await db.insert(workspaceInvites).values({
      workspaceId,
      email: recipient,
      role: role || "member",
      token,
      expiresAt,
    }).returning();

    const inviteUrl = new URL("/workspaces/invite/" + token, req.url).href;
    return NextResponse.json({ ...invite, inviteUrl }, { status: 201, headers: { "Cache-Control": "no-store" } });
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

    const now = new Date();
    return NextResponse.json(invites.map(invite =>
      invite.status === "pending" && invite.expiresAt <= now ? { ...invite, status: "expired" } : invite
    ), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[WORKSPACE_INVITES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const clerkUser = await currentUser();
  if (!clerkUser) return new Response(null, { status: 401 });
  const workspaceId = Number((await params).id);
  const inviteId = Number(new URL(req.url).searchParams.get("inviteId"));
  if (![workspaceId, inviteId].every(n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647)) {
    return new Response(null, { status: 400 });
  }
  const [actor] = await db.select({ role: workspaceMembers.role }).from(workspaceMembers)
    .innerJoin(users, eq(users.id, workspaceMembers.userId))
    .where(and(eq(users.clerkId, clerkUser.id), eq(workspaceMembers.workspaceId, workspaceId)));
  if (!actor || actor.role === "member") return new Response(null, { status: 403 });
  // A successful acceptance wins over a late cancellation. Never remove a membership here.
  const [removed] = await db.delete(workspaceInvites).where(and(
    eq(workspaceInvites.id, inviteId), eq(workspaceInvites.workspaceId, workspaceId),
    eq(workspaceInvites.status, "pending"),
    actor.role === "admin" ? eq(workspaceInvites.role, "member") : undefined,
  )).returning({ id: workspaceInvites.id });
  return new Response(null, { status: removed ? 204 : 409 });
}
