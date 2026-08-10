import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db, tasks, taskLabels, users } from "@/db";
import { updateTaskSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// PATCH /api/tasks/board-tasks/[taskId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const id = parseInt(taskId, 10);

  const body = await req.json();
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { labelIds, ...taskData } = parsed.data;

  if (Object.keys(taskData).length > 0) {
    await db
      .update(tasks)
      .set({ ...taskData, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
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
    where: and(eq(tasks.id, id), eq(tasks.userId, userId)),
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
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const id = parseInt(taskId, 10);

  await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
  return NextResponse.json({ success: true });
}
