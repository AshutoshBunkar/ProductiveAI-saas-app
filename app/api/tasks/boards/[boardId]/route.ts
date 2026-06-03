import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db, boards, users } from "@/db";
import { updateBoardSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// GET /api/tasks/boards/[boardId] — fetch board detail with columns + tasks + labels
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = parseInt(boardId, 10);

  const board = await db.query.boards.findFirst({
    where: and(eq(boards.id, id), eq(boards.userId, userId)),
    with: {
      columns: {
        orderBy: (c, { asc }) => [asc(c.position)],
        with: {
          tasks: {
            orderBy: (t, { asc }) => [asc(t.position)],
            with: {
              taskLabels: {
                with: { label: true },
              },
            },
          },
        },
      },
    },
  });

  if (!board) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  // Normalize tasks to include labels array
  const columns = board.columns.map((col) => ({
    ...col,
    tasks: col.tasks.map((task) => ({
      ...task,
      labels: task.taskLabels.map((tl) => tl.label),
      taskLabels: undefined,
    })),
  }));

  return NextResponse.json({ board, columns });
}

// PATCH /api/tasks/boards/[boardId] — rename / recolor board
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = parseInt(boardId, 10);

  const body = await req.json();
  const parsed = updateBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [updated] = await db
    .update(boards)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(boards.id, id), eq(boards.userId, userId)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(updated);
}

// DELETE /api/tasks/boards/[boardId] — delete board (cascades)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = parseInt(boardId, 10);

  await db
    .delete(boards)
    .where(and(eq(boards.id, id), eq(boards.userId, userId)));

  return NextResponse.json({ success: true });
}
