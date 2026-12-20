import { db, userSettings } from "@/db";
import { actorFor } from "@/db/access";
import { eq } from "drizzle-orm";
import { preferences } from "@/app/settings/preferences";

export async function aiPreferences(id: number) {
  const [row] = await db.select({
    aiFeaturesEnabled: userSettings.aiFeaturesEnabled,
    aiTone: userSettings.aiTone,
    aiBehavior: userSettings.aiBehavior,
    defaultTaskPriority: userSettings.defaultTaskPriority,
  }).from(userSettings).where(eq(userSettings.userId,id));
  return preferences(row);
}

export async function aiAllowed(clerkId: string) {
  const actor = await actorFor(clerkId);
  return !!actor && (await aiPreferences(actor.id)).aiFeaturesEnabled;
}
