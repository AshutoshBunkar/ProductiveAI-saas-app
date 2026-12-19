import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { actorFor } from "@/db/access";
import { upsertUserFromClerk } from "@/db/users";

export type Problem = "session" | "provider" | "email" | "conflict" | "database";

function databaseFailure(error: unknown): Problem {
  // Drizzle can wrap the database error. Never log full queries or user details.
  const cause = error instanceof Error && error.cause ? error.cause : error;
  const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
  const constraint = cause && typeof cause === "object" && "constraint" in cause ? String(cause.constraint) : "";
  console.error("Account sync failed", /^[A-Z0-9_]{3,24}$/.test(code) ? code : "database",
    /^users_[a-z_]+$/.test(constraint) ? constraint : "");
  return code === "23505" ? "conflict" : "database";
}

export async function syncAccount(): Promise<Problem | null> {
  const { userId } = await auth();
  if (!userId) return "session";

  let user;
  try {
    user = await currentUser();
  } catch {
    // A verified returning session can use its existing account during a profile API outage.
    try {
      return await actorFor(userId) ? null : "provider";
    } catch (error) {
      return databaseFailure(error);
    }
  }
  if (!user || user.id !== userId) return "session";
  if (!user.primaryEmailAddress?.emailAddress && !user.emailAddresses[0]?.emailAddress) return "email";

  try {
    await upsertUserFromClerk(user);
    // Check the same lookup the dashboard uses before redirecting back there.
    return await actorFor(userId) ? null : "database";
  } catch (error) {
    return databaseFailure(error);
  }
}
