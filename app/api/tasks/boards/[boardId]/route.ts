import { currentActor, boardScope, boardRole, inWorkspace } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, boards, tasks } from "@/db";
import { updateBoardSchema } from "@/features/tasks/validators";


// GET /api/tasks/boards/[boardId] — fetch board detail with columns + tasks + labels
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = Number(boardId);

  const role = await boardRole(actor, id);
  if (!role) return NextResponse.json({ error: "Access denied" }, { status: 403 });
  const board = await db.query.boards.findFirst({
    where: and(eq(boards.id, id), boardScope(actor)),
    with: {
      columns: {
        orderBy: (c, { asc }) => [asc(c.position)],
        with: {
          tasks: {
            where: inWorkspace(tasks.workspaceId, actor),
            orderBy: (t, { asc }) => [asc(t.position), asc(t.id)],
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

  return NextResponse.json({ board: { ...board, role }, columns });
}

// PATCH /api/tasks/boards/[boardId] — rename / recolor board
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = Number(boardId);

  const body = await req.json();
  const parsed = updateBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [updated] = await db
    .update(boards)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(boards.id, id), boardScope(actor, "owner")))
    .returning();

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(updated);
}

// DELETE /api/tasks/boards/[boardId] — delete board (cascades)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ boardId: string }> }
) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { boardId } = await params;
  const id = Number(boardId);

  const [removed] = await db
    .delete(boards)
    .where(and(eq(boards.id, id), boardScope(actor, "owner"))).returning({ id: boards.id });
  if (!removed) return NextResponse.json({ error: "Access denied" }, { status: 403 });

  return NextResponse.json({ success: true });
}
