import { currentUser } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { db, workspaceInvites } from "@/db";
import { acceptWorkspaceInvite } from "../acceptInvite";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  return acceptWorkspaceInvite(body?.token);
}

export async function DELETE(req: Request) {
  const user = await currentUser();
  const emails = user?.emailAddresses.filter(a => a.verification?.status === "verified")
    .map(a => a.emailAddress.toLowerCase());
  if (!emails?.length) return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.token !== "string") return new Response(null, { status: 400 });
  const [removed] = await db.delete(workspaceInvites).where(and(
    eq(workspaceInvites.token, body.token), inArray(workspaceInvites.email, emails),
    eq(workspaceInvites.status, "pending"),
  )).returning({ id: workspaceInvites.id });
  return new Response(null, { status: removed ? 204 : 409 });
}
