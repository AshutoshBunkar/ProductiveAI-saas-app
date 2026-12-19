import { currentActor, inWorkspace, personalTasks, boardScope } from "@/db/access";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText, tool } from "ai";
import { z } from "zod";
import { db } from "@/db";
import { conversations, messages as dbMessages, tasks, boards } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export const maxDuration = 30; // 30 seconds

// ─── Tool Schemas ──────────────────────────────────────────────────────────────

const createTaskSchema = z.object({
  title: z.string().describe("The title of the task"),
  description: z.string().optional().describe("Task description"),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  dueDate: z.string().optional().describe("Due date in YYYY-MM-DD format"),
});

const deleteTaskSchema = z.object({
  taskId: z.number().describe("The ID of the task to delete"),
});

const createBoardSchema = z.object({
  name: z.string().describe("The name of the board"),
});

const deleteBoardSchema = z.object({
  boardId: z.number().describe("The ID of the board to delete"),
});

// ─── POST /api/ai-assistant/chat ──────────────────────────────────────────────

export async function POST(req: Request) {
  const dbUser = await currentActor();
  if (!dbUser) return new Response("Unauthorized", { status: 401 });
  const { messages, conversationId } = await req.json();
  if (!Array.isArray(messages) || !messages.length) return new Response("Messages required", { status: 400 });
  if (conversationId != null) {
    const id = Number(conversationId);
    if (!Number.isSafeInteger(id) || id <= 0 || String(id) !== String(conversationId)) {
      return new Response("Invalid conversation", { status: 400 });
    }
    const conversation = await db.query.conversations.findFirst({
      where: and(eq(conversations.id, id), eq(conversations.userId, dbUser.id), inWorkspace(conversations.workspaceId, dbUser)),
      columns: { id: true },
    });
    if (!conversation) return new Response("Conversation not found", { status: 404 });
  }

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  });

  // Save the latest user message to the DB
  const latestMessage = messages[messages.length - 1];
  if (latestMessage.role === "user" && conversationId) {
    await db.insert(dbMessages).values({
      conversationId: parseInt(conversationId),
      role: "user",
      content: latestMessage.text || latestMessage.content || latestMessage.parts?.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('') || "",
    });
  }

  const coreMessages = messages.map((m: any) => ({
    role: m.role === "assistant" || m.role === "user" || m.role === "system" ? m.role : "user",
    content: m.content || m.text || m.parts?.filter((p: any) => p.type === "text").map((p: any) => p.text).join("") || "",
  }));

  const result = streamText({
    model: google("gemini-2.5-flash"),
    system: `You are the AI Assistant for a productivity app. You act as a central command center.
You can help users manage tasks, calendars, kanban boards, notes, and templates.
You must only access and modify data belonging to the current user (which is handled securely via tools).
If a user asks you to perform an action but does not provide enough information (e.g. "Create a task" without a title), ask them for the missing details.
Always respond in a helpful, friendly, and concise manner.
Use markdown formatting where appropriate.
If you use a tool to create or delete something, inform the user about the result.
`,
    messages: coreMessages,
    tools: {
      createTask: tool({
        description: "Create a new task for the user",
        parameters: createTaskSchema,
        // @ts-expect-error Vercel AI SDK TS inference issue
        execute: async (args: z.infer<typeof createTaskSchema>) => {
          const { title, description, priority, dueDate } = args;
          const [newTask] = await db
            .insert(tasks)
            .values({
              userId: dbUser.id,
              workspaceId: dbUser.workspaceId,
              title,
              description: description || null,
              priority: priority || "medium",
              dueDate: dueDate || null,
            })
            .returning({ id: tasks.id });
          return { success: true, taskId: newTask.id };
        },
      }),
      deleteTask: tool({
        description: "Delete a specific task by ID",
        parameters: deleteTaskSchema,
        // @ts-expect-error Vercel AI SDK TS inference issue
        execute: async (args: z.infer<typeof deleteTaskSchema>) => {
          const { taskId } = args;
          const [deleted] = await db.delete(tasks)
            .where(and(eq(tasks.id, taskId), personalTasks(dbUser, true))).returning({ id: tasks.id });
          if (!deleted) return { success: false, message: "Not found or access denied" };
          return { success: true, message: "Task deleted successfully" };
        },
      }),
      createBoard: tool({
        description: "Create a new Kanban board",
        parameters: createBoardSchema,
        // @ts-expect-error Vercel AI SDK TS inference issue
        execute: async (args: z.infer<typeof createBoardSchema>) => {
          const { name } = args;
          const [newBoard] = await db
            .insert(boards)
            .values({
              userId: dbUser.id,
              workspaceId: dbUser.workspaceId,
              name,
            })
            .returning({ id: boards.id });
          return { success: true, boardId: newBoard.id };
        },
      }),
      deleteBoard: tool({
        description: "Delete a Kanban board by ID",
        parameters: deleteBoardSchema,
        // @ts-expect-error Vercel AI SDK TS inference issue
        execute: async (args: z.infer<typeof deleteBoardSchema>) => {
          const { boardId } = args;
          const [deleted] = await db.delete(boards)
            .where(and(eq(boards.id, boardId), boardScope(dbUser, "owner"))).returning({ id: boards.id });
          if (!deleted) return { success: false, message: "Not found or access denied" };
          return { success: true, message: "Board deleted successfully" };
        },
      }),
      // Expand with more tools for notes, templates, calendar as needed
    },
    onFinish: async ({ text, toolCalls, toolResults }) => {
      // Save AI response to DB
      if (conversationId) {
        // If there's text response, save it
        if (text) {
          await db.insert(dbMessages).values({
            conversationId: parseInt(conversationId),
            role: "assistant",
            content: text,
          });
        }
        
        // If tools were called and returned results, we can format them or rely on client state
        // For strictness, you can also store tool results in DB if your message schema supports JSON,
        // but here we just store the final text response.
      }
    },
  });

  return result.toUIMessageStreamResponse();
}
