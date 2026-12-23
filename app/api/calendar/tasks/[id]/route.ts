import { schedulingStatus } from "@/features/tasks/taskRules";
import { actorFor, visibleTasks, validLinks } from "@/db/access";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { eq, and, gte, lt } from "drizzle-orm";
import { z } from "zod";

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

const updateTaskSchema = z.object({
  expectedUpdatedAt: z.iso.datetime().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  categorySlug: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"] as const).optional(),
  color: z.string().optional().nullable(),
  status: z.enum(["draft", "scheduled", "in_progress", "completed", "cancelled"] as const).optional(),
  scheduledDate: z.iso.date().optional().nullable(),
  reminderDate: z.iso.date().optional().nullable(),
  reminderTime: z.iso.time({ precision: -1 }).or(z.literal("")).optional().nullable(),
  dueDate: z.iso.date().optional().nullable(),
  calendarSync: z.boolean().optional(),
  columnId: z.never().optional(), // Board moves require the dedicated move endpoint.
  linkedNoteId: z.number().int().optional().nullable(),
});

// ─── PUT /api/calendar/tasks/[id] ────────────────────────────────────────────

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await actorFor(clerkId);
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { id } = await params;
    const taskId = Number(id);

    if (!/^[1-9]\d{0,9}$/.test(id) || taskId > 2147483647) {
      return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
    }

    // Verify ownership
    const [existing] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), visibleTasks(dbUser, true)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const patch = parsed.data;
    const reminderTime = patch.reminderTime === undefined ? existing.reminderTime : patch.reminderTime;
    const reminderDate = patch.reminderDate === undefined ? existing.reminderDate : patch.reminderDate;
    if (reminderTime && !reminderDate) return NextResponse.json({error:"Choose a reminder date"}, {status:400});

    // PostgreSQL timestamps can have finer precision than the client's ISO milliseconds.
    const expected = patch.expectedUpdatedAt ? new Date(patch.expectedUpdatedAt) : null;
    const version = expected ? and(gte(tasks.updatedAt, expected), lt(tasks.updatedAt, new Date(expected.getTime()+1))) : undefined;
    const now = new Date(Math.max(Date.now(), (existing.updatedAt?.getTime() ?? 0) + 1));

    // Build update set — only include defined fields
    const updateSet: Record<string, unknown> = { updatedAt: now };
    if (patch.title !== undefined) updateSet.title = patch.title;
    if (patch.description !== undefined) updateSet.description = patch.description;
    if (patch.categorySlug !== undefined) updateSet.categorySlug = patch.categorySlug;
    if (patch.priority !== undefined) updateSet.priority = patch.priority;
    if (patch.color !== undefined) updateSet.color = patch.color;
    const date = patch.scheduledDate === undefined ? existing.scheduledDate : patch.scheduledDate;
    const status = existing.columnId ? existing.status : patch.status ?? existing.status;
    updateSet.status = schedulingStatus(status, date);
    if (patch.calendarSync !== undefined) updateSet.calendarSync = patch.calendarSync;
    if (!await validLinks(dbUser, patch)) {
      return NextResponse.json({ error: "Invalid page link" }, { status: 403 });
    }
    if (patch.linkedNoteId !== undefined) updateSet.linkedNoteId = patch.linkedNoteId;
    if ("scheduledDate" in patch) updateSet.scheduledDate = patch.scheduledDate ?? null;
    if ("reminderDate" in patch) updateSet.reminderDate = patch.reminderDate ?? null;
    if ("reminderTime" in patch) updateSet.reminderTime = patch.reminderTime || null;
    if ("dueDate" in patch) updateSet.dueDate = patch.dueDate ?? null;

    const [updated] = await db
      .update(tasks)
      .set(updateSet)
      .where(and(eq(tasks.id, taskId), visibleTasks(dbUser, true), version))
      .returning();

    if (!updated) return NextResponse.json({error:"This task changed. Copy your edits, then reopen the latest version."}, {status:409});

    return NextResponse.json(normalizeTask(updated));
  } catch (error) {
    console.error("[PUT /api/calendar/tasks/[id]]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/calendar/tasks/[id] ─────────────────────────────────────────

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await actorFor(clerkId);
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { id } = await params;
    const taskId = Number(id);

    if (!/^[1-9]\d{0,9}$/.test(id) || taskId > 2147483647) {
      return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
    }

    // Verify ownership
    const [existing] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), visibleTasks(dbUser, true)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await db
      .delete(tasks)
      .where(and(eq(tasks.id, taskId), visibleTasks(dbUser, true)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/calendar/tasks/[id]]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
