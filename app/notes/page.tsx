import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { actorFor } from "@/db/access";
import NotesClient from "./NotesClient";

export default async function NotesPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const actor = await actorFor(userId);
  if (!actor) redirect("/sync-user");
  return <NotesClient key={userId + ":" + actor.workspaceId} userId={userId} workspaceId={actor.workspaceId} />;
}
