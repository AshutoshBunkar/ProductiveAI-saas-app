import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, boardTasks, users } from "@/db";
import { moveTaskSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// PUT /api/tasks/board-tasks/move — move task to new column + position
export async function PUT(req: NextRequest) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = moveTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { taskId, targetColumnId, newPosition } = parsed.data;

  await db
    .update(boardTasks)
    .set({ columnId: targetColumnId, position: newPosition, updatedAt: new Date() })
    .where(eq(boardTasks.id, taskId));

  return NextResponse.json({ success: true });
}
