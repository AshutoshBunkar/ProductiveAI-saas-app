import { z } from "zod";

// ─── Board Validators ─────────────────────────────────────────────────────────

export const createBoardSchema = z.object({
  name: z
    .string().trim()
    .min(1, "Board name is required")
    .max(50, "Maximum 50 characters"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color"),
});

export const updateBoardSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

// ─── Column Validators ────────────────────────────────────────────────────────

export const createColumnSchema = z.object({
  boardId: z.number().int().positive(),
  name: z
    .string()
    .min(1, "Column name is required")
    .max(40, "Maximum 40 characters"),
});

export const updateColumnSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  position: z.number().int().min(0).optional(),
});

export const reorderColumnsSchema = z.object({
  columns: z.array(
    z.object({
      id: z.number().int().positive(),
      position: z.number().int().min(0),
    })
  ),
});

// ─── Task Validators ──────────────────────────────────────────────────────────

const priorityEnum = z.enum(["low", "medium", "high", "urgent"]);
const statusEnum = z.enum(["draft", "scheduled", "in_progress", "completed", "cancelled"]);

export const createTaskSchema = z.object({
  columnId: z.number().int().positive().nullable().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Task title is required")
    .max(200, "Maximum 200 characters"),
  description: z.string().max(2000).nullable().optional(),
  priority: priorityEnum.default("medium"),
  status: statusEnum.default("draft"),
  color: z.string().nullable().optional(),
  categorySlug: z.string().default("work"),
  scheduledDate: z.iso.date().nullable().optional(),
  reminderDate: z.iso.date().nullable().optional(),
  reminderTime: z.string().nullable().optional(),
  dueDate: z.iso.date().or(z.literal("")).transform(value => value || null).nullable().optional(),
  calendarSync: z.boolean().default(false),
  linkedNoteId: z.number().int().nullable().optional(),
  labelIds: z.array(z.number().int().positive()).default([]),
});

export const updateTaskSchema = z.object({
  columnId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  priority: priorityEnum.optional(),
  status: statusEnum.optional(),
  color: z.string().nullable().optional(),
  categorySlug: z.string().optional(),
  scheduledDate: z.iso.date().nullable().optional(),
  reminderDate: z.iso.date().nullable().optional(),
  reminderTime: z.string().nullable().optional(),
  dueDate: z.iso.date().or(z.literal("")).transform(value => value || null).nullable().optional(),
  calendarSync: z.boolean().optional(),
  linkedNoteId: z.number().int().nullable().optional(),
  labelIds: z.array(z.number().int().positive()).optional(),
});

export const moveTaskSchema = z.object({
  taskId: z.number().int().positive(),
  targetColumnId: z.number().int().positive(),
  newPosition: z.number().int().min(0),
});

// ─── Label Validators ─────────────────────────────────────────────────────────

export const createLabelSchema = z.object({
  name: z
    .string()
    .min(1, "Label name is required")
    .max(30, "Maximum 30 characters"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color"),
});

export const updateLabelSchema = z.object({
  name: z.string().trim().min(1).max(30).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

// ─── Inferred Form Types ──────────────────────────────────────────────────────

export type CreateBoardForm = z.infer<typeof createBoardSchema>;
export type CreateTaskForm = z.infer<typeof createTaskSchema>;
export type CreateLabelForm = z.infer<typeof createLabelSchema>;
export type UpdateTaskForm = z.infer<typeof updateTaskSchema>;
