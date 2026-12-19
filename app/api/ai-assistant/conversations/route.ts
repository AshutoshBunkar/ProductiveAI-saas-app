import { currentActor, inWorkspace } from "@/db/access";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { conversations } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const dbUser = await currentActor();
    if (!dbUser) return new Response("Unauthorized", { status: 401 });

    const userConversations = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.userId, dbUser.id), inWorkspace(conversations.workspaceId, dbUser)))
      .orderBy(desc(conversations.updatedAt));

    return NextResponse.json(userConversations);
  } catch (error) {
    console.error("[GET /api/ai-assistant/conversations]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const dbUser = await currentActor();
    if (!dbUser) return new Response("Unauthorized", { status: 401 });

    const [created] = await db
      .insert(conversations)
      .values({
        userId: dbUser.id,
        workspaceId: dbUser.workspaceId,
        title: "New Chat",
      })
      .returning();

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("[POST /api/ai-assistant/conversations]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
