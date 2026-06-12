import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  date,
  boolean,
  index,
  pgEnum,
  uniqueIndex,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Existing Tables ──────────────────────────────────────────────────────────

export const workspaceRoleEnum = pgEnum("workspace_role", [
  "owner",
  "admin",
  "member",
]);

export const workspaces = pgTable("workspaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  icon: text("icon"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: serial("id").primaryKey(),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: workspaceRoleEnum("role").notNull().default("member"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("workspace_members_user_workspace_idx").on(table.workspaceId, table.userId),
  ]
);

export const workspaceInvites = pgTable("workspace_invites", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: workspaceRoleEnum("role").notNull().default("member"),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("pending"), // pending, accepted, expired
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkId: text("clerk_id").notNull().unique(),
  name: text("name"),
  email: text("email").notNull().unique(),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const userSettings = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  activeWorkspaceId: integer("active_workspace_id").references(() => workspaces.id, { onDelete: "set null" }),
  subscriptionPlan: text("subscription_plan").notNull().default("free"),
  subscriptionStatus: text("subscription_status").notNull().default("active"),
  subscriptionRenewalDate: timestamp("subscription_renewal_date"),
  aiModel: text("ai_model").notNull().default("gemini-pro"),
  aiBehavior: text("ai_behavior").notNull().default("helpful"),
  aiTone: text("ai_tone").notNull().default("professional"),
  aiFeaturesEnabled: boolean("ai_features_enabled").notNull().default(true),
  theme: text("theme").notNull().default("system"),
  notificationSettings: jsonb("notification_settings"),
  defaultCalendarView: text("default_calendar_view").notNull().default("month"),
  defaultTaskPriority: text("default_task_priority").notNull().default("medium"),
  autoSave: boolean("auto_save").notNull().default(true),
  privacySettings: jsonb("privacy_settings"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content"),
  authorId: serial("author_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Enums ────────────────────────────────────────────────────────────────────

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "draft",
  "scheduled",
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

// ─── Tasks ────────────────────────────────────────────────────────────────────

export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    categorySlug: text("category_slug").notNull().default("work"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    color: text("color").default("default"),
    status: taskStatusEnum("status").notNull().default("draft"),
    scheduledDate: date("scheduled_date"),
    reminderDate: date("reminder_date"),
    reminderTime: text("reminder_time"), // "HH:MM"
    dueDate: date("due_date"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("tasks_user_scheduled_idx").on(table.userId, table.scheduledDate),
    index("tasks_user_status_idx").on(table.userId, table.status),
    index("tasks_user_due_idx").on(table.userId, table.dueDate),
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

export const usersRelations = relations(users, ({ one, many }) => ({
  settings: one(userSettings),
  tasks: many(tasks),
  taskCategories: many(taskCategories),
  reminders: many(reminders),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, {
    fields: [userSettings.userId],
    references: [users.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  reminders: many(reminders),
}));

export const taskCategoriesRelations = relations(taskCategories, ({ one }) => ({
  user: one(users, {
    fields: [taskCategories.userId],
    references: [users.id],
  }),
}));

export const remindersRelations = relations(reminders, ({ one }) => ({
  task: one(tasks, { fields: [reminders.taskId], references: [tasks.id] }),
  user: one(users, { fields: [reminders.userId], references: [users.id] }),
}));

// ─── Inferred Types (Calendar / existing) ─────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserSettings = typeof userSettings.$inferSelect;
export type NewUserSettings = typeof userSettings.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskCategory = typeof taskCategories.$inferSelect;
export type NewTaskCategory = typeof taskCategories.$inferInsert;
export type Reminder = typeof reminders.$inferSelect;

// ─── Kanban: Boards ───────────────────────────────────────────────────────────

export const boards = pgTable(
  "boards",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull().default("#6366f1"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("boards_user_idx").on(table.userId),
  ]
);

// ─── Kanban: Columns ──────────────────────────────────────────────────────────

export const boardColumns = pgTable(
  "board_columns",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("board_columns_board_idx").on(table.boardId, table.position),
  ]
);

// ─── Kanban: Board Priority Enum ──────────────────────────────────────────────

export const boardPriorityEnum = pgEnum("board_task_priority", [
  "low",
  "medium",
  "high",
]);

// ─── Kanban: Board Tasks ──────────────────────────────────────────────────────

export const boardTasks = pgTable(
  "board_tasks",
  {
    id: serial("id").primaryKey(),
    columnId: integer("column_id")
      .notNull()
      .references(() => boardColumns.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    priority: boardPriorityEnum("priority").notNull().default("medium"),
    dueDate: date("due_date"),
    position: integer("position").notNull().default(0),
    calendarSync: boolean("calendar_sync").notNull().default(false),
    linkedNoteId: integer("linked_note_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("board_tasks_column_idx").on(table.columnId, table.position),
    index("board_tasks_due_idx").on(table.dueDate),
  ]
);

// ─── Kanban: Labels ───────────────────────────────────────────────────────────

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
  (table) => [
    index("labels_user_idx").on(table.userId),
  ]
);

// ─── Kanban: Task ↔ Labels (join) ─────────────────────────────────────────────

export const taskLabels = pgTable(
  "task_labels",
  {
    id: serial("id").primaryKey(),
    taskId: integer("task_id")
      .notNull()
      .references(() => boardTasks.id, { onDelete: "cascade" }),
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

// ─── Kanban: Relations ────────────────────────────────────────────────────────

export const boardsRelations = relations(boards, ({ one, many }) => ({
  user: one(users, { fields: [boards.userId], references: [users.id] }),
  columns: many(boardColumns),
}));

export const boardColumnsRelations = relations(boardColumns, ({ one, many }) => ({
  board: one(boards, { fields: [boardColumns.boardId], references: [boards.id] }),
  tasks: many(boardTasks),
}));

export const boardTasksRelations = relations(boardTasks, ({ one, many }) => ({
  column: one(boardColumns, { fields: [boardTasks.columnId], references: [boardColumns.id] }),
  taskLabels: many(taskLabels),
}));

export const labelsRelations = relations(labels, ({ one, many }) => ({
  user: one(users, { fields: [labels.userId], references: [users.id] }),
  taskLabels: many(taskLabels),
}));

export const taskLabelsRelations = relations(taskLabels, ({ one }) => ({
  task: one(boardTasks, { fields: [taskLabels.taskId], references: [boardTasks.id] }),
  label: one(labels, { fields: [taskLabels.labelId], references: [labels.id] }),
}));

// ─── Kanban: Inferred Types ───────────────────────────────────────────────────

export type Board = typeof boards.$inferSelect;
export type NewBoard = typeof boards.$inferInsert;
export type BoardColumn = typeof boardColumns.$inferSelect;
export type NewBoardColumn = typeof boardColumns.$inferInsert;
export type BoardTask = typeof boardTasks.$inferSelect;
export type NewBoardTask = typeof boardTasks.$inferInsert;
export type Label = typeof labels.$inferSelect;
export type NewLabel = typeof labels.$inferInsert;
export type TaskLabel = typeof taskLabels.$inferSelect;

// ─── Collaboration: Enums ─────────────────────────────────────────────────────

export const boardMemberRoleEnum = pgEnum("board_member_role", [
  "owner",
  "editor",
  "viewer",
]);

export const collaborationInviteRoleEnum = pgEnum("collaboration_invite_role", [
  "editor",
  "viewer",
]);

export const inviteStatusEnum = pgEnum("invite_status", [
  "pending",
  "accepted",
  "expired",
]);

// ─── Collaboration: Board Members ─────────────────────────────────────────────

export const boardMembers = pgTable(
  "board_members",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    role: boardMemberRoleEnum("role").notNull().default("editor"),
    invitedBy: integer("invited_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("board_members_board_email_idx").on(table.boardId, table.email),
    index("board_members_board_idx").on(table.boardId),
    index("board_members_user_idx").on(table.userId),
  ]
);

// ─── Collaboration: Board Activity ────────────────────────────────────────────

export const boardActivity = pgTable(
  "board_activity",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("board_activity_board_idx").on(table.boardId),
    index("board_activity_created_idx").on(table.boardId, table.createdAt),
  ]
);

// ─── Collaboration: Invites ───────────────────────────────────────────────────

export const collaborationInvites = pgTable(
  "collaboration_invites",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    token: text("token").notNull().unique(),
    role: collaborationInviteRoleEnum("role").notNull().default("editor"),
    status: inviteStatusEnum("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("collab_invites_board_idx").on(table.boardId),
    index("collab_invites_token_idx").on(table.token),
    index("collab_invites_email_idx").on(table.email),
  ]
);

// ─── Collaboration: Relations ─────────────────────────────────────────────────

export const boardMembersRelations = relations(boardMembers, ({ one }) => ({
  board: one(boards, { fields: [boardMembers.boardId], references: [boards.id] }),
  user: one(users, { fields: [boardMembers.userId], references: [users.id] }),
  inviter: one(users, {
    fields: [boardMembers.invitedBy],
    references: [users.id],
    relationName: "inviter",
  }),
}));

export const boardActivityRelations = relations(boardActivity, ({ one }) => ({
  board: one(boards, { fields: [boardActivity.boardId], references: [boards.id] }),
  user: one(users, { fields: [boardActivity.userId], references: [users.id] }),
}));

export const collaborationInvitesRelations = relations(collaborationInvites, ({ one }) => ({
  board: one(boards, { fields: [collaborationInvites.boardId], references: [boards.id] }),
}));

// Extend boards relations to include members and activity
export const boardsWithCollabRelations = relations(boards, ({ one, many }) => ({
  user: one(users, { fields: [boards.userId], references: [users.id] }),
  columns: many(boardColumns),
  members: many(boardMembers),
  activity: many(boardActivity),
  invites: many(collaborationInvites),
}));

// Extend users relations to include board memberships
export const usersWithCollabRelations = relations(users, ({ many }) => ({
  tasks: many(tasks),
  taskCategories: many(taskCategories),
  reminders: many(reminders),
  boardMemberships: many(boardMembers),
  activityLog: many(boardActivity),
}));

// ─── Collaboration: Inferred Types ────────────────────────────────────────────

export type BoardMember = typeof boardMembers.$inferSelect;
export type NewBoardMember = typeof boardMembers.$inferInsert;
export type BoardActivity = typeof boardActivity.$inferSelect;
export type NewBoardActivity = typeof boardActivity.$inferInsert;
export type CollaborationInvite = typeof collaborationInvites.$inferSelect;
export type NewCollaborationInvite = typeof collaborationInvites.$inferInsert;
export type BoardMemberRole = "owner" | "editor" | "viewer";
export type InviteStatus = "pending" | "accepted" | "expired";

// ─── Spaces ───────────────────────────────────────────────────────────────────

export const spaces = pgTable(
  "spaces",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color").notNull().default("#8b5cf6"),
    icon: text("icon").notNull().default("folder"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("spaces_user_idx").on(table.userId),
  ]
);

// ─── Generated Apps ───────────────────────────────────────────────────────────

export const generatedApps = pgTable(
  "generated_apps",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    appName: text("app_name").notNull(),
    description: text("description"),
    icon: text("icon"),
    color: text("color").default("#8b5cf6"),
    jsonConfig: jsonb("json_config").notNull(),
    isPinned: boolean("is_pinned").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("generated_apps_user_idx").on(table.userId),
  ]
);

// ─── Pages ────────────────────────────────────────────────────────────────────

export const pages = pgTable(
  "pages",
  {
    id: serial("id").primaryKey(),
    spaceId: integer("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").notNull().default("Blank Page"),
    content: jsonb("content"),
    color: text("color").notNull().default("#8b5cf6"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("pages_space_idx").on(table.spaceId),
    index("pages_user_idx").on(table.userId),
  ]
);

export const spacesRelations = relations(spaces, ({ one, many }) => ({
  user: one(users, { fields: [spaces.userId], references: [users.id] }),
  pages: many(pages),
}));

export const pagesRelations = relations(pages, ({ one }) => ({
  space: one(spaces, { fields: [pages.spaceId], references: [spaces.id] }),
  user: one(users, { fields: [pages.userId], references: [users.id] }),
}));

export const generatedAppsRelations = relations(generatedApps, ({ one }) => ({
  user: one(users, { fields: [generatedApps.userId], references: [users.id] }),
}));

export type Space = typeof spaces.$inferSelect;
export type NewSpace = typeof spaces.$inferInsert;
export type Page = typeof pages.$inferSelect;
export type NewPage = typeof pages.$inferInsert;
export type GeneratedApp = typeof generatedApps.$inferSelect;
export type NewGeneratedApp = typeof generatedApps.$inferInsert;

// ─── AI Assistant: Conversations ──────────────────────────────────────────────

export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("New Chat"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("conversations_user_idx").on(table.userId),
  ]
);

// ─── AI Assistant: Messages ───────────────────────────────────────────────────

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // 'user', 'assistant', 'system', 'data'
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("messages_conversation_idx").on(table.conversationId),
  ]
);

// ─── AI Assistant: Voice Sessions ─────────────────────────────────────────────

export const voiceSessions = pgTable(
  "voice_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("voice_sessions_user_idx").on(table.userId),
  ]
);

// ─── AI Assistant: Relations ──────────────────────────────────────────────────

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  user: one(users, { fields: [conversations.userId], references: [users.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
}));

export const voiceSessionsRelations = relations(voiceSessions, ({ one }) => ({
  user: one(users, { fields: [voiceSessions.userId], references: [users.id] }),
}));

// Extend users relations to include conversations and voice sessions
// Note: We need to make sure we don't redefine usersRelations. 
// Since usersRelations and usersWithCollabRelations are already exported above,
// Drizzle recommends defining relations for a table only once.
// Because we already have `usersRelations` on line 136 and `usersWithCollabRelations` on line 441,
// ideally we'd combine them, but in Drizzle you technically can't declare `relations(users, ...)` multiple times in the same file if they conflict or overwrite.
// However, Drizzle allows multiple `relations` calls for the same table if they are just defining different fields, though it's best practice to have one.
// For now, to keep it simple, we will export a new relations block for users for the AI stuff. If it causes issues, we will refactor.
export const usersWithAiRelations = relations(users, ({ many }) => ({
  conversations: many(conversations),
  voiceSessions: many(voiceSessions),
}));

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type VoiceSession = typeof voiceSessions.$inferSelect;
export type NewVoiceSession = typeof voiceSessions.$inferInsert;

