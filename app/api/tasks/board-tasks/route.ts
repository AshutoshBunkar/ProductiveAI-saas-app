import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, tasks, taskLabels, users } from "@/db";
import { createTaskSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// POST /api/tasks/board-tasks — create a task
export async function POST(req: NextRequest) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  // Count existing tasks in the column to set position if columnId is provided
  let position = 0;
  if (parsed.data.columnId) {
    const colTasks = await db.query.tasks.findMany({
      where: eq(tasks.columnId, parsed.data.columnId),
      columns: { id: true },
    });
    position = colTasks.length;
  }

  const { labelIds, ...taskData } = parsed.data;
  const [task] = await db
    .insert(tasks)
    .values({ ...taskData, userId, position })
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
