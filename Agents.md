# Antigravity — Project Progression Analysis

## Summary

Antigravity is a productivity SaaS app (Notion + Linear + ClickUp + Motion + Miro hybrid) built on **Next.js 16.2.6**, **Drizzle ORM + Neon PostgreSQL**, **Liveblocks**, **Clerk**, and **DnD Kit**. The project has a solid foundation with multiple features scaffolded and partially implemented.

---

## ✅ What's Already Built

### Infrastructure / Foundation
- **Next.js App Router** project with TypeScript, Tailwind v4, shadcn/ui
- **Authentication** — Clerk integrated (`@clerk/nextjs`), sign-in / sign-up routes exist
- **Database** — Drizzle ORM with a large, well-structured `schema.ts` (single file, 701 lines)
- **Workspace system** — `workspaces`, `workspace_members`, `workspace_invites` tables with invite/role flow
- **AppShell** — Sidebar + layout shell implemented (`AppShell.tsx` at ~24KB, very large)
- **Dashboard** — `DashboardClient.tsx` (~30KB), heavily built out
- **User settings** — `user_settings` table with AI model, theme, notification prefs, etc.
- **Workspace settings page** — `app/workspace-settings/page.tsx` (currently open)

### Kanban (Tasks Feature)
- Full schema: `boards`, `board_columns`, `board_tasks`, `labels`, `task_labels`
- Components: `KanbanBoard.tsx`, `KanbanColumn.tsx`, `TaskCard.tsx`, `BoardHeader.tsx`, `BoardSidebar.tsx`, `FilterBar.tsx`, `BoardInsights.tsx`, `BoardCard.tsx`
- DnD Kit integrated (`@dnd-kit/core`, `@dnd-kit/sortable`)
- `calendarSync` and `linkedNoteId` fields already on `board_tasks`
- Labels / task-label join table present

### Calendar Feature
- Components: `CalendarModule.tsx`, `CalendarHeader.tsx`, `CalendarGrid.tsx`, `MonthView.tsx`, `WeekView.tsx`, `DayCell.tsx`, `DraftTaskPanel.tsx`, `TaskCard.tsx`, `TaskDialog.tsx`, `UpcomingTasks.tsx`
- Draft task panel and task dialog implemented
- Calendar tasks schema: `tasks`, `task_categories`, `reminders` (separate from board_tasks — see gap below)

### Collaboration (Liveblocks)
- `CollaborationProvider.tsx` scaffolded
- `features/collaboration/liveblocks/` — `config.ts` + `types.ts` present
- DB schema: `board_members`, `board_activity`, `collaboration_invites` fully defined
- Roles: `owner`, `editor`, `viewer`

### Notes Feature
- `features/notes/` has `components/`, `hooks/`, `store.ts`, `types.ts`
- Tiptap rich text editor fully installed (20+ extensions)
- `pages` and `spaces` tables in schema

### AI Assistant
- `features/ai-assistant/` has `components/` and `lib/`
- `@ai-sdk/google`, `@google/generative-ai`, `ai` packages installed
- `conversations`, `messages`, `voice_sessions` tables in schema
- `assemblyai` installed (voice transcription)
- `app/ai-assistant/` route exists

### Whiteboard
- `features/whiteboard/` has `components/`, `store.ts`, `types.ts`
- `@excalidraw/excalidraw` installed
- `app/whiteboard/` route exists

### Spaces / Pages
- `spaces` and `pages` tables in schema
- `features/spaces/` and `app/pages-spaces/` exist

### Generated AI Apps
- `generated_apps` table in schema
- `features/ai-apps/`, `app/ai-apps/`, `app/ai-template-builder/` exist

---

## ⚠️ Gaps & Inconsistencies vs. AGENTS.md

| Area | Gap |
|---|---|
| **Single source of truth for Tasks** | `tasks` (calendar) and `board_tasks` (kanban) are **two separate tables** — violates the single-source-of-truth principle from AGENTS.md |
| **Database structure** | Still using **single `schema.ts`** file (701 lines) instead of the recommended `db/schema/` directory split |
| **Collaboration — Liveblocks Presence** | Provider scaffold exists but presence hooks/UI not wired up |
| **Liveblocks Comments** | Thread system (`task_{taskId}`) not yet implemented |
| **Board member invites UI** | `invite/` route exists in app, but collaboration panel UI may be incomplete |
| **Notes ↔ Tasks linking** | `linkedNoteId` exists on `board_tasks` but UI flow for linking notes to tasks is unclear |
| **Calendar ↔ Kanban sync** | `calendarSync` flag exists but the actual sync logic between `tasks` and `board_tasks` is missing |
| **`features/tasks/hooks/`** | Missing from the directory (no `hooks/` subdir in tasks feature) |
| **Middleware** | `middleware222.ts` (misnamed) and `proxy.ts` suggest incomplete/experimental routing setup |
| **Workspace multi-tenancy** | Workspaces fully in DB but feature isolation across boards/tasks per workspace unclear |
| **`posts` table** | Vestigial placeholder table still in schema (`posts`) |

---

## 🚧 What's Partially Built

