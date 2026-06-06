"use server";

import { currentUser } from "@clerk/nextjs/server";
import { eq, desc, and } from "drizzle-orm";
import { db, spaces, pages, users } from "@/db";

// Helper: resolve Clerk user -> DB user id
async function getDbUserId(): Promise<number | null> {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkUser.id),
    columns: { id: true },
  });
  return dbUser?.id ?? null;
}

// Spaces Actions
export async function getSpaces() {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.query.spaces.findMany({
    where: eq(spaces.userId, userId),
    orderBy: [desc(spaces.updatedAt)],
    with: {
      pages: {
        columns: { id: true }
      }
    }
  });
}

export async function createSpace(data: { name: string; description?: string; color: string }) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const [newSpace] = await db.insert(spaces).values({
    userId,
    name: data.name,
    description: data.description,
    color: data.color,
  }).returning();

  return newSpace;
}

export async function toggleSpaceFavorite(spaceId: number, isFavorite: boolean) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const [updated] = await db.update(spaces)
    .set({ isFavorite })
    .where(and(eq(spaces.id, spaceId), eq(spaces.userId, userId)))
    .returning();

  return updated;
}

// Pages Actions
export async function getSpaceWithPages(spaceId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const space = await db.query.spaces.findFirst({
    where: and(eq(spaces.id, spaceId), eq(spaces.userId, userId)),
  });

  if (!space) throw new Error("Space not found");

  const spacePages = await db.query.pages.findMany({
    where: and(eq(pages.spaceId, spaceId), eq(pages.userId, userId)),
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
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const [newPage] = await db.insert(pages).values({
    userId,
    spaceId: data.spaceId,
    title: data.title,
    type: data.type,
    content: null,
  }).returning();

  // Update space updatedAt
  await db.update(spaces).set({ updatedAt: new Date() }).where(eq(spaces.id, data.spaceId));

  return newPage;
}

export async function togglePageFavorite(pageId: number, isFavorite: boolean) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const [updated] = await db.update(pages)
    .set({ isFavorite })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();

  return updated;
}

export async function updatePageContent(pageId: number, content: any) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const [updated] = await db.update(pages)
    .set({ content, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();

  return updated;
}

export async function getPage(pageId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const page = await db.query.pages.findFirst({
    where: and(eq(pages.id, pageId), eq(pages.userId, userId)),
    with: {
      space: true,
      user: true,
    }
  });

  if (!page) throw new Error("Page not found");

  return page;
}

// --- New Actions for Pages & Spaces ---

export async function deleteSpace(spaceId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  // Drizzle cascade will handle pages if configured, otherwise we just delete
  await db.delete(spaces)
    .where(and(eq(spaces.id, spaceId), eq(spaces.userId, userId)));
}

export async function deletePage(pageId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  await db.delete(pages)
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)));
}

export async function archiveSpace(spaceId: number, isArchived: boolean) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ isArchived, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), eq(spaces.userId, userId)))
    .returning();
}

export async function archivePage(pageId: number, isArchived: boolean) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ isArchived, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();
}

export async function renameSpace(spaceId: number, name: string) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ name, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), eq(spaces.userId, userId)))
    .returning();
}

export async function renamePage(pageId: number, title: string) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();
}

export async function updateSpaceColor(spaceId: number, color: string) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(spaces)
    .set({ color, updatedAt: new Date() })
    .where(and(eq(spaces.id, spaceId), eq(spaces.userId, userId)))
    .returning();
}

export async function updatePageColor(pageId: number, color: string) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ color, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();
}

export async function movePage(pageId: number, targetSpaceId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  return await db.update(pages)
    .set({ spaceId: targetSpaceId, updatedAt: new Date() })
    .where(and(eq(pages.id, pageId), eq(pages.userId, userId)))
    .returning();
}

export async function duplicateSpace(spaceId: number) {
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const existingSpace = await db.query.spaces.findFirst({
    where: and(eq(spaces.id, spaceId), eq(spaces.userId, userId)),
    with: {
      pages: true,
    }
  });

  if (!existingSpace) throw new Error("Space not found");

  const [newSpace] = await db.insert(spaces).values({
    userId,
    name: existingSpace.name + " (Copy)",
    description: existingSpace.description,
    color: existingSpace.color,
    icon: existingSpace.icon,
  }).returning();

  if (existingSpace.pages.length > 0) {
    const newPages = existingSpace.pages.map(p => ({
      userId,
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
  const userId = await getDbUserId();
  if (!userId) throw new Error("Unauthorized");

  const existingPage = await db.query.pages.findFirst({
    where: and(eq(pages.id, pageId), eq(pages.userId, userId)),
  });

  if (!existingPage) throw new Error("Page not found");

  const [newPage] = await db.insert(pages).values({
    userId,
    spaceId: existingPage.spaceId,
    title: existingPage.title + " (Copy)",
    type: existingPage.type,
    content: existingPage.content,
    color: existingPage.color,
  }).returning();

  return newPage;
}

