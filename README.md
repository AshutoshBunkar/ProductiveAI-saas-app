# ZSpace

**A shared workspace for planning projects, writing together and tracking what gets done.**

ZSpace brings Kanban boards, a calendar, rich-text notes, project pages, whiteboards and AI tools into one Next.js application. Keep your own work in **Personal**, or switch to a **team workspace** where members can pick up each other’s work.

[Quick start](#quick-start) · [Features](#features) · [Collaboration](#collaboration) · [Architecture](#architecture) · [Developer guide](#developer-guide) · [Troubleshooting](#troubleshooting)

## A project in ZSpace

Imagine a team preparing a product demo. One person writes the brief in a **Project Plan** page. A teammate sketches the flow on a shared whiteboard and creates a **Prepare demo** card on the Kanban board. Adding a due date puts that same card on the calendar. When someone moves it to **Done**, the dashboard and calendar read the completed task from the same database record.

The team can see the work. Each person’s assistant conversations remain private, even when a conversation creates a task that the whole workspace can see.

## Quick start

### 1. Get the code

Use **Node.js 22** and npm. The project has been tested with Node.js 22.16.0 and npm 11.8.0. The test suite uses the built-in `node:sqlite` module.

```bash
git clone https://github.com/AshutoshBunkar/ProductiveAI-saas-app.git
cd ProductiveAI-saas-app
npm ci
```

If npm stops with a peer dependency resolution error, see [Installation and runtime issues](#installation-and-runtime-issues).

### 2. Configure the application

Create a **Clerk development application** with an email-based sign-in method and an **isolated Neon PostgreSQL database**. The project uses Neon's HTTP driver. A plain local PostgreSQL connection requires a compatible driver setup.

Create an untracked `.env` beside [package.json](package.json). Replace the placeholders with credentials from your development projects. Use the same Clerk application for both Clerk keys.

```dotenv
# Core application
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_REPLACE_ME
CLERK_SECRET_KEY=sk_test_REPLACE_ME
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Uncomment only the integrations you configure
# LIVEBLOCKS_SECRET_KEY=REPLACE_ME
# GEMINI_API_KEY=REPLACE_ME
# ASSEMBLYAI_API_KEY=REPLACE_ME

# Optional model overrides
# GEMINI_MODEL=PRIMARY_MODEL_ID
# GEMINI_FALLBACK_MODEL=SECONDARY_MODEL_ID
```

Use `.env` for local development because [Drizzle Kit](drizzle.config.ts) loads it through `dotenv/config`. A database URL stored only in `.env.local` can leave the database CLI without a connection string. Restart the dev server after changing environment variables.

| Service | What it enables | Configuration |
| --- | --- | --- |
| [Clerk](https://dashboard.clerk.com/) | Sign-in, sign-up, account recovery and verified invitation recipients | Set the publishable key, secret key and local auth paths. Enable Google sign-in in Clerk if desired. |
| [Neon](https://console.neon.tech/) | Users, memberships, project content, preferences and chat history | Set `DATABASE_URL` to a development database or branch. |
| [Liveblocks](https://liveblocks.io/dashboard) | Board presence, task discussion threads and live board change events | Set `LIVEBLOCKS_SECRET_KEY`. The client authenticates through the server route. |
| [Google AI Studio](https://aistudio.google.com/) | Assistant responses, text refinement, diagram generation and tracker designs | Set `GEMINI_API_KEY` and choose model overrides if needed. |
| [AssemblyAI](https://www.assemblyai.com/) | Streaming dictation in Notes and AI Assistant | Set `ASSEMBLYAI_API_KEY` and allow microphone access in the browser. |

Only the Clerk publishable key and public route settings belong in `NEXT_PUBLIC_*` variables. Keep database credentials and provider secrets on the server. The project ignores `.env*` files in [.gitignore](.gitignore).

### 3. Prepare the database

For a **new, empty development database**, confirm the target in `DATABASE_URL`, then run the following command and review the proposed changes.

```bash
npm run db:push
```

Drizzle reads the current schema from [db/schema/index.ts](db/schema/index.ts). You can start with an empty database. ZSpace creates the local user profile during sign-in.

For an **existing database**, review the schema differences and take a backup before applying changes. The [SQL history](drizzle/) includes earlier versions of the data model. The targeted `db:notes` command only adds the notes table and index to a compatible older installation. Preview it with `npm run db:notes -- --dry-run`.

### 4. Start ZSpace

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) or the local URL printed by Next.js. Create an account, finish verification and let `/sync-user` prepare the profile.

**First check** — Create a task in Calendar, give it a date, then reload the dashboard. Open the task from **Recently updated** and check that its date and title survived the reload. This checks sign-in, profile sync, database writes and navigation without requiring an AI key.

## Features

| Area | What you can do | Route |
| --- | --- | --- |
| Dashboard | Review open and overdue work, search recent items and jump into a task, note, board or page | `/` |
| Tasks | Drag cards between columns, filter by priority or due date, assign labels and discuss tasks | `/tasks` |
| Calendar | Plan in month or week view, schedule drafts and review upcoming work | `/calendar` |
| Notes | Write in Tiptap, pin or recover notes, dictate text and refine selected passages | `/notes` |
| Pages & Spaces | Organize pages into spaces, use templates, move or duplicate pages and archive old work | `/pages-spaces` |
| Whiteboard | Sketch in Excalidraw, add sticky notes, generate diagrams and export a PNG | `/whiteboard` |
| AI Assistant | Stream responses, reopen saved conversations and request task or board actions | `/ai-assistant` |
| AI App Builder | Preview, save, pin and reopen structured trackers | `/ai-template-builder` and `/ai-apps/[appId]` |
| Workspace settings | Manage invitations, members and roles, leave a workspace or delete one you own | `/workspace-settings` |
| Settings | Manage your profile, theme, calendar defaults, task categories, AI preferences and notifications | `/settings` |

### One task across Kanban and Calendar

Both views use the [same task table](db/schema/tasks.ts). A task with a `columnId` belongs to a board. A standalone calendar task has no column.

- Calendar shows the task destination before saving. If another tab changes workspaces, switch back in that tab before retrying a draft.
- Edit a standalone Calendar task to mark it completed or reopen it. Completed tasks without dates are listed below drafts. Board completion follows Kanban.
- Move all cards out of a column before deleting it.
- New boards start with **Todo**, **In Progress** and **Done**. A board supports up to five columns.
- A board task appears in Calendar if calendar sync is enabled or the task has a scheduled date or due date. Cancelled tasks are excluded.
- Calendar places a task on its scheduled date first and falls back to its due date. The deadline remains a separate field.
- Moving a card to **Done** or **Completed** completes it. Custom column names do not imply a new workflow status.
- Rescheduling changes the same task. Deleting a board task from Calendar also removes its Kanban card.

See the [shared scheduling rules](features/tasks/taskRules.ts) and [calendar query](app/api/calendar/tasks/route.ts).

### Notes, pages and whiteboards

Use **Notes** for quick captures and drafts. The editor writes to a browser cache, then syncs revisions with the server. If another edit conflicts, ZSpace can preserve the local draft as a recovered copy.

Use **Pages & Spaces** for longer-lived documents. The [page templates](features/spaces/pageTemplates.ts) include Project Plan, Meeting Notes, PRD, Research Notes and Task Plan. Page saves check the last known update time so an older draft cannot silently overwrite a newer save.

Use **Whiteboard** for visual planning. Personal canvases stay in the browser. Team canvases sync through the server and keep a local cache. Older browser-only team canvases upload when the corresponding account opens that workspace’s dashboard or whiteboard on the original device.

> Wait for **Synced** before switching devices. **Local only** means the server has not confirmed the latest changes. Keep the browser data intact until synchronization recovers.

## Collaboration

### What teammates can see

| Content | Personal | Team workspace |
| --- | --- | --- |
| Boards and cards | Owned boards and boards explicitly shared with you | All workspace boards, with direct viewer restrictions respected |
| Calendar | Your own standalone tasks and eligible board tasks | Shared workspace tasks and eligible board tasks |
| Notes, pages and spaces | Your own documents | Existing and newly created workspace documents |
| Whiteboards | Stored in the current browser | Shared, versioned scenes |
| Generated apps | Your own trackers | Shared tracker configurations and entries |
| Assistant conversations | Private to your account | Private to your account within the selected workspace |
| Preferences and reminder inbox | Per account | Per account |

Membership grants access to existing team content as soon as the member switches into the workspace. If a document needs to remain private, create it in **Personal**.

### Roles and invitations

| Workspace action | Owner | Admin | Member |
| --- | :---: | :---: | :---: |
| View and edit shared work | Yes | Yes | Yes |
| Invite members and cancel pending member links | Yes | Yes | — |
| Invite admins or cancel pending admin links | Yes | — | — |
| Remove ordinary members | Yes | Yes | — |
| Change member roles or remove an admin | Yes | — | — |
| Delete the workspace | Yes | — | — |

A workspace owner and a board owner have different responsibilities. The board creator manages board ownership actions such as renaming or deleting that board. Team members get editor access by default. An explicit **viewer** role makes that board read-only for the recipient, including board task edits through Calendar.

**Removing a direct board role restores the workspace default.** To revoke access to the team workspace, remove the person in Workspace settings. A sole owner cannot leave the workspace.

#### Invite a teammate

1. Create or select a team workspace using the sidebar.
2. Open **Workspace settings → Invite a member**. Enter the recipient’s email address, choose a role and create the link.
3. Copy the link and share it directly. ZSpace does not send an invitation email. Links expire after seven days.
4. The recipient signs in or creates an account with the invited email address, verifies it and selects **Accept invitation**. ZSpace then switches to the joined workspace.
5. To withdraw a pending link, use **Invitations → Cancel invite**. Recipients can also decline a pending invitation from Notifications.

A workspace link uses `/workspaces/invite/[token]`. A separate board link uses `/invite/[token]` and grants a board-specific role. A team board invite still requires membership in the parent workspace.

> A link copied from `localhost` works only on the same computer. For a local two-account test, use different browser profiles. For a remote teammate, open ZSpace at a shared, reachable address before copying the link.

### How quickly changes appear

| Surface | Update behaviour |
| --- | --- |
| Open Kanban board | Liveblocks events trigger a fresh API read. Focus and periodic checks reconcile missed changes. |
| Team notes and calendar | Visible tabs check for changes about every 15 seconds. Calendar avoids refreshing over an open editor dialog. |
| Board list | Checks on focus and approximately every 20 seconds. |
| Team dashboard, whiteboards, workspace settings, space lists and app library | Refresh on focus or periodic checks, generally around 30 seconds. |
| Open pages and generated app editors | Saves detect stale versions. Preserve your draft and reload if the editor reports a conflict. |

These intervals are refresh targets. Network latency, background tabs and active edits can delay an update. Notes and whiteboards synchronize saved versions without live character-by-character or stroke-by-stroke merging.

## AI and voice

| Tool | Example | How it works |
| --- | --- | --- |
| Assistant | “Create a board called Release planning.” | Streams a response and can create a board with the default columns. |
| Note refinement | Select a paragraph and choose **Simplify**. | Sends the selected text and transformation to Gemini. Other options include grammar correction, rephrasing, length and tone changes. |
| Whiteboard diagrams | “Draw the steps from submitting a pull request to merging it.” | Validates generated nodes and edges, then lays out a flowchart, architecture diagram, mind map or process. |
| App Builder | “Track internship applications by company, role, stage and interview date.” | Generates a structured design that you can review before saving. |
| Dictation | Speak a draft into Notes or the assistant composer. | A browser audio worklet streams microphone audio to AssemblyAI using a temporary token. |

### Assistant actions and data boundaries

The [chat handler](app/api/ai-assistant/chat/route.ts) loads recent history from the signed-in user’s conversation and streams the model response. It can create tasks and boards in the active workspace. Deletion requires an explicit command such as `delete task #123` or `delete board #123`, a matching identifier and the required access. The assistant can delete only the caller’s own eligible tasks or owned boards.

The assistant cannot browse the web, independently read your notes or deliver reminders. Paste the material you want it to summarize. AI requests send relevant prompt content to the configured provider. Dictation sends recorded audio to AssemblyAI.

The [app builder](features/ai-apps/actions.ts) stores validated tracker definitions and data. Available blocks include tables, checklists, forms, notes, card grids, Kanban and calendars. Try **Placement tracker**, **DSA practice** or **Project planner** without a Gemini key. The builder does not execute generated code or formulas.

### Shared API budgets

The [server-side limiter](features/usage.ts) uses the signed-in Clerk account across all workspaces. All instances using the same Neon database share these rolling limits.

| Provider and counted operation | User / minute | User / 24h | App / minute | App / 24h |
| --- | ---: | ---: | ---: | ---: |
| Gemini generation attempts across chat, notes, diagrams and app builder | 3 | 10 | 5 | 50 |
| AssemblyAI token requests across dictation and voice agent | 1 | 3 | 3 | 12 |
| Liveblocks room authorizations | 10 | 80 | 30 | 500 |

Override individual defaults with server environment variables. Combine `GEMINI`, `ASSEMBLYAI` or `LIVEBLOCKS` with `_USER_MINUTE`, `_USER_DAY`, `_APP_MINUTE` or `_APP_DAY`. For example, `GEMINI_APP_DAY=20` allows up to 20 attempts across all accounts in 24 hours. Use whole numbers from 0 through 2000. Zero disables that provider. Keep settings consistent across deployments sharing a database.

Each reservation counts even if the provider fails or the browser disconnects. Model fallbacks and tool follow-ups reserve separately. A blocked HTTP request returns 429 and a Retry-After interval in seconds. In-progress streams and server actions report an error message. Storage failures block new calls.

The Drizzle schema includes `api_budgets`. On older installations, the first reservation tries to create this table if missing. For restricted database roles, provision it through the reviewed schema update first. Each provider row holds Clerk IDs and timestamps. Expired entries are discarded on the next successful reservation. Keep this table private.

These are application defaults. Check the provider dashboards for actual credits and set provider-side spending controls where available. Token issuance limits cannot measure connection time or prevent reuse of an unexpired token. Dictation requests a five-second redemption window and a two-minute session limit. Other apps using the same keys consume additional credits.

### Gemini configuration

The server checks `GEMINI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` and `GOOGLE_GEN_AI_API_KEY` in that order. Configure one key. The following values are the [repository defaults](features/gemini.ts). Model access depends on your provider project.

| Variable | Default behaviour |
| --- | --- |
| `GEMINI_MODEL` | Defaults to `gemini-3.1-flash-lite`. |
| `GEMINI_FALLBACK_MODEL` | Defaults to `gemini-3.5-flash-lite` when neither model is configured. Setting a custom primary disables the implicit fallback. |

The fallback runs on an initial provider rejection with HTTP 404, 500, 502, 503 or 504. It does not restart an active stream or replay tool actions. If a response fails after an action, check the workspace before repeating the request.

## Architecture

ZSpace runs as a Next.js App Router application. React components call route handlers and server actions. The server resolves the signed-in account and the active workspace before querying application data.

```mermaid
flowchart TD
    UI["Browser · React and Zustand"] -->|Requests| API["Next.js routes and server actions"]
    API -->|Session and identity| Clerk["Clerk"]
    API -->|Membership and role checks| Access["Workspace access rules"]
    Access --> ORM["Drizzle ORM"]
    ORM --> DB[("Neon PostgreSQL")]
    API -->|Prompts and structured output| Gemini["Gemini"]
    API -->|Room authorization| Live["Liveblocks"]
    UI <-->|Presence, events and threads| Live
    API -->|Temporary token request| Voice["AssemblyAI"]
    UI <-->|Audio and transcript| Voice
```

### Technology stack

| Layer | Technologies |
| --- | --- |
| Application | Next.js 16, React 19, TypeScript, npm |
| Interface | Tailwind CSS 4, Lucide, CSS theme tokens, Liquid Glass surfaces and responsive scene backgrounds |
| Client state and forms | Zustand, Immer, React Hook Form, Zod |
| Data | PostgreSQL, Neon HTTP driver, Drizzle ORM and Drizzle Kit |
| Identity and collaboration | Clerk, Liveblocks |
| Editors and planning | Tiptap, Excalidraw, DnD Kit, date-fns |
| AI and audio | Vercel AI SDK, Google Generative AI SDK, AssemblyAI, Web Audio and WebSocket APIs |
| Quality checks | Node.js test runner, SQLite fixtures, TypeScript and ESLint |

See [package.json](package.json) for dependency ranges and [package-lock.json](package-lock.json) for the resolved versions.

### Request and storage model

1. [proxy.ts](proxy.ts) protects application pages. Sign-in, sign-up, account sync and workspace invitation entry points can render before authentication. API handlers perform their own checks.
2. [Account sync](app/sync-user/sync.ts) associates a Clerk identity with the database profile. Return paths are restricted by [authPaths.ts](app/components/authPaths.ts).
3. [Access rules](db/access.ts) resolve the selected workspace against current membership. Personal uses a null workspace ID and creator-specific filters. Team queries use workspace membership, with additional board and owner checks where applicable.
4. [Board sync](features/collaboration/providers/BoardSync.tsx) uses events to tell clients when to refetch. PostgreSQL holds the task data. Liveblocks provides presence and discussion threads in rooms named `board_<id>`.
5. [Notes](features/notes/hooks/useNotesSync.ts) and [whiteboards](features/whiteboard/useBoardDocuments.ts) use account- and workspace-specific browser caches. Revision checks protect pending edits, and deletion records prevent an older device from restoring removed content.

### Database map

| Schema module | Main records and responsibilities |
| --- | --- |
| [Users](db/schema/users.ts) | Local identities, account preferences and active workspace selection |
| [Workspaces](db/schema/workspaces.ts) | Workspaces, memberships, roles, invitation recipients, tokens and expiry |
| [Boards](db/schema/boards.ts) | Boards, ordered columns, direct board roles, activity and collaboration invitations |
| [Tasks](db/schema/tasks.ts) | Canonical tasks, positions, scheduling, categories, labels, task-label links and reminders |
| [Documents](db/schema/notes.ts) | Versioned notes and team whiteboard scenes, plus spaces and their pages |
| [AI](db/schema/ai.ts) | Conversations, messages, voice session records and generated apps |

The `notes` table stores both standalone notes and team canvases. Their IDs use separate `note_` and `board_` prefixes. Pages belong to spaces in separate tables. Generated apps store workspace identity and revision information in their JSON configuration.

## Developer guide

### Where to start

| Path | Responsibility |
| --- | --- |
| [app/layout.tsx](app/layout.tsx) and [app/page.tsx](app/page.tsx) | Root providers, theme initialization and dashboard data |
| [app/components/](app/components/) | Shared shell, navigation, account screens, dashboard and notification inbox |
| [app/api/](app/api/) | HTTP route handlers and provider integrations |
| [features/](features/) | Feature components, stores, hooks, services, validators and server actions |
| [db/](db/) and [drizzle/](drizzle/) | Database client, access rules, schema source and SQL history |
| [app/tokens.css](app/tokens.css), [app/liquid.css](app/liquid.css) and [app/scenes.css](app/scenes.css) | Theme colors, sizing, glass effects and per-route backgrounds |
| [public/scenes/](public/scenes/) and [public/worklets/](public/worklets/) | Responsive scene assets and the microphone audio processor |
| [tests/](tests/) | Integration-style database fixtures, permission tests, sync logic and UI regression checks |

### HTTP routes

These routes serve the ZSpace client. They use the signed-in session and the selected workspace where applicable. Bracketed segments represent dynamic values.

<details>
<summary>Workspace and board access</summary>

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/workspaces` | List memberships and active workspace, or create a workspace |
| GET, PUT, DELETE | `/api/workspaces/[id]` | Read, update or delete a workspace |
| PUT | `/api/workspaces/active` | Switch workspace. A null `workspaceId` selects Personal. |
| GET | `/api/workspaces/[id]/members` | List current members |
| PUT, DELETE | `/api/workspaces/[id]/members/[memberId]` | Change role or remove a member using their user ID |
| POST | `/api/workspaces/[id]/leave` | Leave the workspace |
| GET, POST, DELETE | `/api/workspaces/[id]/invites` | List, create or cancel invitations. Cancellation uses `?inviteId=...`. |
| POST, DELETE | `/api/workspaces/accept` | Accept or decline a workspace link using its token |
| POST | `/api/workspaces/invites/[token]/accept` | Compatibility route for invitation acceptance |
| GET, POST | `/api/collaboration/boards/[boardId]/members` | List direct roles or generate a board invitation |
| PATCH, DELETE | `/api/collaboration/boards/[boardId]/members/[memberId]` | Update or remove a direct board role |
| POST | `/api/collaboration/invites/[token]` | Accept a board invitation |
| POST | `/api/liveblocks-auth` | Issue access to an authorized board room |

</details>

<details>
<summary>Tasks, documents, AI and account settings</summary>

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/tasks/boards` | List or create boards |
| GET, PATCH, DELETE | `/api/tasks/boards/[boardId]` | Load details, edit or delete a board |
| POST | `/api/tasks/columns` | Add a column |
| PATCH, DELETE | `/api/tasks/columns/[columnId]` | Edit or delete a column |
| PUT | `/api/tasks/columns/reorder` | Persist column order |
| POST | `/api/tasks/board-tasks` | Create a card |
| PATCH, DELETE | `/api/tasks/board-tasks/[taskId]` | Update or delete a card |
| PUT | `/api/tasks/board-tasks/move` | Move a card and reorder affected columns |
| GET, POST | `/api/tasks/labels` | List or create labels |
| PATCH, DELETE | `/api/tasks/labels/[labelId]` | Edit or delete a label |
| GET, POST | `/api/calendar/tasks` | Query calendar items or create a task. Both require `x-calendar-scope` with the app user ID and workspace ID separated by a colon. Use `personal` for Personal. |
| PUT, DELETE | `/api/calendar/tasks/[id]` | Reschedule, edit or delete a task |
| GET, PUT | `/api/notes` | Read and save versioned notes using `x-notes-scope` |
| GET, PUT | `/api/whiteboard` | Read and save team scenes using `x-board-scope` |
| POST | `/api/whiteboard/generate-diagram` | Generate a validated diagram |
| POST | `/api/ai-refine` | Refine selected text |
| POST | `/api/ai-assistant/chat` | Stream an assistant response and supported tool results |
| GET, POST | `/api/ai-assistant/conversations` | List or create conversations |
| GET, DELETE | `/api/ai-assistant/conversations/[id]` | Read or delete a conversation |
| GET | `/api/assemblyai/token` and `/api/assemblyai/agent-token` | Request temporary streaming or agent credentials. Dictation uses the streaming route. |
| GET, PATCH | `/api/settings/notifications` | Load pending alerts or update notification preferences |
| GET | `/api/billing` | Return the current free plan. Paid checkout is disabled. |

</details>

Pages and spaces, generated apps and account settings also use server actions. See [space actions](features/spaces/actions.ts), [app actions](features/ai-apps/actions.ts) and [settings actions](app/settings/actions.ts).

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run dev:lan` | Bind the development server to all interfaces for trusted local network testing |
| `npm test` | Run all `tests/*.test.cjs` suites |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm run lint` | Lint application code, features, database code and the proxy |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run db:generate` | Generate migration files from schema changes |
| `npm run db:push` | Compare and apply the schema directly to the configured database |
| `npm run db:studio` | Inspect the configured database with Drizzle Studio |
| `npm run db:notes` | Run the targeted [notes setup script](scripts/setup-notes.cjs) |

### Verify a change

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The [workspace suite](tests/workspace.test.cjs) exercises real access predicates with isolated SQLite fixtures. Other suites cover authentication redirects, saved apps, AI provider errors, dictation cleanup, whiteboard recovery, dashboard summaries, preferences, themes and loading states. Provider mocks cannot establish whether a real account has quota or a microphone works on a particular device.

For a production-style local run, use `npm start` after a successful build. Hosting requires a server runtime for route handlers and server actions. Configure the environment and database separately for each deployment. Use a reachable HTTPS origin for remote invitations and microphone tests.

### Two-account collaboration check

Use disposable project content and two browser profiles with different verified accounts.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Account A creates a workspace, a note and a dated board card. | Both items appear in A’s team workspace. |
| 2 | A invites B. B opens the link and accepts. | B joins the workspace and can see the existing content. |
| 3 | B moves the card to Done. A opens Calendar. | The original task is complete and no duplicate appears. |
| 4 | A and B edit the same note before both versions sync. | A conflicting local edit can be recovered separately. |
| 5 | B creates a team whiteboard and waits for Synced. A opens Whiteboard. | A can open the saved scene from a different browser profile. |
| 6 | B switches to Personal and opens AI Assistant. | Team items are separated from Personal, and A’s chat history is absent. |
| 7 | A creates a separate test invitation and cancels it before acceptance. | The cancelled link cannot add a member. |

## Troubleshooting

### Installation and runtime issues

| Symptom | What to check |
| --- | --- |
| npm reports `ERESOLVE` | Use the committed lockfile and Node.js 22. If older nested React peer ranges block installation, try `npm ci --legacy-peer-deps`, then run the checks above. |
| npm reports `ENOTFOUND` or `ENOTCACHED` | Check network access to the npm registry. Offline installation requires cached dependencies. |
| Drizzle cannot find the database | Confirm `DATABASE_URL` is in the root `.env` and the CLI is running from the project directory. |
| Sign-in succeeds but account setup stalls | Check that Clerk keys belong to the same application, cookies are allowed, the system clock is accurate and the database is reachable. |
| A teammate cannot open an invitation | Check the link’s host, expiry, cancellation status and verified recipient email. For a board link, verify team membership too. |
| Shared work appears missing | Compare the active workspace in both sessions. Check the sync indicator and any direct viewer role. Open legacy team whiteboards on the browser that originally stored them. |
| Board presence or threads are unavailable | Verify `LIVEBLOCKS_SECRET_KEY` and the response from `/api/liveblocks-auth` for the selected board. |
| Gemini returns 403, 404 or 429 | Check project permissions for 403, model availability for 404 and quota or rate limits for 429. Check the AI preference in Settings as well. |
| Dictation cannot start | Check the AssemblyAI key, microphone permission, secure browser context and access to the streaming service. |

### Current limits

- Invitations are shared manually. The notification inbox shows eligible invitations and reminders inside ZSpace.
- Personal whiteboards depend on browser storage. Export important sketches before clearing site data.
- Shared editing uses saved versions and conflict handling. Simultaneous edits may require reviewing a recovered copy or reloading a newer version.
- Billing exposes a free plan. Paid checkout and subscription renewal are disabled.

## Contributing

Create a branch for one change, add a regression test for the affected workflow and run the verification commands. In the pull request, explain the user-visible behaviour, any schema or environment changes and how you tested Personal and team access. Keep credentials, private workspace data and invitation tokens out of commits and screenshots.

## License

MIT License
