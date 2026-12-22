import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { actorFor } from "@/db/access";
import WhiteboardClient from "./WhiteboardClient";

export default async function WhiteboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const actor = await actorFor(userId);
  if (!actor) redirect("/sync-user");
  return <WhiteboardClient key={userId + ":" + actor.workspaceId} userId={userId} workspaceId={actor.workspaceId} />;
}
