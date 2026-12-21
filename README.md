# ZSpace

ZSpace brings notes, tasks, whiteboards and calendar planning into a Next.js workspace. The [dashboard](app/page.tsx) loads a signed-in user's work across spaces, including tasks, pages, boards and conversations.

## Explore the workspace

| Area | Try this |
| --- | --- |
| Notes | Capture a project brief, dictate with voice, and sync changes across your workspace. |
| Spaces & Pages | Organize rich-text pages into shared spaces with reusable templates. |
| Tasks | Move cards through the Kanban board with Liveblocks presence and task threads. |
| Calendar | Schedule tasks and review them alongside synced board items. |
| Whiteboard | Sketch workflows on Excalidraw or generate diagrams with AI. |
| AI Assistant | Chat with streaming responses and voice dictation in persistent conversations. |
| AI Apps | Build and run custom block-based apps with the template builder. |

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
| [Root layout](app/layout.tsx) | Provides Clerk authentication, themes, and global styles to the Next.js 16 App Router. |
| [Dashboard](app/page.tsx) | Checks the session, looks up the user and loads workspace data. |
| [Database client](db/index.ts) | Connects Drizzle ORM to Neon over HTTP. |
| [Access control](db/access.ts) | Centralizes workspace and board permission checks for API routes and actions. |
| [Schema exports](db/schema/index.ts) | Collects modular table definitions used by the app and Drizzle Kit. |
| [Theme provider](app/components/ThemeProvider.tsx) | Manages theme tokens and visual scenes across the app. |

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Node.js test suite under `tests/`. |
| `npm run typecheck` | Run TypeScript type checking without emitting files. |
| `npm run lint` | Lint `app`, `features`, `db`, and `proxy.ts` with ESLint. |
| `npm run db:generate` | Generate migrations from schema changes. |
| `npm run db:notes` | Run the notes setup script (`scripts/setup-notes.cjs`). |
| `npm run db:studio` | Inspect the configured database locally. |
| `npm run build` | Build the Next.js application. |
| `npm start` | Serve the production build locally. |

## Roadmap

Planned work includes richer AI-assisted task creation, @mentions, focus sessions, and automated reminder delivery.

## Contributing

Open a pull request describing the workflow you changed, how you tested it and any schema or configuration changes. Keep credentials out of commits and screenshots.

## License

MIT License
