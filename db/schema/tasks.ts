import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  date,
  boolean,
  index,
  uniqueIndex,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";
import { workspaces } from "./workspaces";
import { boardColumns } from "./boards";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const boardPriorityEnum = pgEnum("board_task_priority", [
  "low",
  "medium",
  "high",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "draft",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
]);

// ─── Task Categories ──────────────────────────────────────────────────────────

export const taskCategories = pgTable("task_categories", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  color: text("color").notNull().default("#94a3b8"),
  icon: text("icon").notNull().default("tag"),
  moduleType: text("module_type").notNull().default("task"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Labels ───────────────────────────────────────────────────────────────────

export const labels = pgTable(
  "labels",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull().default("#94a3b8"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("labels_user_idx").on(table.userId)]
);

// ─── Canonical Tasks Table (merged board_tasks + tasks) ───────────────────────
//
//  Kanban tasks:  columnId is set, position is set
//  Calendar tasks: columnId is null, scheduledDate/status drive display
//  Both:           calendarSync = true means show in calendar view
//
export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),

    // ── Ownership ────────────────────────────────────────────────────────────
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),

    // ── Core Fields ──────────────────────────────────────────────────────────
    title: text("title").notNull(),
    description: text("description"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    status: taskStatusEnum("status").notNull().default("draft"),
    color: text("color").default("default"),
    dueDate: date("due_date"),

    // ── Calendar Fields ───────────────────────────────────────────────────────
    categorySlug: text("category_slug").notNull().default("work"),
    scheduledDate: date("scheduled_date"),
    reminderDate: date("reminder_date"),
    reminderTime: text("reminder_time"), // "HH:MM"

    // ── Kanban Fields (null = not on a board) ─────────────────────────────────
    columnId: integer("column_id").references(() => boardColumns.id, {
      onDelete: "set null",
    }),
    position: integer("position").default(0),

    // ── Cross-feature Links ───────────────────────────────────────────────────
    calendarSync: boolean("calendar_sync").notNull().default(false),
    linkedNoteId: integer("linked_note_id"), // FK to pages.id in the future

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("tasks_user_status_idx").on(table.userId, table.status),
    index("tasks_user_scheduled_idx").on(table.userId, table.scheduledDate),
    index("tasks_user_due_idx").on(table.userId, table.dueDate),
    index("tasks_column_position_idx").on(table.columnId, table.position),
    index("tasks_calendar_sync_idx").on(table.userId, table.calendarSync),
  ]
);

// ─── Task ↔ Labels (join table) ───────────────────────────────────────────────

export const taskLabels = pgTable(
  "task_labels",
  {
    id: serial("id").primaryKey(),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    labelId: integer("label_id")
      .notNull()
      .references(() => labels.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("task_labels_unique").on(table.taskId, table.labelId),
    index("task_labels_task_idx").on(table.taskId),
    index("task_labels_label_idx").on(table.labelId),
  ]
);

// ─── Reminders ────────────────────────────────────────────────────────────────

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  reminderAt: timestamp("reminder_at").notNull(),
  sent: boolean("sent").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  workspace: one(workspaces, {
    fields: [tasks.workspaceId],
    references: [workspaces.id],
  }),
  column: one(boardColumns, {
    fields: [tasks.columnId],
    references: [boardColumns.id],
  }),
  taskLabels: many(taskLabels),
  reminders: many(reminders),
}));

export const taskLabelsRelations = relations(taskLabels, ({ one }) => ({
  task: one(tasks, { fields: [taskLabels.taskId], references: [tasks.id] }),
  label: one(labels, {
    fields: [taskLabels.labelId],
    references: [labels.id],
  }),
}));

export const labelsRelations = relations(labels, ({ one, many }) => ({
  user: one(users, { fields: [labels.userId], references: [users.id] }),
  taskLabels: many(taskLabels),
}));

export const taskCategoriesRelations = relations(
  taskCategories,
  ({ one }) => ({
    user: one(users, {
      fields: [taskCategories.userId],
      references: [users.id],
    }),
  })
);

export const remindersRelations = relations(reminders, ({ one }) => ({
  task: one(tasks, { fields: [reminders.taskId], references: [tasks.id] }),
  user: one(users, { fields: [reminders.userId], references: [users.id] }),
}));

// ─── Inferred Types ───────────────────────────────────────────────────────────

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskCategory = typeof taskCategories.$inferSelect;
export type NewTaskCategory = typeof taskCategories.$inferInsert;
export type Label = typeof labels.$inferSelect;
export type NewLabel = typeof labels.$inferInsert;
export type TaskLabel = typeof taskLabels.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type NewReminder = typeof reminders.$inferInsert;
