import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db, boardColumns, boards, users } from "@/db";
import { createColumnSchema, updateColumnSchema, reorderColumnsSchema } from "@/features/tasks/validators";
import { MAX_COLUMNS } from "@/features/tasks/constants";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// POST /api/tasks/columns — create column in a board
export async function POST(req: NextRequest) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createColumnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  // Verify board ownership
  const board = await db.query.boards.findFirst({
    where: and(eq(boards.id, parsed.data.boardId), eq(boards.userId, userId)),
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
