import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { upsertUserFromClerk } from "@/db/users";

export default async function SyncUserPage() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  await upsertUserFromClerk(user);

  redirect("/");
}
