import { auth } from "@clerk/nextjs/server";
import { and, eq, like } from "drizzle-orm";
import { z } from "zod";
import { db, notes } from "@/db";
import { actorFor, contentScope } from "@/db/access";

const id = z.string().regex(/^note_[a-zA-Z0-9_-]{1,120}$/);
const change = z.object({
  noteId: id,
  revision: z.number().int().nonnegative(),
  document: z.object({
    id, title: z.string().max(4096), content: z.string().max(4_000_000).refine(value => {
      try { return JSON.parse(value)?.type === "doc"; } catch { return false; }
    }),
    color: z.enum(["default", "rose", "amber", "emerald", "sky", "violet", "orange"]),
    isPinned: z.boolean(), isDeleted: z.boolean(),
    createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
  }).nullable(),
});

async function resolve(request: Request) {
  const { userId } = await auth();
  const actor = userId && await actorFor(userId);
  if (!actor) return new Response("Unauthorized", { status: 401 });
  // A background tab can outlive a change of account or workspace.
  if (request.headers.get("x-notes-scope") !== `${userId}:${actor.workspaceId ?? "personal"}`) {
    return new Response("Workspace changed", { status: 403 });
  }
  return actor;
}

export async function GET(request: Request) {
  try {
    const actor = await resolve(request);
    if (actor instanceof Response) return actor;
    const rows = await db.select({
      noteId: notes.noteId, revision: notes.revision, document: notes.document,
    }).from(notes).where(and(contentScope(notes, actor), like(notes.noteId, "note%")));
    return Response.json(rows, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response("Notes unavailable", { status: 503 });
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await resolve(request);
    if (actor instanceof Response) return actor;
    const parsed = change.safeParse(await request.json().catch(() => null));
    if (!parsed.success || (parsed.data.document && parsed.data.document.id !== parsed.data.noteId)) {
      return new Response("Invalid note", { status: 422 });
    }
    const { noteId, document, revision } = parsed.data;
    const key = actor.workspaceId === null ? `${actor.id}:personal:${noteId}` : `team:${actor.workspaceId}:${noteId}`;
    // Older team notes used creator-specific keys. Never insert another copy on a stale device.
    if (!revision && actor.workspaceId !== null) {
      const [existing] = await db.select({ key: notes.key }).from(notes)
        .where(and(contentScope(notes, actor), eq(notes.noteId, noteId))).limit(1);
      if (existing) return new Response("Note changed", { status: 409 });
    }
    const result = revision === 0
      ? await db.insert(notes).values({
          key, userId: actor.id, workspaceId: actor.workspaceId, noteId, document, revision: 1,
        }).onConflictDoNothing().returning({ revision: notes.revision })
      : await db.update(notes).set({ document, revision: revision + 1 }).where(and(
          eq(notes.noteId, noteId), contentScope(notes, actor),
          eq(notes.revision, revision),
        )).returning({ revision: notes.revision });
    return result.length ? Response.json(result[0]) : new Response("Note changed", { status: 409 });
  } catch {
    return new Response("Notes unavailable", { status: 503 });
  }
}
