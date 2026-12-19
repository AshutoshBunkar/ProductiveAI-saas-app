"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { pages, spaces, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function getDynamicSidebarData() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return { success: false, error: "Unauthorized" };

    const dbUser = await db.query.users.findFirst({
      where: eq(users.clerkId, clerkId),
    });

    if (!dbUser) return { success: false, error: "User not found" };

    const recentPagesRaw = await db
      .select({ id: pages.id, spaceId: pages.spaceId, title: pages.title })
      .from(pages)
      .where(eq(pages.userId, dbUser.id))
      .orderBy(desc(pages.updatedAt))
      .limit(3);

    const favoritePagesRaw = await db
      .select({ id: pages.id, spaceId: pages.spaceId, title: pages.title })
      .from(pages)
      .where(and(eq(pages.userId, dbUser.id), eq(pages.isFavorite, true)))
      .orderBy(desc(pages.updatedAt))
      .limit(3);

    const recentSpacesRaw = await db
      .select({ id: spaces.id, name: spaces.name, color: spaces.color })
      .from(spaces)
      .where(eq(spaces.userId, dbUser.id))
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
