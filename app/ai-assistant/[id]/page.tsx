import { ChatInterface } from "@/features/ai-assistant/components/ChatInterface";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function AIAssistantChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const conversationId = parseInt(id, 10);
  
  if (isNaN(conversationId)) {
    notFound();
  }

  // Fetch initial messages for server-side rendering / initial state
  const dbMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));

  // Map to Vercel AI SDK format
  const initialMessages = dbMessages.map((m) => ({
    id: String(m.id),
    role: m.role as "user" | "assistant" | "system" | "data",
    content: m.content,
  }));

  return <ChatInterface id={id} initialMessages={initialMessages} />;
}
