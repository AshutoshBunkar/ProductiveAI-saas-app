"use server";

import { currentActor, inWorkspace } from "@/db/access";
import { eq, desc, and, gte, lt, inArray } from "drizzle-orm";
import { db, spaces, pages } from "@/db";

import { pageTemplate } from "./pageTemplates";

// Spaces Actions
export async function getSpaces() {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.query.spaces.findMany({
    where: and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor)),
    orderBy: [desc(spaces.updatedAt)],
    with: {
      pages: {
        where: and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor)),
        columns: { id: true }
      }
    }
  });
}

export async function createSpace(data: { name: string; description?: string; color: string }) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const [newSpace] = await db.insert(spaces).values({
    userId: actor.id,
    workspaceId: actor.workspaceId,
    name: data.name,
    description: data.description,
    color: data.color,
  }).returning();

  return newSpace;
}

export async function toggleSpaceFavorite(spaceId: number, isFavorite: boolean) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const [updated] = await db.update(spaces)
    .set({ isFavorite })
    .where(and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))))
    .returning();

  return updated;
}

// Pages Actions
export async function getSpaceWithPages(spaceId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const space = await db.query.spaces.findFirst({
    where: and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))),
  });

  if (!space) throw new Error("Space not found");

  const spacePages = await db.query.pages.findMany({
    where: and(eq(pages.spaceId, spaceId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))),
    orderBy: [desc(pages.updatedAt)],
    with: {
      user: {
        columns: { name: true, imageUrl: true }
      }
    }
  });

  return { space, pages: spacePages };
}

export async function createPage(data: { spaceId: number; title: string; type: string }) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  if (!data.title.trim()) throw new Error("Title required");
  const parent = and(eq(spaces.isArchived, false), eq(spaces.id, data.spaceId), eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor));
  if (!await db.query.spaces.findFirst({ where: parent })) throw new Error("Space not found");

  const [newPage] = await db.insert(pages).values({
    userId: actor.id,
    workspaceId: actor.workspaceId,
    spaceId: data.spaceId,
    title: data.title.trim(),
    type: data.type,
    content: pageTemplate(data.type),
  }).returning();

  // Update space updatedAt
  await db.update(spaces).set({ updatedAt: new Date() }).where(parent);

  return newPage;
}

export async function togglePageFavorite(pageId: number, isFavorite: boolean) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const [updated] = await db.update(pages)
    .set({ isFavorite })
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))))
    .returning();

  return updated;
}

export async function updatePageContent(pageId: number, expected: number, title: string, content: unknown) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");
  if (!Number.isSafeInteger(pageId) || pageId < 1 || !Number.isSafeInteger(expected) ||
      typeof title !== "string" || !title.trim() ||
      !content || typeof content !== "object" || !("type" in content) || content.type !== "doc") {
    throw new Error("Invalid page");
  }
  const activeSpaces = db.select({ id: spaces.id }).from(spaces).where(and(
    eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor), eq(spaces.isArchived, false),
  ));
  // Postgres defaults may include microseconds. JS Date preserves milliseconds.
  const [updated] = await db.update(pages)
    .set({ title: title.trim(), content, updatedAt: new Date(Math.max(Date.now(), expected + 1)) })
    .where(and(eq(pages.id, pageId), eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor),
      eq(pages.isArchived, false), inArray(pages.spaceId, activeSpaces),
      gte(pages.updatedAt, new Date(expected)), lt(pages.updatedAt, new Date(expected + 1))))
    .returning({ updatedAt: pages.updatedAt });

  return updated?.updatedAt.getTime() ?? null;
}

export async function getPage(pageId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const page = await db.query.pages.findFirst({
    where: and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))),
    with: {
      space: true,
      user: { columns: { name: true, imageUrl: true } },
    }
  });

  if (!page || page.space.userId !== actor.id || page.space.workspaceId !== actor.workspaceId) return null;

  return page;
}

// --- New Actions for Pages & Spaces ---

export async function deleteSpace(spaceId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  // Drizzle cascade will handle pages if configured, otherwise we just delete
  return db.delete(spaces)
    .where(and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor)))).returning({ id: spaces.id });
}

export async function deletePage(pageId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return db.delete(pages)
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor)))).returning({ id: pages.id });
}

export async function archiveSpace(spaceId: number, isArchived: boolean) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ isArchived, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))))
    .returning();
}

export async function archivePage(pageId: number, isArchived: boolean) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ isArchived, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))))
    .returning();
}

export async function renameSpace(spaceId: number, name: string) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ name, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))))
    .returning();
}

export async function renamePage(pageId: number, title: string) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))))
    .returning();
}

export async function updateSpaceColor(spaceId: number, color: string) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ color, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))))
    .returning();
}

export async function updatePageColor(pageId: number, color: string) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ color, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))))
    .returning();
}

export async function movePage(pageId: number, targetSpaceId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  if (!await db.query.spaces.findFirst({
    where: and(eq(spaces.id, targetSpaceId), eq(spaces.isArchived, false), eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor)),
  })) throw new Error("Space not found");
  return await db.update(pages)
    .set({ spaceId: targetSpaceId, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))))
    .returning();
}

export async function duplicateSpace(spaceId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const existingSpace = await db.query.spaces.findFirst({
    where: and(eq(spaces.id, spaceId), and(eq(spaces.userId, actor.id), inWorkspace(spaces.workspaceId, actor))),
    with: {
      pages: { where: and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor)) },
    }
  });

  if (!existingSpace) throw new Error("Space not found");

  const [newSpace] = await db.insert(spaces).values({
    userId: actor.id,
    workspaceId: actor.workspaceId,
    name: existingSpace.name + " (Copy)",
    description: existingSpace.description,
    color: existingSpace.color,
    icon: existingSpace.icon,
  }).returning();

  if (existingSpace.pages.length > 0) {
    const newPages = existingSpace.pages.map(p => ({
      userId: actor.id,
      workspaceId: actor.workspaceId,
      spaceId: newSpace.id,
      title: p.title,
      type: p.type,
      content: p.content,
      color: p.color,
    }));
    await db.insert(pages).values(newPages);
  }

  return newSpace;
}

export async function duplicatePage(pageId: number) {
  const actor = await currentActor();
  if (!actor) throw new Error("Unauthorized");

  const existingPage = await db.query.pages.findFirst({
    where: and(eq(pages.id, pageId), and(eq(pages.userId, actor.id), inWorkspace(pages.workspaceId, actor))),
  });

  if (!existingPage) throw new Error("Page not found");

  const [newPage] = await db.insert(pages).values({
    userId: actor.id,
    workspaceId: actor.workspaceId,
    spaceId: existingPage.spaceId,
    title: existingPage.title + " (Copy)",
    type: existingPage.type,
    content: existingPage.content,
    color: existingPage.color,
  }).returning();

  return newPage;
}

