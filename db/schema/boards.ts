import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  index,
  uniqueIndex,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";
import { workspaces } from "./workspaces";
import { tasks } from "./tasks";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const boardMemberRoleEnum = pgEnum("board_member_role", [
  "owner",
  "editor",
  "viewer",
]);

export const collaborationInviteRoleEnum = pgEnum(
  "collaboration_invite_role",
  ["editor", "viewer"]
);

export const inviteStatusEnum = pgEnum("invite_status", [
  "pending",
  "accepted",
  "expired",
]);

// ─── Boards ───────────────────────────────────────────────────────────────────

export const boards = pgTable(
  "boards",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    color: text("color").notNull().default("#6366f1"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("boards_user_idx").on(table.userId)]
);

// ─── Board Columns ────────────────────────────────────────────────────────────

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

// ─── Board Members ────────────────────────────────────────────────────────────

export const boardMembers = pgTable(
  "board_members",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    role: boardMemberRoleEnum("role").notNull().default("editor"),
    invitedBy: integer("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("board_members_board_email_idx").on(
      table.boardId,
      table.email
    ),
    index("board_members_board_idx").on(table.boardId),
    index("board_members_user_idx").on(table.userId),
  ]
);

// ─── Board Activity ───────────────────────────────────────────────────────────

export const boardActivity = pgTable(
  "board_activity",
  {
    id: serial("id").primaryKey(),
    boardId: integer("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("board_activity_board_idx").on(table.boardId),
    index("board_activity_created_idx").on(table.boardId, table.createdAt),
  ]
);

// ─── Collaboration Invites ────────────────────────────────────────────────────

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

// ─── Relations ────────────────────────────────────────────────────────────────

export const boardsRelations = relations(boards, ({ one, many }) => ({
  user: one(users, { fields: [boards.userId], references: [users.id] }),
  workspace: one(workspaces, {
    fields: [boards.workspaceId],
    references: [workspaces.id],
  }),
  columns: many(boardColumns),
  members: many(boardMembers),
  activity: many(boardActivity),
  invites: many(collaborationInvites),
}));

export const boardColumnsRelations = relations(
  boardColumns,
  ({ one, many }) => ({
    board: one(boards, {
      fields: [boardColumns.boardId],
      references: [boards.id],
    }),
    tasks: many(tasks),
  })
);

export const boardMembersRelations = relations(boardMembers, ({ one }) => ({
  board: one(boards, {
    fields: [boardMembers.boardId],
    references: [boards.id],
  }),
  user: one(users, { fields: [boardMembers.userId], references: [users.id] }),
  inviter: one(users, {
    fields: [boardMembers.invitedBy],
    references: [users.id],
    relationName: "inviter",
  }),
}));

export const boardActivityRelations = relations(boardActivity, ({ one }) => ({
  board: one(boards, {
    fields: [boardActivity.boardId],
    references: [boards.id],
  }),
  user: one(users, {
    fields: [boardActivity.userId],
    references: [users.id],
  }),
}));

export const collaborationInvitesRelations = relations(
  collaborationInvites,
  ({ one }) => ({
    board: one(boards, {
      fields: [collaborationInvites.boardId],
      references: [boards.id],
    }),
  })
);

// ─── Inferred Types ───────────────────────────────────────────────────────────

export type Board = typeof boards.$inferSelect;
export type NewBoard = typeof boards.$inferInsert;
export type BoardColumn = typeof boardColumns.$inferSelect;
export type NewBoardColumn = typeof boardColumns.$inferInsert;
export type BoardMember = typeof boardMembers.$inferSelect;
export type NewBoardMember = typeof boardMembers.$inferInsert;
export type BoardActivity = typeof boardActivity.$inferSelect;
export type NewBoardActivity = typeof boardActivity.$inferInsert;
export type CollaborationInvite = typeof collaborationInvites.$inferSelect;
export type NewCollaborationInvite = typeof collaborationInvites.$inferInsert;
export type BoardMemberRole = "owner" | "editor" | "viewer";
export type InviteStatus = "pending" | "accepted" | "expired";
