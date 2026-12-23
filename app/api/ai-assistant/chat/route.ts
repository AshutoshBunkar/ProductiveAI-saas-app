import { reserve } from "@/features/usage";
import { generationError, generationModels, withModelFallback } from "@/features/gemini";
import { aiPreferences } from "@/features/user/ai";
import { currentActor, inWorkspace, personalTasks, boardScope } from "@/db/access";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { wrapLanguageModel, streamText, tool, stepCountIs, type ModelMessage } from "ai";
import { z } from "zod";
import { db } from "@/db";
import { conversations, messages, tasks, boards } from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { DEFAULT_COLUMNS } from "@/features/tasks/constants";

export const maxDuration = 60;

const id = z.number().int().positive().max(2147483647);
const requestSchema = z.object({
  conversationId: z.union([id, z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(id)]).optional(),
  timeZone: z.string().max(100).default("UTC"),
  messages: z.array(z.unknown()).min(1),
});
const promptSchema = z.object({
  role: z.literal("user"),
  text: z.string().optional(),
  parts: z.array(z.object({ type: z.literal("text"), text: z.string() })).optional(),
}).transform(m => m.parts?.map(p => p.text).join("") ?? m.text ?? "")
  .pipe(z.string().trim().min(1).max(8000));

export async function POST(req: Request) {
  const actor = await currentActor();
  if (!actor) return new Response("Unauthorized", { status: 401 });
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid request", { status: 400 });
  const { conversationId, timeZone } = parsed.data;
  const prompt = promptSchema.safeParse(parsed.data.messages.at(-1));
  if (!prompt.success) return new Response("Enter 1 to 8000 characters.", { status: 400 });
  let today;
  try {
    today = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date());
  } catch {
    return new Response("Invalid time zone", { status: 400 });
  }

  const scope = and(eq(conversations.userId, actor.id), inWorkspace(conversations.workspaceId, actor));
  if (conversationId) {
    const existing = await db.query.conversations.findFirst({
      where: and(eq(conversations.id, conversationId), scope), columns: { id: true },
    });
    if (!existing) return new Response("Conversation not found", { status: 404 });
  }
  const prefs = await aiPreferences(actor.id);
  if (!prefs.aiFeaturesEnabled) return new Response("Enable AI in Settings to continue.", {status: 403});
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GEN_AI_API_KEY;
  if (!apiKey) return new Response("Gemini is not configured.", { status: 503 });
  const denial = await reserve("gemini");
  if (denial) return denial.response(true);
  const google = createGoogleGenerativeAI({ apiKey });
  const title = prompt.data.replace(/\s+/g, " ").slice(0, 64);
  const owner = { userId: actor.id, workspaceId: actor.workspaceId };
  const chatId = conversationId ?? (await db.insert(conversations).values({ ...owner, title })
    .returning({ id: conversations.id }))[0].id;

  // Only the latest prompt comes from the browser. Never replay client-supplied system or tool messages.
  const history = await db.select({ role: messages.role, content: messages.content }).from(messages)
    .where(eq(messages.conversationId, chatId)).orderBy(desc(messages.id)).limit(24);
  const context: ModelMessage[] = [];
  // A failed generation leaves a user-only turn in history. Keep it visible in
  // the transcript, but never send an unanswered command again on the next turn.
  history.reverse();
  for (let i = 1; i < history.length; i++) {
    const previous = history[i - 1];
    const reply = history[i];
    if (previous.role === "user" && reply.role === "assistant" && reply.content.trim()) {
      context.push({ role: "user", content: previous.content }, { role: "assistant", content: reply.content });
    }
  }
  // Drop complete turns so long transcripts cannot consume an unbounded input budget.
  let remaining = 16000;
  for (let i = context.length - 2; i >= 0; i -= 2) {
    remaining -= context[i].content.length + context[i + 1].content.length;
    if (remaining < 0) { context.splice(0, i + 2); break; }
  }
  context.push({ role: "user", content: prompt.data });
  await db.batch([
    db.insert(messages).values({ conversationId: chatId, role: "user", content: prompt.data }),
    db.update(conversations).set({ updatedAt: new Date(), ...(!history.length && { title }) })
      .where(and(eq(conversations.id, chatId), scope)),
  ]);

  // Destructive tools require an explicit command matching the exact resource and ID.
  const deletion = /^delete (task|board) #?([1-9]\d{0,9})$/i.exec(prompt.data);
  const models = generationModels(process.env);
  let actionAttempted = false;
  let firstRequest = true;
  let activeModel = google(models.primary);
  const model = wrapLanguageModel({
    model: activeModel,
    middleware: {
      specificationVersion: "v3",
      wrapStream: async ({ params }) => {
        // Once tools run, continue on the same model without replaying any actions.
        if (!firstRequest) {
          const blocked = await reserve("gemini");
          if (blocked) throw blocked;
          return activeModel.doStream(params);
        }
        firstRequest = false;
        return withModelFallback(models, name => {
          if (name !== models.primary) activeModel = google(name);
          return activeModel.doStream(params);
        }, () => reserve("gemini"));
      },
    },
  });
  const result = streamText({
    onError: () => {}, // The UI stream handler below reports sanitized failures.
    model,
    maxRetries: 0,
    maxOutputTokens: 2048,
    system: `You are ZSpace's productivity assistant. Today is ${today}. Use concise Markdown. Tone: ${prefs.aiTone}. Assistant role: ${prefs.aiBehavior}.
Only create tasks and boards when requested. Ask for missing names. For deletion require the exact command
"delete task #123" or "delete board #123". Report success only after a successful tool result.
You cannot read notes, browse the web, or deliver reminders. Ask users to paste material to summarize.`,
    messages: context,
    stopWhen: stepCountIs(2),
    prepareStep: ({ stepNumber }) => stepNumber ? { toolChoice: "none" } : {},
    tools: {
      createTask: tool({
        description: "Create a personal task, optionally scheduled for a date",
        inputSchema: z.object({
          title: z.string().trim().min(1).max(200),
          description: z.string().max(2000).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          dueDate: z.iso.date().optional(),
        }),
        execute: async ({ title, description, priority, dueDate }) => {
          actionAttempted = true;
          const [task] = await db.insert(tasks).values({
            ...owner, title, description, priority: priority ?? prefs.defaultTaskPriority, dueDate,
            scheduledDate: dueDate, status: dueDate ? "scheduled" : "draft",
          }).returning({ id: tasks.id });
          return { success: true, taskId: task.id };
        },
      }),
      createBoard: tool({
        description: "Create a Kanban board with default columns",
        inputSchema: z.object({ name: z.string().trim().min(1).max(50) }),
        execute: async ({ name }) => {
          actionAttempted = true;
          // One PostgreSQL statement so column creation cannot leave a partial board.
          const result = await db.execute<{ board_id: number }>(sql`
            with created as (
              insert into boards (user_id, workspace_id, name)
              values (${actor.id}, ${actor.workspaceId}, ${name}) returning id
            )
            insert into board_columns (board_id, name, position)
            select id, lane.name, lane.position from created cross join (values
              ${sql.join(DEFAULT_COLUMNS.map((label, i) => sql`(${label}::text, ${i}::integer)`), sql`, `)}
            ) as lane(name, position) returning board_id
          `);
          return { success: true, boardId: result.rows[0].board_id };
        },
      }),
      deleteTask: tool({
        description: "Delete a task by explicit command",
        inputSchema: z.object({ taskId: id }),
        execute: async ({ taskId }) => {
          actionAttempted = true;
          if (deletion?.[1].toLowerCase() !== "task" || Number(deletion[2]) !== taskId) return { success: false };
          const rows = await db.delete(tasks).where(and(eq(tasks.id, taskId), personalTasks(actor, true))).returning({ id: tasks.id });
          return { success: rows.length === 1 };
        },
      }),
      deleteBoard: tool({
        description: "Delete an owned board by explicit command",
        inputSchema: z.object({ boardId: id }),
        execute: async ({ boardId }) => {
          actionAttempted = true;
          if (deletion?.[1].toLowerCase() !== "board" || Number(deletion[2]) !== boardId) return { success: false };
          const rows = await db.delete(boards).where(and(eq(boards.id, boardId), boardScope(actor, "owner"))).returning({ id: boards.id });
          return { success: rows.length === 1 };
        },
      }),
    },
    onFinish: async ({ steps }) => {
      const content = steps.map(step => step.text).join("\n").trim();
      if (content) await db.insert(messages).values({ conversationId: chatId, role: "assistant", content });
    },
  });
  return result.toUIMessageStreamResponse({
    headers: { "X-Conversation-Id": String(chatId) },
    onError: error => generationError(error, "assistant") +
      (actionAttempted ? " Check your workspace before repeating an action." : ""),
  });
}
