"use server";

import { actorFor, inWorkspace } from "@/db/access";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { pages, spaces } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function getDynamicSidebarData() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return { success: false, error: "Unauthorized" };

    const dbUser = await actorFor(clerkId);

    if (!dbUser) return { success: false, error: "User not found" };

    const visibleSpace = and(eq(spaces.userId, dbUser.id), inWorkspace(spaces.workspaceId, dbUser), eq(spaces.isArchived, false));
    const visiblePage = and(eq(pages.userId, dbUser.id), inWorkspace(pages.workspaceId, dbUser), eq(pages.isArchived, false), visibleSpace);

    const recentPagesRaw = await db
      .select({ id: pages.id, spaceId: pages.spaceId, title: pages.title })
      .from(pages)
      .innerJoin(spaces, eq(pages.spaceId, spaces.id))
      .where(visiblePage)
      .orderBy(desc(pages.updatedAt))
      .limit(3);

    const favoritePagesRaw = await db
      .select({ id: pages.id, spaceId: pages.spaceId, title: pages.title })
      .from(pages)
      .innerJoin(spaces, eq(pages.spaceId, spaces.id))
      .where(and(visiblePage, eq(pages.isFavorite, true)))
      .orderBy(desc(pages.updatedAt))
      .limit(3);

    const recentSpacesRaw = await db
      .select({ id: spaces.id, name: spaces.name, color: spaces.color })
      .from(spaces)
      .where(visibleSpace)
      .orderBy(desc(spaces.updatedAt))
      .limit(3);

    return {
      success: true,
      data: {
        recentPages: recentPagesRaw,
        favoritePages: favoritePagesRaw,
        recentSpaces: recentSpacesRaw,
      },
    };
  } catch (error) {
    console.error("Failed to fetch sidebar data:", error);
    return { success: false, error: "Internal error" };
  }
}
