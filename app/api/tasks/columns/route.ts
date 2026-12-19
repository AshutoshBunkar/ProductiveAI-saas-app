import { currentActor, boardScope } from "@/db/access";
import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, boardColumns, boards } from "@/db";
import { createColumnSchema } from "@/features/tasks/validators";
import { MAX_COLUMNS } from "@/features/tasks/constants";


// POST /api/tasks/columns — create column in a board
export async function POST(req: NextRequest) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createColumnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  // Verify edit access
  const board = await db.query.boards.findFirst({
    where: and(eq(boards.id, parsed.data.boardId), boardScope(actor, "edit")),
    with: { columns: { columns: { id: true } } },
  });

  if (!board) return NextResponse.json({ error: "Board not found" }, { status: 404 });
  if (board.columns.length >= MAX_COLUMNS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_COLUMNS} columns per board` },
      { status: 400 }
    );
  }

  const position = board.columns.length;
  const [col] = await db
    .insert(boardColumns)
    .values({ boardId: parsed.data.boardId, name: parsed.data.name, position })
    .returning();

  return NextResponse.json(col, { status: 201 });
}
