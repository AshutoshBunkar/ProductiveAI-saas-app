import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, boardColumns, users } from "@/db";
import { updateColumnSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// PATCH /api/tasks/columns/[columnId] — rename column
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const id = parseInt(columnId, 10);

  const body = await req.json();
  const parsed = updateColumnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [updated] = await db
    .update(boardColumns)
    .set(parsed.data)
    .where(eq(boardColumns.id, id))
    .returning();

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// DELETE /api/tasks/columns/[columnId] — delete column (cascades tasks)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ columnId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { columnId } = await params;
  const id = parseInt(columnId, 10);

  await db.delete(boardColumns).where(eq(boardColumns.id, id));
  return NextResponse.json({ success: true });
}
