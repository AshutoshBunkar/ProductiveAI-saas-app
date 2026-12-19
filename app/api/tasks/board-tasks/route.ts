import { currentActor, editableColumns, validLinks } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, boardColumns, tasks, taskLabels } from "@/db";
import { createTaskSchema } from "@/features/tasks/validators";


// POST /api/tasks/board-tasks — create a task
export async function POST(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { columnId } = parsed.data;
  if (!columnId || !await db.query.boardColumns.findFirst({
    where: and(eq(boardColumns.id, columnId), editableColumns(actor)),
  }) || !await validLinks(actor, parsed.data)) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  const position = await db.$count(tasks, eq(tasks.columnId, columnId));

  const { labelIds, ...taskData } = parsed.data;
  const [task] = await db
    .insert(tasks)
    .values({ ...taskData, userId: actor.id, workspaceId: actor.workspaceId, position })
    .returning();

  if (labelIds && labelIds.length > 0) {
    await db.insert(taskLabels).values(
      labelIds.map((labelId) => ({ taskId: task.id, labelId }))
    );
  }

  // Return task with labels attached
  const taskWithLabels = await db.query.tasks.findFirst({
    where: eq(tasks.id, task.id),
    with: { taskLabels: { with: { label: true } } },
  });

  const result = {
    ...taskWithLabels,
    labels: taskWithLabels?.taskLabels.map((tl) => tl.label) ?? [],
    taskLabels: undefined,
  };

  return NextResponse.json(result, { status: 201 });
}
