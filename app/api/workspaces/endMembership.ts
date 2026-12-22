import { sql } from "drizzle-orm";
import { db } from "@/db";

// Remove access, invalidate leftover invitations and reset a stale workspace selection together.
// Project records stay in the workspace even when their author leaves.
export async function endMembership(workspaceId: number, userId: number, action: "leave" | "owner" | "admin") {
  const allowed = action === "leave"
    ? sql`(role <> 'owner' OR EXISTS (
        SELECT 1 FROM workspace_members other
        WHERE other.workspace_id = ${workspaceId} AND other.user_id <> ${userId} AND other.role = 'owner'
      ))`
    : action === "owner" ? sql`role <> 'owner'` : sql`role = 'member'`;
  const result = await db.execute(sql`
    WITH removed AS (
      DELETE FROM workspace_members WHERE workspace_id = ${workspaceId} AND user_id = ${userId} AND ${allowed}
      RETURNING workspace_id, user_id
    ), cancelled AS (
      DELETE FROM workspace_invites i USING removed r, users u
      WHERE u.id = r.user_id AND i.workspace_id = r.workspace_id
        AND lower(i.email) = lower(u.email) AND i.status = 'pending'
    ), reset AS (
      UPDATE user_settings s SET active_workspace_id = NULL FROM removed r
      WHERE s.user_id = r.user_id AND s.active_workspace_id = r.workspace_id
    )
    SELECT user_id FROM removed
  `);
  return result.rows.length === 1;
}
