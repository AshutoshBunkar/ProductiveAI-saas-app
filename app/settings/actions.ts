"use server";

import { db, userSettings, taskCategories, tasks } from "@/db";
import { currentActor } from "@/db/access";
import { and, eq, asc, notExists, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { categorySchema, preferences, preferencePatch, notifications, type Preferences } from "./preferences";

async function owner() {
  const actor = await currentActor();
  if (!actor) throw new Error("Sign in to manage settings.");
  return actor.id;
}

export async function getUserSettings() {
  const id = await owner();
  const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, id));
  return { ...preferences(row), notificationSettings: notifications(row?.notificationSettings) };
}

export async function updateUserSettings(input: Partial<Preferences>) {
  const userId = await owner();
  const data = preferencePatch.parse(input);
  const [row] = await db.insert(userSettings).values({ userId, ...data })
    .onConflictDoUpdate({ target: userSettings.userId, set: { ...data, updatedAt: new Date() } })
    .returning();
  revalidatePath("/calendar", "layout");
  return preferences(row);
}

const categoryId = z.number().int().positive().max(2147483647);
const fields = { id: taskCategories.id, name: taskCategories.name, color: taskCategories.color, slug: taskCategories.slug };

export async function getSettingsCategories() {
  return db.select(fields).from(taskCategories).where(eq(taskCategories.userId, await owner()))
    .orderBy(asc(taskCategories.id));
}

export async function createSettingsCategory(input: {name: string; color: string}) {
  const userId = await owner();
  const data = categorySchema.parse(input);
  const [row] = await db.insert(taskCategories).values({
    ...data, userId, moduleType: "calendar", slug: "custom-" + crypto.randomUUID(),
  }).returning(fields);
  revalidatePath("/calendar", "layout");
  return row;
}

export async function updateSettingsCategory(id: number, input: {name: string; color: string}) {
  const userId = await owner();
  // Task references use the slug, which stays stable across renames.
  const [row] = await db.update(taskCategories).set(categorySchema.parse(input))
    .where(and(eq(taskCategories.id, categoryId.parse(id)), eq(taskCategories.userId, userId)))
    .returning(fields);
  if (!row) throw new Error("Category unavailable.");
  revalidatePath("/calendar", "layout");
  return row;
}

export async function deleteSettingsCategory(id: number) {
  const userId = await owner();
  const [row] = await db.delete(taskCategories).where(and(
    eq(taskCategories.id, categoryId.parse(id)), eq(taskCategories.userId, userId),
    notExists(db.select({ one: sql`1` }).from(tasks).where(and(
      eq(tasks.userId, userId), eq(tasks.categorySlug, taskCategories.slug),
    ))),
  )).returning({id: taskCategories.id});
  if (row) revalidatePath("/calendar", "layout");
  return { success: !!row };
}
