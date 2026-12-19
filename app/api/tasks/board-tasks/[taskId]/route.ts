import { currentActor, editableTasks, validLinks, canMove } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, tasks, taskLabels } from "@/db";
import { updateTaskSchema } from "@/features/tasks/validators";


// PATCH /api/tasks/board-tasks/[taskId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const id = Number(taskId);

  const body = await req.json();
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const target = parsed.data.columnId;
  if (target === null || (target !== undefined && !await canMove(actor, id, target))) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  const existing = await db.query.tasks.findFirst({ where: and(eq(tasks.id, id), editableTasks(actor)) });
  if (!existing || !await validLinks(actor, parsed.data)) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  const { labelIds, ...taskData } = parsed.data;

  if (Object.keys(taskData).length > 0) {
    await db
      .update(tasks)
      .set({ ...taskData, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), editableTasks(actor)));
  }

  if (labelIds !== undefined) {
    await db.delete(taskLabels).where(eq(taskLabels.taskId, id));
    if (labelIds.length > 0) {
      await db
        .insert(taskLabels)
        .values(labelIds.map((labelId) => ({ taskId: id, labelId })));
    }
  }

  const updated = await db.query.tasks.findFirst({
    where: and(eq(tasks.id, id), editableTasks(actor)),
    with: { taskLabels: { with: { label: true } } },
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    ...updated,
    labels: updated.taskLabels.map((tl) => tl.label),
    taskLabels: undefined,
  });
}

// DELETE /api/tasks/board-tasks/[taskId]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const id = Number(taskId);

  const [removed] = await db.delete(tasks).where(and(eq(tasks.id, id), editableTasks(actor))).returning();
  if (!removed) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  return NextResponse.json({ success: true });
}
