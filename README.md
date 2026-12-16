# ZSpace

ZSpace brings notes, tasks, whiteboards and calendar planning into a Next.js workspace. The [dashboard](app/page.tsx) loads a signed-in user's work across spaces, including tasks, pages, boards and conversations.

## Explore the workspace

| Area | Try this |
| --- | --- |
| Notes | Capture a project brief and break it into action items. |
| Tasks | Move a card through the Kanban board as work progresses. |
| Calendar | Review the schedule alongside the task list. |
| Whiteboard | Sketch a workflow and test collaboration with a second account. |

AI and collaboration features depend on external services. Configure each integration before testing it.

## Run locally

Use Node.js 22, npm, a Clerk development application and an isolated Neon PostgreSQL database.

```bash
git clone https://github.com/AshutoshBunkar/ProductiveAI-saas-app.git
cd ProductiveAI-saas-app
npm install
```

### Configure services

Create an untracked `.env` in the project root. Both Next.js and the [Drizzle CLI configuration](drizzle.config.ts) need access to the database URL.

```dotenv
DATABASE_URL=your_neon_development_connection_string
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
LIVEBLOCKS_SECRET_KEY=your_liveblocks_secret_key
```

The [Liveblocks authorization route](app/api/liveblocks-auth/route.ts) uses the last key. Only the Clerk publishable key belongs in the browser.

### Prepare the database

Check that `DATABASE_URL` points to an empty development database. Review any schema changes before accepting them.

```bash
npm run db:push
npm run dev
```

Visit [localhost on port 3000](http://localhost:3000). Sign in and allow the app to sync your user record. Create a test page, reload and confirm it appears in the same workspace.

## Code guide

| Entry point | Responsibility |
| --- | --- |
| [Root layout](app/layout.tsx) | Provides Clerk authentication to the Next.js 16 App Router. |
| [Dashboard](app/page.tsx) | Checks the session, looks up the user and loads workspace data. |
| [Database client](db/index.ts) | Connects Drizzle ORM to Neon over HTTP. |
| [Schema exports](db/schema/index.ts) | Collects table definitions used by the app and Drizzle Kit. |

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Generate migrations from schema changes. |
| `npm run db:studio` | Inspect the configured database locally. |
| `npm run build` | Build the Next.js application. |
| `npm start` | Serve the production build locally. |

## Roadmap

Planned work includes richer AI-assisted task creation, shared workspace controls, comments, mentions, focus sessions and reminders.

## Contributing

Open a pull request describing the workflow you changed, how you tested it and any schema or configuration changes. Keep credentials out of commits and screenshots.

## License

MIT License
