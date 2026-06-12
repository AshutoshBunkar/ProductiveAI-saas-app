import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { users, userSettings } from "@/db/schema";

export async function PATCH(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { emailNotifications, taskReminders, aiNotifications, workspaceNotifications } = body;

    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.clerkId, clerkUser.id))
      .limit(1);

    if (!dbUser) {
      return new NextResponse("User not found in DB", { status: 404 });
    }

    const payload = {
      emailNotifications: Boolean(emailNotifications),
      taskReminders: Boolean(taskReminders),
      aiNotifications: Boolean(aiNotifications),
      workspaceNotifications: Boolean(workspaceNotifications),
    };

    // Upsert user settings if they don't exist
    const [existingSettings] = await db
      .select({ id: userSettings.id })
      .from(userSettings)
      .where(eq(userSettings.userId, dbUser.id))
      .limit(1);

    if (existingSettings) {
      await db
        .update(userSettings)
        .set({
          notificationSettings: payload,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, dbUser.id));
    } else {
      await db.insert(userSettings).values({
        userId: dbUser.id,
        notificationSettings: payload,
      });
    }

    return NextResponse.json({ success: true, notificationSettings: payload });
  } catch (error) {
    console.error("[NOTIFICATIONS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
