import { actorFor, inWorkspace } from "@/db/access";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await actorFor(clerkId);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { id } = await params;
    const conversationId = Number(id);
    if (!/^[1-9]\d{0,9}$/.test(id) || conversationId > 2147483647) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const convResult = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), and(eq(conversations.userId, dbUser.id), inWorkspace(conversations.workspaceId, dbUser))))
      .limit(1);

    if (convResult.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt), asc(messages.id));

    return NextResponse.json({ conversation: convResult[0], messages: msgs });
  } catch (error) {
    console.error("[GET /api/ai-assistant/conversations/[id]]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await actorFor(clerkId);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { id } = await params;
    const conversationId = Number(id);
    if (!/^[1-9]\d{0,9}$/.test(id) || conversationId > 2147483647) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const deleted = await db
      .delete(conversations)
      .where(and(eq(conversations.id, conversationId), and(eq(conversations.userId, dbUser.id), inWorkspace(conversations.workspaceId, dbUser))))
      .returning({ id: conversations.id });
    if (!deleted.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/ai-assistant/conversations/[id]]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
