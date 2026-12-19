import { columnStatus } from "@/features/tasks/taskRules";
import { currentActor, editableColumns, validLinks } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, max } from "drizzle-orm";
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
  const column = columnId && await db.query.boardColumns.findFirst({
    where: and(eq(boardColumns.id, columnId), editableColumns(actor)),
  });
  if (!column || !await validLinks(actor, parsed.data)) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  const [last] = await db.select({ position: max(tasks.position) }).from(tasks).where(eq(tasks.columnId, column.id));
  const position = (last.position ?? -1) + 1;

  const { labelIds, ...taskData } = parsed.data;
  const [task] = await db
    .insert(tasks)
    .values({ ...taskData, status: columnStatus(column.name, taskData.status, taskData.scheduledDate), userId: actor.id, workspaceId: actor.workspaceId, position })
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
