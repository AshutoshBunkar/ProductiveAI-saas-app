import { currentActor, editableColumns } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db, boardColumns } from "@/db";
import { reorderColumnsSchema } from "@/features/tasks/validators";


// PUT /api/tasks/columns/reorder — batch update column positions
export async function PUT(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = reorderColumnsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const ids = parsed.data.columns.map(c => c.id);
  const positions = new Set(parsed.data.columns.map(c => c.position));
  if (positions.size !== ids.length || parsed.data.columns.some(c => c.position >= ids.length)) {
    return NextResponse.json({ error: "Invalid column order" }, { status: 422 });
  }
  if (!ids.length || new Set(ids).size !== ids.length) return NextResponse.json({ error: "Invalid columns" }, { status: 422 });
  const rows = await db.select({ boardId: boardColumns.boardId }).from(boardColumns)
    .where(and(inArray(boardColumns.id, ids), editableColumns(actor)));
  if (rows.length !== ids.length || new Set(rows.map(r => r.boardId)).size !== 1) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  await Promise.all(
    parsed.data.columns.map(({ id, position }) =>
      db.update(boardColumns).set({ position }).where(and(eq(boardColumns.id, id), editableColumns(actor)))
    )
  );

  return NextResponse.json({ success: true });
}
