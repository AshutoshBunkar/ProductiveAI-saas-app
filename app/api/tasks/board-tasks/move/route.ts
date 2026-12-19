import { currentActor, editableTasks, canMove } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, tasks } from "@/db";
import { moveTaskSchema } from "@/features/tasks/validators";


// PUT /api/tasks/board-tasks/move — move task to new column + position
export async function PUT(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = moveTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { taskId, targetColumnId, newPosition } = parsed.data;

  if (!await canMove(actor, taskId, targetColumnId)) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  await db
    .update(tasks)
    .set({ columnId: targetColumnId, position: newPosition, updatedAt: new Date() })
    .where(and(eq(tasks.id, taskId), editableTasks(actor)));

  return NextResponse.json({ success: true });
}
