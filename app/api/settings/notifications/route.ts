import { currentUser } from "@clerk/nextjs/server";
import { db, userSettings, tasks, workspaceInvites, workspaces } from "@/db";
import { currentActor, personalTasks } from "@/db/access";
import { ne, and, desc, eq, gt, notInArray, sql, lte, or, lt, isNull } from "drizzle-orm";
import { notifications, notificationPatch, preferences } from "@/app/settings/preferences";

export async function PATCH(req: Request) {
  const actor = await currentActor();
  if (!actor) return new Response("Unauthorized", {status: 401});
  const patch = notificationPatch.safeParse(await req.json().catch(() => null));
  if (!patch.success) return Response.json({error: "Invalid notification preferences."}, {status: 400});
  const [row] = await db.insert(userSettings).values({userId: actor.id, notificationSettings: patch.data})
    .onConflictDoUpdate({target: userSettings.userId, set: {
      notificationSettings: sql`(case when jsonb_typeof(${userSettings.notificationSettings}) = 'object'
        then ${userSettings.notificationSettings} else '{}'::jsonb end) || excluded.notification_settings`,
      updatedAt: new Date(),
    }}).returning({value: userSettings.notificationSettings});
  return Response.json({success: true, notificationSettings: notifications(row.value)});
}

export async function GET(req: Request) {
  const actor = await currentActor();
  if (!actor) return new Response("Unauthorized", {status: 401});
  const timeZone = new URL(req.url).searchParams.get("timeZone") || "UTC";
  let clock;
  try {
    clock = new Intl.DateTimeFormat("sv-SE", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
  } catch {
    return new Response("Invalid time zone", {status: 400});
  }
  const {year, month, day, hour, minute} = Object.fromEntries(clock.map(p => [p.type, p.value]));
  const today = [year,month,day].join("-");
  const [row] = await db.select({notificationSettings: userSettings.notificationSettings, theme: userSettings.theme})
    .from(userSettings).where(eq(userSettings.userId, actor.id));
  const prefs = notifications(row?.notificationSettings);
  const email = actor.email.trim().toLowerCase();
  const [reminders, pending] = await Promise.all([
    prefs.taskReminders ? db.select({
      id: tasks.id, title: tasks.title, date: tasks.reminderDate, time: tasks.reminderTime,
    }).from(tasks).where(and(personalTasks(actor), notInArray(tasks.status, ["completed","cancelled"]),
      or(lt(tasks.reminderDate, today), and(eq(tasks.reminderDate, today),
        or(isNull(tasks.reminderTime), lte(tasks.reminderTime, hour + ":" + minute))))))
      .orderBy(desc(tasks.reminderDate), desc(tasks.reminderTime)).limit(20) : [],
    prefs.workspaceNotifications ? db.select({
      id: workspaceInvites.id, name: workspaces.name, token: workspaceInvites.token,
    }).from(workspaceInvites).innerJoin(workspaces, eq(workspaces.id, workspaceInvites.workspaceId))
      .where(and(eq(sql`lower(${workspaceInvites.email})`, email), ne(workspaceInvites.role,"owner"),
        eq(workspaceInvites.status,"pending"), gt(workspaceInvites.expiresAt, new Date())))
      .orderBy(desc(workspaceInvites.createdAt)).limit(20) : [],
  ]);
  // Only request Clerk verification when an invitation matches this account.
  const verified = pending.length && (await currentUser())?.emailAddresses.some(a=>
    a.verification?.status==="verified" && a.emailAddress.toLowerCase()===email);
  const invites = verified ? pending : [];
  return Response.json({theme: preferences(row).theme, reminders, invites},
    {headers: {"Cache-Control": "private, no-store"}});
}
