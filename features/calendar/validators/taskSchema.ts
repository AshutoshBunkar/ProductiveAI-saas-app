import { z } from "zod";

// ─── Task Form Schema ─────────────────────────────────────────────────────────

export const taskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be 200 characters or less"),
    description: z
      .string()
      .max(2000, "Description must be 2000 characters or less")
      .optional()
      .or(z.literal("")),
    categorySlug: z.string().min(1, "Please select a category"),
    priority: z.enum(["low", "medium", "high", "urgent"] as const, {
      message: "Please select a priority",
    }),
    color: z.string().optional(),
    status: z.enum(["draft", "scheduled", "in_progress", "completed", "cancelled"]),
    scheduledDate: z.string().optional().or(z.literal("")),
    reminderDate: z.string().optional().or(z.literal("")),
    reminderTime: z
      .string()
      .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:MM format")
      .optional()
      .or(z.literal("")),
    dueDate: z.string().optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      // If status is 'scheduled', a scheduledDate is required
      if (data.status === "scheduled") {
        return !!data.scheduledDate && data.scheduledDate.length > 0;
      }
      return true;
    },
    {
      message: "Scheduled tasks require a date",
      path: ["scheduledDate"],
    }
  )
  .refine(
    (data) => {
      // If reminderTime is set, reminderDate must also be set
      if (data.reminderTime && data.reminderTime.length > 0) {
        return !!data.reminderDate && data.reminderDate.length > 0;
      }
      return true;
    },
    {
      message: "Reminder time requires a reminder date",
      path: ["reminderDate"],
    }
  );

export type TaskFormValues = z.infer<typeof taskSchema>;

// ─── Default Values ───────────────────────────────────────────────────────────

export const defaultTaskValues: TaskFormValues = {
  title: "",
  description: "",
  categorySlug: "work",
  priority: "medium",
  color: "default",
  status: "draft",
  scheduledDate: "",
  reminderDate: "",
  reminderTime: "",
  dueDate: "",
};
