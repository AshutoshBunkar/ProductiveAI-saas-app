import { currentActor, boardScope, inWorkspace } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { db, boards, boardColumns, tasks } from "@/db";
import { DEFAULT_COLUMNS } from "@/features/tasks/constants";
import { createBoardSchema } from "@/features/tasks/validators";


// GET /api/tasks/boards — list all boards for the current user
export async function GET() {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userBoards = await db.query.boards.findMany({
    where: boardScope(actor),
    orderBy: (b, { asc }) => [asc(b.createdAt)],
    with: {
      columns: {
        orderBy: (c, { asc }) => [asc(c.position)],
        with: { tasks: { where: inWorkspace(tasks.workspaceId, actor), columns: { id: true } } },
      },
    },
  });

  const result = userBoards.map((b) => ({
    id: b.id,
    userId: b.userId,
    name: b.name,
    color: b.color,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    columnCount: b.columns.length,
    totalTasks: b.columns.reduce((sum, col) => sum + col.tasks.length, 0),
  }));

  return NextResponse.json(result);
}

// POST /api/tasks/boards — create a board + default columns
export async function POST(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [newBoard] = await db
    .insert(boards)
    .values({ userId: actor.id, workspaceId: actor.workspaceId, name: parsed.data.name, color: parsed.data.color })
    .returning();

  // Auto-create default columns
  const colInserts = DEFAULT_COLUMNS.map((name, idx) => ({
    boardId: newBoard.id,
    name,
    position: idx,
  }));
  const newColumns = await db.insert(boardColumns).values(colInserts).returning();

  return NextResponse.json(
    { board: newBoard, columns: newColumns },
    { status: 201 }
  );
}
