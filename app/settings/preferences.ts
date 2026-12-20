import { z } from "zod";

export const preferenceSchema = z.object({
  theme: z.enum(["system", "light", "dark"]),
  defaultCalendarView: z.enum(["month", "week"]),
  defaultTaskPriority: z.enum(["low", "medium", "high", "urgent"]),
  aiFeaturesEnabled: z.boolean(),
  aiTone: z.enum(["professional", "friendly", "creative", "academic"]),
  aiBehavior: z.enum(["helpful", "editor", "coach", "brainstorm"]),
});
export const notificationSchema = z.object({
  taskReminders: z.boolean(),
  workspaceNotifications: z.boolean(),
});
export type Preferences = z.infer<typeof preferenceSchema>;
export type Notifications = z.infer<typeof notificationSchema>;
export const preferencePatch = preferenceSchema.partial().strict().refine(nonempty);
export const notificationPatch = notificationSchema.partial().strict().refine(nonempty);
function nonempty(value: object) {
  return Object.values(value).some(v => v !== undefined);
}

// Read existing settings one field at a time so a retired value cannot reset other preferences.
export function preferences(row?: Record<string, unknown>) {
  const s = preferenceSchema.shape;
  return {
    theme: s.theme.catch("system").parse(row?.theme),
    defaultCalendarView: s.defaultCalendarView.catch("month").parse(row?.defaultCalendarView),
    defaultTaskPriority: s.defaultTaskPriority.catch("medium").parse(row?.defaultTaskPriority),
    aiFeaturesEnabled: s.aiFeaturesEnabled.catch(true).parse(row?.aiFeaturesEnabled),
    aiTone: s.aiTone.catch("professional").parse(row?.aiTone),
    aiBehavior: s.aiBehavior.catch("helpful").parse(row?.aiBehavior),
  };
}

export function notifications(value: unknown): Notifications {
  const row = z.object({
    taskReminders: z.boolean().catch(true),
    workspaceNotifications: z.boolean().catch(true),
  });
  return row.parse(value && typeof value === "object" && !Array.isArray(value) ? value : {});
}

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(48),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
}).strict();

export const plan = { plan: "free", status: "active", billingEnabled: false, renewalDate: null } as const;
