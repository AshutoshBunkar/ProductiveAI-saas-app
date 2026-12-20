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
  const [prefs,custom] = await Promise.all([getUserSettings(),getSettingsCategories()]);
  return <AppShell>
    <CalendarPreferences view={prefs.defaultCalendarView} priority={prefs.defaultTaskPriority} custom={custom}>
      {children}
    </CalendarPreferences>
  </AppShell>;
}
