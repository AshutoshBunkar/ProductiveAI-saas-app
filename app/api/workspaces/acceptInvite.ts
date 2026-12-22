import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { and, eq, sql } from "drizzle-orm";
import { users, workspaceMembers, workspaceInvites } from "@/db/schema";

function failure(status: number, code: string) {
  return NextResponse.json({ code }, { status });
}

export async function acceptWorkspaceInvite(token: unknown) {
  try {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return failure(400, "invalid");
    const user = await currentUser();
    if (!user) return failure(401, "session");

    const [actor] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, user.id)).limit(1);
    if (!actor) return failure(409, "sync");

    const [invite] = await db.select().from(workspaceInvites).where(eq(workspaceInvites.token, token)).limit(1);
    if (!invite || invite.role === "owner") return failure(404, "invalid");
    if (invite.expiresAt <= new Date()) return failure(410, "expired");
    if (!user.emailAddresses.some(address =>
      address.verification?.status === "verified" && address.emailAddress.toLowerCase() === invite.email.toLowerCase()
    )) return failure(403, "recipient");

    if (invite.status === "accepted") {
      // A retry may open an existing membership, but must never restore a removed one.
      const [member] = await db.select({ id: workspaceMembers.id }).from(workspaceMembers)
        .where(and(eq(workspaceMembers.workspaceId, invite.workspaceId), eq(workspaceMembers.userId, actor.id))).limit(1);
      if (!member) return failure(410, "invalid");
    } else if (invite.status === "pending") {
      // Claim and insert in one statement. Concurrent submissions cannot reuse the token or change a member's role.
      const result = await db.execute(sql`
        WITH claimed AS (
          UPDATE workspace_invites SET status = 'accepted'
          WHERE id = ${invite.id} AND status = 'pending' AND expires_at > now()
          RETURNING id, workspace_id, role, email
        ), duplicates AS (
          DELETE FROM workspace_invites i USING claimed c
          WHERE i.workspace_id = c.workspace_id AND lower(i.email) = lower(c.email)
            AND i.status = 'pending' AND i.id <> c.id
        ), joined AS (
          INSERT INTO workspace_members (workspace_id, user_id, role)
          SELECT workspace_id, ${actor.id}, role FROM claimed
          ON CONFLICT (workspace_id, user_id) DO NOTHING
        )
        SELECT workspace_id FROM claimed
      `);
      if (!result.rows.length) return failure(409, "retry");
    } else return failure(410, "invalid");

    return NextResponse.json({ success: true, workspaceId: invite.workspaceId });
  } catch (error) {
    console.error("[WORKSPACE_INVITE_ACCEPT]", error);
    return failure(500, "retry");
  }
}
