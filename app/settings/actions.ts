"use server";

import { db, userSettings, taskCategories, users } from "@/db";
import { eq, and } from "drizzle-orm";
import { auth, currentUser } from "@clerk/nextjs/server";

export async function getUserSettings() {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  // Get the internal user
  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  let settings = await db.query.userSettings.findFirst({
    where: eq(userSettings.userId, userRecord.id),
  });

  if (!settings) {
    // Create default settings if they don't exist
    [settings] = await db.insert(userSettings).values({
      userId: userRecord.id,
    }).returning();
  }

  return settings;
}

export async function updateUserSettings(data: Partial<typeof userSettings.$inferInsert>) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  const updatedSettings = await db
    .update(userSettings)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(userSettings.userId, userRecord.id))
    .returning();

  return updatedSettings[0];
}

export async function getSettingsCategories(moduleType?: string) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  const conditions = [eq(taskCategories.userId, userRecord.id)];
  
  if (moduleType) {
    conditions.push(eq(taskCategories.moduleType, moduleType));
  }

  const categories = await db.query.taskCategories.findMany({
    where: and(...conditions),
  });

  return categories;
}

export async function createSettingsCategory(data: { name: string; slug: string; color?: string; icon?: string; moduleType: string }) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  const newCategory = await db
    .insert(taskCategories)
    .values({
      userId: userRecord.id,
      name: data.name,
      slug: data.slug,
      color: data.color || "#94a3b8",
      icon: data.icon || "tag",
      moduleType: data.moduleType,
    })
    .returning();

  return newCategory[0];
}

export async function updateSettingsCategory(id: number, data: Partial<{ name: string; slug: string; color: string; icon: string }>) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  const updatedCategory = await db
    .update(taskCategories)
    .set(data)
    .where(and(eq(taskCategories.id, id), eq(taskCategories.userId, userRecord.id)))
    .returning();

  return updatedCategory[0];
}

export async function deleteSettingsCategory(id: number) {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    throw new Error("Unauthorized");
  }

  const userRecord = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!userRecord) {
    throw new Error("User not found");
  }

  await db
    .delete(taskCategories)
    .where(and(eq(taskCategories.id, id), eq(taskCategories.userId, userRecord.id)));
    
  return { success: true };
}
