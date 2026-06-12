import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { users, workspaces, workspaceMembers } from "@/db/schema";

export async function GET(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found in DB", { status: 404 });

    // Fetch workspaces the user is a member of
    const userWorkspaces = await db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        logoUrl: workspaces.logoUrl,
        role: workspaceMembers.role,
      })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, dbUser.id));

    return NextResponse.json(userWorkspaces);
  } catch (error) {
    console.error("[WORKSPACES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { name, slug, logoUrl } = body;

    if (!name || !slug) return new NextResponse("Name and slug are required", { status: 400 });

    const [dbUser] = await db.select({ id: users.id }).from(users).where(eq(users.clerkId, clerkUser.id)).limit(1);
    if (!dbUser) return new NextResponse("User not found in DB", { status: 404 });

    // Insert workspace
    const [newWorkspace] = await db.insert(workspaces).values({
      name,
      slug,
      logoUrl: logoUrl || null,
    }).returning();

    // Add user as owner
    await db.insert(workspaceMembers).values({
      workspaceId: newWorkspace.id,
      userId: dbUser.id,
      role: "owner",
    });

    return NextResponse.json(newWorkspace);
  } catch (error) {
    console.error("[WORKSPACES_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
