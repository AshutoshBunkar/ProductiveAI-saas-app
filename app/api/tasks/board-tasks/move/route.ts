import { moveRows } from "@/features/tasks/taskRules";
import { currentActor, editableTasks, canMove } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, asc, inArray, sql } from "drizzle-orm";
import { db, tasks, boardColumns } from "@/db";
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
  const [source] = await db.select({ columnId: tasks.columnId }).from(tasks)
    .where(and(eq(tasks.id, taskId), editableTasks(actor)));
  const target = await db.query.boardColumns.findFirst({ where: eq(boardColumns.id, targetColumnId) });
  if (!source?.columnId || !target) return NextResponse.json({ error: "Board changed" }, { status: 409 });

  const scope = and(inArray(tasks.columnId, [source.columnId, target.id]), editableTasks(actor));
  const rows = await db.select({
    id: tasks.id, columnId: tasks.columnId, scheduledDate: tasks.scheduledDate, status: tasks.status,
  }).from(tasks).where(scope).orderBy(asc(tasks.position), asc(tasks.id));
  if (!rows.some(row => row.id === taskId && row.columnId === source.columnId)) {
    return NextResponse.json({ error: "Task moved. Refresh and retry." }, { status: 409 });
  }
  const next = moveRows(rows, taskId, target, newPosition);
  const moved = next.find(row => row.id === taskId)!;
  // One statement keeps the move and both columns' ordering together.
  const positions = sql.join(next.map(row => sql`when ${row.id} then cast(${row.position} as integer)`), sql` `);
  const changed = await db.update(tasks).set({
    columnId: sql`case when ${tasks.id} = ${taskId} then ${target.id} else ${tasks.columnId} end`,
    status: sql`case when ${tasks.id} = ${taskId} then ${moved.status} else ${tasks.status} end`,
    position: sql`case ${tasks.id} ${positions} else ${tasks.position} end`,
    updatedAt: sql`case when ${tasks.id} = ${taskId} then ${new Date().toISOString()} else ${tasks.updatedAt} end`,
  }).where(and(scope, inArray(tasks.id, next.map(row => row.id)))).returning({ id: tasks.id });
  if (!changed.some(row => row.id === taskId)) return NextResponse.json({ error: "Move failed" }, { status: 409 });
  return NextResponse.json({ success: true });
}
