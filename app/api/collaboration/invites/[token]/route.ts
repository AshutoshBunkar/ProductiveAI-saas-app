// ─── Invite Accept Route ──────────────────────────────────────────────────────
// POST /api/collaboration/invites/[token]
// Validates the token, marks it accepted, and adds the user as a board member.

import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users, boards, workspaceMembers, collaborationInvites } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);

  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const { token } = await params;

  if (!/^[a-f0-9-]{36}$/i.test(token)) return NextResponse.json({error:"Invalid invitation link."}, {status:400});
  const [invite] = await db
    .select()
    .from(collaborationInvites)
    .where(eq(collaborationInvites.token, token))
    .limit(1);

  if (!invite) return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  if (invite.status !== "pending") {
    return NextResponse.json(
      { error: `Invite is already ${invite.status}` },
      { status: 409 }
    );
  }
  if (new Date(invite.expiresAt) <= new Date()) {
    // Mark as expired
    await db
      .update(collaborationInvites)
      .set({ status: "expired" })
      .where(and(eq(collaborationInvites.id, invite.id), eq(collaborationInvites.status,"pending")));
    return NextResponse.json({ error: "Invite has expired" }, { status: 410 });
  }

  const profile = await currentUser();
  if (!profile?.emailAddresses.some(address =>
    address.verification?.status === "verified" && address.emailAddress.toLowerCase() === invite.email.toLowerCase()
  )) {
    return NextResponse.json(
      { error: "This invite was sent to a different email address" },
      { status: 403 }
    );
  }

  const board = await db.query.boards.findFirst({ where: eq(boards.id, invite.boardId) });
  if (!board) return NextResponse.json({ error: "Board not found" }, { status: 404 });
  if (board.workspaceId !== null && !await db.query.workspaceMembers.findFirst({
    where: and(eq(workspaceMembers.userId, dbUser.id), eq(workspaceMembers.workspaceId, board.workspaceId)),
  })) return NextResponse.json({ error: "Join the board's workspace first" }, { status: 403 });

  if (board.userId === dbUser.id) return NextResponse.json({error:"You already own this board."}, {status:409});

  // Claim and grant in one statement. A concurrent retry cannot grant access twice.
  const result = await db.execute(sql`
    with claimed as (
      update collaboration_invites set status = 'accepted'
      where id = ${invite.id} and status = 'pending' and expires_at > now()
        and not exists (select 1 from collaboration_invites newer
          where newer.board_id = collaboration_invites.board_id
          and lower(newer.email) = lower(collaboration_invites.email) and newer.id > collaboration_invites.id)
        and exists (select 1 from boards b where b.id = collaboration_invites.board_id
          and b.user_id <> ${dbUser.id} and (b.workspace_id is null or exists (
            select 1 from workspace_members w where w.workspace_id = b.workspace_id and w.user_id = ${dbUser.id}
          )))
      returning board_id, email, role
    ), granted as (
      insert into board_members (board_id, user_id, email, role)
      select board_id, ${dbUser.id}, lower(email), role::text::board_member_role from claimed
      where not exists (select 1 from board_members m where m.board_id = claimed.board_id and m.user_id = ${dbUser.id})
      on conflict (board_id, email) do nothing
      returning board_id
    )
    select board_id from granted union all
    select m.board_id from board_members m join claimed c on c.board_id = m.board_id where m.user_id = ${dbUser.id}
  `);
  if (!result.rows.length) return NextResponse.json({ error: "This link is no longer valid. Request a new invite." }, { status: 409 });
  return NextResponse.json({ success: true, boardId: invite.boardId, workspaceId: board.workspaceId });
}