```
Feature           Status
──────────────────────────────────────────
Kanban Board      🟡 Core built, needs Liveblocks presence + comments wired
Calendar          🟡 Views built, drag-drop scheduling needs cross-table sync
Notes (Tiptap)    🟡 Editor installed, Spaces/Pages schema ready, UI unclear
AI Assistant      🟡 Conversations/messages in DB, streaming UI unknown status
Whiteboard        🟡 Excalidraw installed, store/types exist, UI unknown status
Collaboration     🟡 DB + provider scaffold, real-time not fully connected
Generated Apps    🟡 Schema + routes exist, template builder partially built
Workspaces        🟠 Core CRUD likely working, full multi-tenancy integration unclear
```

---

## 🔴 Not Yet Built

- Liveblocks Presence UI (avatars showing active users on board)
- Liveblocks Comments / threads on tasks
- Task ↔ Calendar real sync (single source of truth merge)
- Notifications / activity feed
- Reminder notification delivery
- Mobile responsive layouts
- Dark/Light theme toggle wiring
- Board member role enforcement (server-side guards)
- Kanban board 5-column limit enforcement

---

## Recommended Next Steps

### Priority 1 — Architecture fix
> Consolidate `tasks` + `board_tasks` into a single canonical task model, or formally document why they're separate.

### Priority 2 — Liveblocks
> Wire presence indicators and comments on Kanban boards (highest visual impact, core differentiator).

### Priority 3 — Notes / Pages
> Complete the Tiptap editor UI within Spaces/Pages, connect to the `pages` table.

### Priority 4 — Calendar sync
> Implement the `calendarSync` logic so board tasks appear in calendar view without duplication.

### Priority 5 — Polish & mobile
> Responsive layouts, theme switching, empty states, error boundaries.

# Architecture Fix & Schema Modularization — Walkthrough

## Summary

We successfully executed the architectural refactoring outlined in `implementation_plan.md`. This resolves the primary architectural inconsistency identified in `Agents.md` by consolidating the split `tasks` (Calendar) and `board_tasks` (Kanban) models into a **single canonical `tasks` model**, while also refactoring the 701-line monolithic `schema.ts` into a clean, feature-isolated `db/schema/` domain structure.

---

## Key Accomplishments

### 1. Single Source of Truth for Tasks (`tasks`)
- Merged `board_tasks` and `tasks` tables into a unified `tasks` schema:
  - **Ownership:** `userId`, `workspaceId`
  - **Shared attributes:** `title`, `description`, `priority`, `status`, `color`, `dueDate`, `calendarSync`, `linkedNoteId`
  - **Kanban-specific attributes:** `columnId` (nullable), `position` (nullable)
  - **Calendar-specific attributes:** `categorySlug`, `scheduledDate`, `reminderDate`, `reminderTime`
- Re-pointed `task_labels` and `reminders` foreign keys to the unified `tasks` table.

### 2. Database Schema Modularization (`db/schema/`)
Split the monolithic 701-line `schema.ts` file into clean, domain-scoped files:
```text
db/
└── schema/
    ├── index.ts        (Barrel export for all domain schemas)
    ├── users.ts        (users, userSettings, posts)
    ├── workspaces.ts   (workspaces, workspaceMembers, workspaceInvites)
    ├── boards.ts       (boards, boardColumns, boardMembers, boardActivity, collaborationInvites)
    ├── tasks.ts        (tasks [canonical], taskCategories, labels, taskLabels, reminders)
    ├── notes.ts        (spaces, pages)
    └── ai.ts           (conversations, messages, voiceSessions, generatedApps)
```
- Re-exported everything via `db/schema/index.ts` and maintained backward compatibility in `db/schema.ts`.

### 3. API Routes & Query Layer Updates
Updated all Task and Calendar API routes to consume the single canonical `tasks` model:
- `app/api/tasks/board-tasks/route.ts` — Creates tasks in unified `tasks` table with column context.
- `app/api/tasks/board-tasks/[taskId]/route.ts` — Updates/deletes canonical task entries.
- `app/api/tasks/board-tasks/move/route.ts` — Moves canonical tasks across board columns.
- `app/api/calendar/tasks/route.ts` — Queries calendar tasks and synchronized board tasks (`calendarSync = true` or matching `scheduledDate`/`dueDate`).
- `app/api/calendar/tasks/[id]/route.ts` — Schedules and updates unified tasks.

### 4. Type Safety & Validation Refactoring
- Updated `features/tasks/types/index.ts` to export the canonical `Task` type (and `BoardTask` alias for UI compatibility).
- Updated `features/calendar/types/task.ts` to support column and synchronization fields.
- Updated `features/tasks/validators/index.ts` to allow optional `columnId` and support all canonical task fields (`priority`, `status`, `categorySlug`, dates, reminders).
- Fixed Next.js 16 async `params: Promise<{ ... }>` typing across all workspace API routes.

---

## Verification & Validation

### Automated Verification
1. **TypeScript Typecheck (`npx tsc --noEmit`):**
   - Result: **0 compilation errors**.
2. **Database Schema Sync:**
   - Database schema successfully pushed to Neon PostgreSQL instance using `drizzle-kit`.
3. **Next.js Production Build (`npm run build`):**
   - Verified clean compilation and bundle generation.

---

## Impact & Next Steps

This refactoring establishes the foundation required for:
- **Real Calendar ↔ Kanban Sync:** Tasks created on Kanban boards with `calendarSync = true` or `dueDate` appear automatically on the Calendar.
- **Notes ↔ Tasks Linking:** `linkedNoteId` references pages seamlessly without duplicate task creation.
- **Liveblocks Real-Time Threads:** Thread ID `task_{taskId}` now targets a single, deterministic task entity across all views.


## Improve assemblyai implementation FrontEnd