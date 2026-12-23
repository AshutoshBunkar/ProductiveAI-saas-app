import { schedulingStatus } from "@/features/tasks/taskRules";
import { actorFor, visibleTasks } from "@/db/access";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { eq, and, sql, or, isNull, isNotNull, ne } from "drizzle-orm";
import { z } from "zod";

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
    columnId: t.columnId ?? undefined,
    position: t.position ?? undefined,
    calendarSync: t.calendarSync,
    linkedNoteId: t.linkedNoteId ?? undefined,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt ? t.updatedAt.toISOString() : t.createdAt.toISOString(),
  };
}

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  categorySlug: z.string().default("work"),
  priority: z.enum(["low", "medium", "high", "urgent"] as const).default("medium"),
  color: z.string().optional().nullable(),
  status: z.enum(["draft", "scheduled", "in_progress", "completed", "cancelled"] as const).default("draft"),
  scheduledDate: z.iso.date().optional().nullable(),
  reminderDate: z.iso.date().optional().nullable(),
  reminderTime: z.iso.time({ precision: -1 }).or(z.literal("")).optional().nullable(),
  dueDate: z.iso.date().optional().nullable(),
  calendarSync: z.boolean().optional(),
});

// ─── Calendar context /api/calendar/tasks ──────────────────────────────────────────────────

function scopeChanged(request: Request, actor: {id: number; workspaceId: number | null}) {
  return request.headers?.get("x-calendar-scope") !== actor.id + ":" + (actor.workspaceId ?? "personal");
}

function workspaceConflict() {
  return NextResponse.json({ error: "Workspace changed. Return to the original workspace in the other tab before retrying." }, { status: 409 });
}

export async function GET(request: Request) {
  try {
    const { userId: clerkId } = await auth();

    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await actorFor(clerkId);
    if (!dbUser) {
      return NextResponse.json([]);
    }

    if (scopeChanged(request, dbUser)) return workspaceConflict();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const month = searchParams.get("month"); // "YYYY-MM"
    const date = searchParams.get("date");   // "YYYY-MM-DD"

    // Build conditions — show calendar tasks OR board tasks with calendarSync = true
    const conditions = [
      visibleTasks(dbUser), ne(tasks.status, "cancelled"),
      or(isNull(tasks.columnId), eq(tasks.calendarSync, true), isNotNull(tasks.scheduledDate), isNotNull(tasks.dueDate)),
    ];
    const day = sql`coalesce(${tasks.scheduledDate}, ${tasks.dueDate})`;

    if (statusFilter) {
      const status = createTaskSchema.shape.status.safeParse(statusFilter);
      if (!status.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      conditions.push(eq(tasks.status, status.data));
    }
    if (date) {
      if (!z.iso.date().safeParse(date).success) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
      conditions.push(sql`${day} = ${date}::date`);
    } else if (month) {
      if (!z.iso.date().safeParse(month + "-01").success) return NextResponse.json({ error: "Invalid month" }, { status: 400 });
      conditions.push(sql`to_char(${day}, 'YYYY-MM') = ${month}`);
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

    const dbUser = await actorFor(clerkId);
    if (!dbUser) {
      return NextResponse.json(
        { error: "User not found. Please visit /sync-user first." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.reminderTime && !data.reminderDate) return NextResponse.json({ error: "Choose a reminder date" }, { status: 400 });
    if (scopeChanged(request, dbUser)) return workspaceConflict();
    const now = new Date();

    const [created] = await db
      .insert(tasks)
      .values({
        userId: dbUser.id,
        workspaceId: dbUser.workspaceId,
        title: data.title,
        description: data.description ?? null,
        categorySlug: data.categorySlug,
        priority: data.priority,
        color: data.color ?? "default",
        status: schedulingStatus(data.status, data.scheduledDate),
        scheduledDate: data.scheduledDate ?? null,
        reminderDate: data.reminderDate ?? null,
        reminderTime: data.reminderTime || null,
        dueDate: data.dueDate ?? null,
        calendarSync: data.calendarSync ?? false,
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
