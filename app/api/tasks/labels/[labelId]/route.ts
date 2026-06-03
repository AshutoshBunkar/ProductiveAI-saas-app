import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db, labels, users } from "@/db";
import { updateLabelSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// PATCH /api/tasks/labels/[labelId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ labelId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { labelId } = await params;
  const id = parseInt(labelId, 10);

  const body = await req.json();
  const parsed = updateLabelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [updated] = await db
    .update(labels)
    .set(parsed.data)
    .where(and(eq(labels.id, id), eq(labels.userId, userId)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// DELETE /api/tasks/labels/[labelId]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ labelId: string }> }
) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { labelId } = await params;
  const id = parseInt(labelId, 10);

  await db.delete(labels).where(and(eq(labels.id, id), eq(labels.userId, userId)));
  return NextResponse.json({ success: true });
}
