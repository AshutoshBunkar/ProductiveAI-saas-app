import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, labels, users } from "@/db";
import { createLabelSchema } from "@/features/tasks/validators";

async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// GET /api/tasks/labels
export async function GET() {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userLabels = await db.query.labels.findMany({
    where: eq(labels.userId, userId),
    orderBy: (l, { asc }) => [asc(l.name)],
  });

  return NextResponse.json(userLabels);
}

// POST /api/tasks/labels
export async function POST(req: NextRequest) {
  const userId = await getDbUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createLabelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const [label] = await db
    .insert(labels)
    .values({ userId, name: parsed.data.name, color: parsed.data.color })
    .returning();

  return NextResponse.json(label, { status: 201 });
}
