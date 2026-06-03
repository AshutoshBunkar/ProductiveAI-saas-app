import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, boards, boardColumns, users } from "@/db";
import { DEFAULT_COLUMNS } from "@/features/tasks/constants";
import { createBoardSchema } from "@/features/tasks/validators";

// Helper: resolve Clerk user → DB user id
async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// GET /api/tasks/boards — list all boards for the current user
export async function GET() {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userBoards = await db.query.boards.findMany({
    where: eq(boards.userId, userId),
    orderBy: (b, { asc }) => [asc(b.createdAt)],
    with: {
      columns: {
        orderBy: (c, { asc }) => [asc(c.position)],
        with: { tasks: { columns: { id: true } } },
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
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [newBoard] = await db
    .insert(boards)
    .values({ userId, name: parsed.data.name, color: parsed.data.color })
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
