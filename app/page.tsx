import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, tasks, boards, boardColumns, conversations, pages, spaces, workspaces } from "@/db";
import { actorFor, boardScope, inWorkspace, personalTasks } from "@/db/access";
import { DashboardClient } from "./components/DashboardClient";
import AppShell from "./components/AppShell";

export default async function HomePage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const actor = await actorFor(userId);
  if (!actor) redirect("/sync-user");

  // Read only the metadata used by the dashboard. Never fetch document bodies or chat text.
  const [workspace, myTasks, kanban, folders, documents, chatCount] = await Promise.all([
    actor.workspaceId === null ? null : db.query.workspaces.findFirst({
      where: eq(workspaces.id, actor.workspaceId), columns: { name: true },
    }),
    db.select({
      id: tasks.id, title: tasks.title, status: tasks.status, priority: tasks.priority,
      scheduledDate: tasks.scheduledDate, dueDate: tasks.dueDate, reminderDate: tasks.reminderDate,
      reminderTime: tasks.reminderTime, updatedAt: tasks.updatedAt, boardId: boardColumns.boardId,
    }).from(tasks).leftJoin(boardColumns, eq(boardColumns.id, tasks.columnId)).where(personalTasks(actor)),
    db.select({ id: boards.id, title: boards.name, updatedAt: boards.updatedAt })
      .from(boards).where(boardScope(actor)),
    db.select({ id: spaces.id, title: spaces.name, updatedAt: spaces.updatedAt })
      .from(spaces).where(and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor), eq(spaces.isArchived, false))),
    db.select({ id: pages.id, title: pages.title, updatedAt: pages.updatedAt, spaceId: pages.spaceId })
      .from(pages).innerJoin(spaces, eq(spaces.id, pages.spaceId))
      .where(and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor), eq(pages.isArchived, false),
        eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor), eq(spaces.isArchived, false))),
    db.$count(conversations, and(eq(conversations.userId, actor.id), inWorkspace(conversations.workspaceId, actor))),
  ]);

  return (
    <AppShell>
      <DashboardClient key={`${userId}:${actor.workspaceId}`} data={{
        userId, workspaceId: actor.workspaceId, workspaceName: workspace?.name ?? "Personal",
        firstName: actor.name?.trim().split(/\s+/)[0], tasks: myTasks,
        boards: kanban, spaces: folders, pages: documents, chatCount,
      }} />
    </AppShell>
  );
}
