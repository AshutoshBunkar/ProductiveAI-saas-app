import { currentActor, editableColumns } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, notExists } from "drizzle-orm";
import { db, boardColumns, tasks } from "@/db";
import { updateColumnSchema } from "@/features/tasks/validators";


// PATCH /api/tasks/columns/[columnId] — rename column
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const id = Number(columnId);

  const body = await req.json();
  const parsed = updateColumnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [updated] = await db
    .update(boardColumns)
    .set(parsed.data)
    .where(and(eq(boardColumns.id, id), editableColumns(actor)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// DELETE /api/tasks/columns/[columnId] — only remove empty columns
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const id = Number(columnId);

  const [removed] = await db.delete(boardColumns).where(and(
    eq(boardColumns.id, id), editableColumns(actor),
    notExists(db.select({id: tasks.id}).from(tasks).where(eq(tasks.columnId, id))),
  )).returning();
  if (!removed) {
    const [editable] = await db.select({id: boardColumns.id}).from(boardColumns)
      .where(and(eq(boardColumns.id, id), editableColumns(actor)));
    if (!editable) return NextResponse.json({ error: "Access denied" }, { status: 403 });
    return NextResponse.json({error:"Move all tasks before deleting this column."}, {status:409});
  }
  return NextResponse.json({ success: true });
}
