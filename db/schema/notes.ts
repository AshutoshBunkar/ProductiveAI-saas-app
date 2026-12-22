import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  boolean,
  index,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users";
import { workspaces } from "./workspaces";

// ─── Spaces ───────────────────────────────────────────────────────────────────

// Standalone Notes do not require a Space. A null document records a permanent
// deletion so a device returning from offline use cannot restore stale content.
export const notes = pgTable("notes", {
  key: text("key").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workspaceId: integer("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  noteId: text("note_id").notNull(),
  document: jsonb("document").$type<import("@/features/notes/types").Note | import("@/features/whiteboard/types").Whiteboard>(),
  revision: integer("revision").notNull().default(1),
}, table => [index("notes_user_workspace_idx").on(table.userId, table.workspaceId)]);

export const spaces = pgTable(
  "spaces",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color").notNull().default("#8b5cf6"),
    icon: text("icon").notNull().default("folder"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("spaces_user_idx").on(table.userId)]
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
    workspaceId: integer("workspace_id").references(() => workspaces.id, {
      onDelete: "cascade",
    }),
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

// ─── Relations ────────────────────────────────────────────────────────────────

export const spacesRelations = relations(spaces, ({ one, many }) => ({
  user: one(users, { fields: [spaces.userId], references: [users.id] }),
  workspace: one(workspaces, {
    fields: [spaces.workspaceId],
    references: [workspaces.id],
  }),
  pages: many(pages),
}));

export const pagesRelations = relations(pages, ({ one }) => ({
  space: one(spaces, { fields: [pages.spaceId], references: [spaces.id] }),
  user: one(users, { fields: [pages.userId], references: [users.id] }),
  workspace: one(workspaces, {
    fields: [pages.workspaceId],
    references: [workspaces.id],
  }),
}));

// ─── Inferred Types ───────────────────────────────────────────────────────────

export type Space = typeof spaces.$inferSelect;
export type NewSpace = typeof spaces.$inferInsert;
export type Page = typeof pages.$inferSelect;
export type NewPage = typeof pages.$inferInsert;
