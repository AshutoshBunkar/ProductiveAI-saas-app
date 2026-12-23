import { currentActor } from "@/db/access";
import { db, workspaces } from "@/db";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { CalendarPreferences } from "@/features/calendar/components/CalendarPreferences";
import { getUserSettings, getSettingsCategories } from "@/app/settings/actions";
import type { Metadata } from "next";
import AppShell from "@/app/components/AppShell";

export const metadata: Metadata = {
  title: "Calendar — ZSpace",
  description:
    "Plan, schedule, and manage your tasks with a powerful drag-and-drop calendar. Month and week views, draft tasks, and reminders.",
};

export default async function CalendarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [prefs,custom,actor] = await Promise.all([getUserSettings(),getSettingsCategories(),currentActor()]);
  if (!actor) redirect("/sync-user");
  const team = actor.workspaceId === null ? null : await db.query.workspaces.findFirst({
    columns: { name: true }, where: eq(workspaces.id, actor.workspaceId),
  });
  const scope = actor.id + ":" + (actor.workspaceId ?? "personal");
  const destination = actor.workspaceId === null ? "Personal (private)" : "Shared with " + (team?.name ?? "your team");
  return <AppShell>
    <CalendarPreferences key={scope} scope={scope} destination={destination} view={prefs.defaultCalendarView} priority={prefs.defaultTaskPriority} custom={custom}>
      {children}
    </CalendarPreferences>
  </AppShell>;
}
