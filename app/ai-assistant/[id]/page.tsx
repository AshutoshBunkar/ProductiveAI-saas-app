import { ChatInterface } from "@/features/ai-assistant/components/ChatInterface";
import { db, conversations, messages } from "@/db";
import { currentActor, inWorkspace } from "@/db/access";
import { and, eq, asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { UIMessage } from "ai";

export default async function AIAssistantChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await currentActor();
  if (!actor || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) notFound();

  // A left join keeps empty chats distinguishable from inaccessible chats.
  const rows = await db.select({ message: messages }).from(conversations)
    .leftJoin(messages, eq(messages.conversationId, conversations.id))
    .where(and(eq(conversations.id, Number(id)), eq(conversations.userId, actor.id),
      inWorkspace(conversations.workspaceId, actor)))
    .orderBy(asc(messages.createdAt), asc(messages.id));
  if (!rows.length) notFound();

  const initialMessages: UIMessage[] = [];
  for (const { message } of rows) {
    if (message && (message.role === "user" || message.role === "assistant")) {
      initialMessages.push({ id: String(message.id), role: message.role,
        parts: [{ type: "text", text: message.content }] });
    }
  }
  return <ChatInterface key={id} id={id} initialMessages={initialMessages} />;
}
