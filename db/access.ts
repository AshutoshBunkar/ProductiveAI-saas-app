import { auth } from "@clerk/nextjs/server";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { and, eq, inArray, isNull, notInArray, or } from "drizzle-orm";
import { db, boards, boardColumns, boardMembers, labels, pages, tasks, users, userSettings, workspaceMembers } from "@/db";

export type Actor = { id: number; workspaceId: number | null };

// Only a current membership can select a workspace. NULL is the personal area.
export async function actorFor(clerkId: string) {
  const [actor] = await db.select({
    id: users.id, name: users.name, imageUrl: users.imageUrl, email: users.email, workspaceId: workspaceMembers.workspaceId,
  }).from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .leftJoin(workspaceMembers, and(
      eq(workspaceMembers.userId, users.id),
      eq(workspaceMembers.workspaceId, userSettings.activeWorkspaceId),
    ))
    .where(eq(users.clerkId, clerkId)).limit(1);
  return actor ?? null;
}

export async function currentActor() {
  const { userId } = await auth();
  return userId ? actorFor(userId) : null;
}

export function inWorkspace(column: AnyPgColumn<{ data: number }>, actor: Actor) {
  return actor.workspaceId === null ? isNull(column) : eq(column, actor.workspaceId);
}

// Membership was checked by actorFor. Only Personal needs a creator filter.
export function contentScope(table: { workspaceId: AnyPgColumn<{ data: number }>; userId: AnyPgColumn<{ data: number }> }, actor: Actor) {
  return and(inWorkspace(table.workspaceId, actor), actor.workspaceId === null ? eq(table.userId, actor.id) : undefined);
}

export function boardScope(actor: Actor, mode: "read" | "edit" | "owner" = "read") {
  const owned = eq(boards.userId, actor.id);
  if (actor.workspaceId !== null && mode !== "owner") {
    const restricted = db.select({ id: boardMembers.boardId }).from(boardMembers)
      .where(and(eq(boardMembers.userId, actor.id), eq(boardMembers.role, "viewer")));
    return and(inWorkspace(boards.workspaceId, actor),
      mode === "edit" ? or(owned, notInArray(boards.id, restricted)) : undefined);
  }
  const shared = db.select({ id: boardMembers.boardId }).from(boardMembers).where(and(
    eq(boardMembers.userId, actor.id),
    mode === "edit" ? eq(boardMembers.role, "editor") : inArray(boardMembers.role, ["editor", "viewer"]),
  ));
  return and(inWorkspace(boards.workspaceId, actor),
    mode === "owner" ? owned : or(owned, inArray(boards.id, shared)));
}

export async function boardRole(actor: Actor, boardId: number) {
  if (!Number.isInteger(boardId) || boardId < 1 || boardId > 2147483647) return null;
  const [row] = await db.select({ owner: boards.userId, role: boardMembers.role })
    .from(boards).leftJoin(boardMembers, and(
      eq(boardMembers.boardId, boards.id), eq(boardMembers.userId, actor.id),
    )).where(and(eq(boards.id, boardId), inWorkspace(boards.workspaceId, actor))).limit(1);
  if (!row) return null;
  if (row.owner === actor.id) return "owner";
  return row.role === "editor" || row.role === "viewer" ? row.role : actor.workspaceId === null ? null : "editor";
}

export function editableColumns(actor: Actor) {
  return inArray(boardColumns.boardId, db.select({ id: boards.id }).from(boards).where(boardScope(actor, "edit")));
}

// Assistant mutations and personal reminder delivery remain limited to the creator.
export function personalTasks(actor: Actor, write = false) {
  return and(eq(tasks.userId, actor.id), visibleTasks(actor, write));
}

export function visibleTasks(actor: Actor, write = false) {
  const allowed = db.select({ id: boardColumns.id }).from(boardColumns)
    .innerJoin(boards, eq(boards.id, boardColumns.boardId))
    .where(boardScope(actor, write ? "edit" : "read"));
  return and(contentScope(tasks, actor),
    or(isNull(tasks.columnId), inArray(tasks.columnId, allowed)));
}

export function editableTasks(actor: Actor) {
  return and(inWorkspace(tasks.workspaceId, actor), inArray(tasks.columnId,
    db.select({ id: boardColumns.id }).from(boardColumns).where(editableColumns(actor))));
}

export async function canMove(actor: Actor, taskId: number, target: number) {
  const [source] = await db.select({ boardId: boardColumns.boardId }).from(tasks)
    .innerJoin(boardColumns, eq(tasks.columnId, boardColumns.id))
    .where(and(eq(tasks.id, taskId), editableTasks(actor))).limit(1);
  if (!source) return false;
  return !!await db.query.boardColumns.findFirst({
    where: and(eq(boardColumns.id, target), eq(boardColumns.boardId, source.boardId)),
  });
}

export async function validLinks(actor: Actor, data: { labelIds?: number[]; linkedNoteId?: number | null }) {
  if (data.linkedNoteId != null && !await db.query.pages.findFirst({
    where: and(eq(pages.id, data.linkedNoteId), contentScope(pages, actor)),
    columns: { id: true },
  })) return false;
  if (!data.labelIds?.length) return true;
  const found = await db.select({ id: labels.id }).from(labels)
    .where(and(eq(labels.userId, actor.id), inArray(labels.id, data.labelIds)));
  return found.length === data.labelIds.length;
}
