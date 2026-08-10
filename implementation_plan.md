# Architecture Fix — Single Source of Truth for Tasks

## What This Fixes

Right now the project has two independent task tables:

| Table | Used by | Fields |
|---|---|---|
| `tasks` | Calendar only | `status`, `scheduledDate`, `reminderDate`, `categorySlug`, `color` |
| `board_tasks` | Kanban only | `columnId`, `position`, `calendarSync`, `linkedNoteId`, `labels` |

These are completely siloed — a Calendar task is not a Kanban task and vice versa. This violates the AGENTS.md principle of a **single source of truth**. Any Calendar ↔ Kanban sync would require syncing two different tables, which is fragile and error-prone.

**The fix:** Merge both into one canonical `tasks` table that supports all views (Kanban, Calendar, Dashboard, AI). Kanban-specific fields (`columnId`, `position`) become nullable so that a task that lives only in the Calendar doesn't need a column.

---

## User Review Required

> [!IMPORTANT]
> **No existing data will be lost.** The migration adds new columns to `board_tasks` and `tasks`, and renames `board_tasks` → `tasks`. Since this is a dev database (Neon), we will push the new schema with `drizzle-kit push`. If you have important data you'd like preserved, let me know before proceeding.

> [!WARNING]
> **All API routes, services, and components that reference `board_tasks` or the calendar `tasks` table will be updated.** This is a broad refactor but it is surgical — the existing UI behavior will be preserved.

---

## Open Questions

> [!IMPORTANT]
> **Q: Where should Kanban-created tasks appear in Calendar?**
> Options:
> - Only show in Calendar if `calendarSync = true` (current intent of the flag)
> - Always show in Calendar if they have a `dueDate`
>
> **Recommendation:** Show in Calendar if `calendarSync = true` OR `scheduledDate` is set. This keeps the Calendar clean by default but lets users explicitly sync tasks across views.

---

## Proposed Changes

### Phase 1 — Database Schema

#### [MODIFY] [schema.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema.ts)

Merge `tasks` and `board_tasks` into a single canonical `tasks` table with all fields from both. The merged model:

```
tasks
├── id
├── userId               (FK → users)
├── workspaceId          (FK → workspaces, nullable)
│
│── Kanban fields ───────────────────────
├── columnId             (FK → board_columns, nullable — null means "not on any board")
├── position             (nullable — only meaningful when columnId is set)
├── linkedNoteId         (nullable)
├── labels               (via task_labels join table)
│
│── Calendar fields ─────────────────────
├── scheduledDate        (nullable)
├── reminderDate         (nullable)
├── reminderTime         (nullable)
├── categorySlug
│
│── Shared fields ───────────────────────
├── title
├── description
├── priority             ("low" | "medium" | "high" | "urgent")
├── status               ("draft" | "scheduled" | "in_progress" | "completed" | "cancelled")
├── dueDate              (nullable)
├── calendarSync         (boolean, default false)
├── color
├── createdAt
└── updatedAt
```

The `board_tasks` table and `task_labels` join table are **dropped** and **replaced** by the merged schema. `task_labels` is re-pointed to `tasks.id`.

---

### Phase 2 — Schema Split (db/schema/)

Split the monolithic `schema.ts` (701 lines) into domain files:

#### [NEW] [db/schema/users.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/users.ts)
- `users`, `userSettings`, `posts`

#### [NEW] [db/schema/workspaces.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/workspaces.ts)
- `workspaces`, `workspaceMembers`, `workspaceInvites`

#### [NEW] [db/schema/tasks.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/tasks.ts)
- Canonical `tasks` table (merged)
- `taskCategories`, `reminders`
- `labels`, `taskLabels`

#### [NEW] [db/schema/boards.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/boards.ts)
- `boards`, `boardColumns`
- `boardMembers`, `boardActivity`, `collaborationInvites`

#### [NEW] [db/schema/notes.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/notes.ts)
- `spaces`, `pages`

#### [NEW] [db/schema/ai.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/ai.ts)
- `conversations`, `messages`, `voiceSessions`, `generatedApps`

#### [NEW] [db/schema/index.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema/index.ts)
- Re-exports everything from all domain files

#### [MODIFY] [db/index.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/index.ts)
- Import from `./schema` instead of `./schema.ts`

#### [DELETE] [db/schema.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/schema.ts)
- Replaced by `db/schema/` directory

---

### Phase 3 — Types

#### [MODIFY] [features/tasks/types/index.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/features/tasks/types/index.ts)
- Update `BoardTask` → `Task` with all merged fields
- Add `columnId`, `position`, `scheduledDate`, `status`, `categorySlug` etc.

#### [MODIFY] [features/calendar/types/task.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/features/calendar/types/task.ts)
- Update to use the same canonical `Task` type (or re-export from tasks feature)

---

### Phase 4 — API Routes

#### [MODIFY] [app/api/tasks/board-tasks/route.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/app/api/tasks/board-tasks/route.ts)
- Now inserts into `tasks` table (with `columnId`)

#### [MODIFY] [app/api/calendar/tasks/route.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/app/api/calendar/tasks/route.ts)
- Now reads from canonical `tasks` table
- Filters: `scheduledDate` OR `calendarSync = true`

#### Update all `[taskId]` / `[id]` sub-routes for both APIs

---

### Phase 5 — Services & Validators

#### [MODIFY] [features/tasks/validators/index.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/features/tasks/validators)
- Update `createTaskSchema` to include merged fields

#### [MODIFY] [features/calendar/services/taskService.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/features/calendar/services/taskService.ts)
- No URL change needed — still hits `/api/calendar/tasks`, which now reads from unified table

---

### Phase 6 — db/index.ts re-exports

#### [MODIFY] [db/index.ts](file:///c:/Users/ASUS/OneDrive/Desktop/coding/GitProjects/ai-saas-app/db/index.ts)
- Export `tasks` (was previously `boardTasks` + separate `tasks`)
- Remove `boardTasks` export

---

## Verification Plan

### Automated
```bash
npm run build   # TypeScript compile check
```

### Manual
1. Create a Kanban task → verify it appears in the DB `tasks` table with a `columnId`
2. Create a Calendar task → verify it appears in the same `tasks` table with `columnId = null`
3. Toggle `calendarSync = true` on a Kanban task → verify it appears in Calendar view
4. Drag a Calendar task onto a date → verify `scheduledDate` is updated on the single row
