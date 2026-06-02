import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { tasks, users } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";

// ─── Shared Helpers ───────────────────────────────────────────────────────────

async function getDbUser(clerkId: string) {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);
  return result[0] ?? null;
}

/** Normalize a DB task row to the frontend Task shape */
function normalizeTask(t: typeof tasks.$inferSelect) {
  return {
    id: String(t.id),
    userId: String(t.userId),
    title: t.title,
    description: t.description ?? undefined,
    categorySlug: t.categorySlug,
    priority: t.priority,
    color: t.color ?? undefined,
    status: t.status,
    scheduledDate: t.scheduledDate ?? undefined,
    reminderDate: t.reminderDate ?? undefined,
    reminderTime: t.reminderTime ?? undefined,
    dueDate: t.dueDate ?? undefined,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt ? t.updatedAt.toISOString() : t.createdAt.toISOString(),
  };
}

const createTaskSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  categorySlug: z.string().default("work"),
  priority: z.enum(["low", "medium", "high", "urgent"] as const).default("medium"),
  color: z.string().optional().nullable(),
  status: z.enum(["draft", "scheduled"] as const).default("draft"),
  scheduledDate: z.string().optional().nullable(),
  reminderDate: z.string().optional().nullable(),
  reminderTime: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

// ─── GET /api/calendar/tasks ──────────────────────────────────────────────────

export async function GET(request: Request) {
  try {
    const { userId: clerkId } = await auth();

    // Not signed in → return empty array (calendar works in local-only mode)
    if (!clerkId) {
      return NextResponse.json([]);
    }

    const dbUser = await getDbUser(clerkId);
    // User not yet synced → return empty array gracefully
    if (!dbUser) {
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const month = searchParams.get("month"); // "YYYY-MM"
    const date = searchParams.get("date");   // "YYYY-MM-DD"

    // Build conditions
    const conditions = [eq(tasks.userId, dbUser.id)];

    if (statusFilter) {
      conditions.push(
        eq(tasks.status, statusFilter as "draft" | "scheduled" | "completed" | "cancelled")
      );
    }
    if (date) {
      conditions.push(eq(tasks.scheduledDate, date));
    }
    if (month) {
      const [year, mon] = month.split("-");
      conditions.push(
        sql`DATE_PART('year', ${tasks.scheduledDate}) = ${Number(year)}`,
        sql`DATE_PART('month', ${tasks.scheduledDate}) = ${Number(mon)}`
      );
    }

    const result = await db
      .select()
      .from(tasks)
      .where(and(...conditions))
      .orderBy(tasks.createdAt);

    return NextResponse.json(result.map(normalizeTask));
  } catch (error) {
    console.error("[GET /api/calendar/tasks]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ─── POST /api/calendar/tasks ─────────────────────────────────────────────────

export async function POST(request: Request) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await getDbUser(clerkId);
    if (!dbUser) {
      return NextResponse.json(
        { error: "User not found. Please visit /sync-user first." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const now = new Date();

    const [created] = await db
      .insert(tasks)
      .values({
        userId: dbUser.id,
        title: data.title,
        description: data.description ?? null,
        categorySlug: data.categorySlug,
        priority: data.priority,
        color: data.color ?? "default",
        status: data.status,
        scheduledDate: data.scheduledDate ?? null,
        reminderDate: data.reminderDate ?? null,
        reminderTime: data.reminderTime || null,
        dueDate: data.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json(normalizeTask(created), { status: 201 });
  } catch (error) {
    console.error("[POST /api/calendar/tasks]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
