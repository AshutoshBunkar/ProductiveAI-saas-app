import { auth } from "@clerk/nextjs/server";
import { and, eq, like, sum } from "drizzle-orm";
import { z } from "zod";
import { db, notes } from "@/db";
import { actorFor } from "@/db/access";
import type { Whiteboard } from "@/features/whiteboard/types";

// Reuse the versioned JSON document table. The board_ and note_ namespaces never overlap.
const id = z.string().regex(/^board_[a-zA-Z0-9_-]{1,120}$/);
const change = z.object({
  id, revision: z.number().int().nonnegative(),
  document: z.object({
    id, name: z.string().max(4096), color: z.string().max(64),
    createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
    elements: z.array(z.looseObject({ id: z.string(), type: z.string() })),
    files: z.record(z.string(), z.looseObject({ dataURL: z.string().startsWith("data:image/") })),
    appState: z.object({
      viewBackgroundColor: z.string().optional(), gridSize: z.number().nullable().optional(),
      gridModeEnabled: z.boolean().optional(), scrollX: z.number().optional(), scrollY: z.number().optional(),
      zoom: z.object({ value: z.number() }).optional(),
    }),
  }).nullable(),
});

async function scope(req: Request) {
  const { userId } = await auth();
  const actor = userId ? await actorFor(userId) : null;
  if (!actor?.workspaceId || req.headers.get("x-board-scope") !== userId + ":" + actor.workspaceId) return null;
  return { workspaceId: actor.workspaceId, userId: actor.id };
}

export async function GET(req: Request) {
  const actor = await scope(req);
  if (!actor) return new Response(null, { status: 403 });
  const where = and(eq(notes.workspaceId, actor.workspaceId), like(notes.noteId, "board%"));
  // Deletions keep a revision, so a matching sum means no scene has changed.
  const known = req.headers.get("x-board-version");
  if (known) {
    const [current] = await db.select({ version: sum(notes.revision) }).from(notes).where(where);
    if (known === String(current.version ?? 0)) return new Response(null, { status: 304 });
  }
  const rows = await db.select({ id: notes.noteId, revision: notes.revision, document: notes.document })
    .from(notes).where(where);
  return Response.json(rows, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PUT(req: Request) {
  const actor = await scope(req);
  if (!actor) return new Response(null, { status: 403 });
  const parsed = change.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (parsed.data.document && parsed.data.id !== parsed.data.document.id)) {
    return new Response(null, { status: 422 });
  }
  const { id, revision } = parsed.data;
  const document = parsed.data.document as Whiteboard | null;
  const key = `team:${actor.workspaceId}:${id}`;
  const [saved] = revision === 0
    ? await db.insert(notes).values({ ...actor, key, noteId: id, document, revision: 1 })
        .onConflictDoNothing().returning({ revision: notes.revision })
    : await db.update(notes).set({ document, revision: revision + 1 }).where(and(
        eq(notes.key, key), eq(notes.workspaceId, actor.workspaceId), eq(notes.revision, revision)
      )).returning({ revision: notes.revision });
  return saved ? Response.json(saved) : new Response(null, { status: 409 });
}
