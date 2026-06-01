import "server-only";

import type { User as ClerkUser } from "@clerk/nextjs/server";

import { db, users } from "@/db";

function getDisplayName(user: ClerkUser) {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return fullName || user.username || null;
}

export async function upsertUserFromClerk(user: ClerkUser) {
  const email =
    user.primaryEmailAddress?.emailAddress ||
    user.emailAddresses[0]?.emailAddress;

  if (!email) {
    throw new Error("Cannot save Clerk user without an email address.");
  }

  const updatedAt = new Date();

  await db
    .insert(users)
    .values({
      clerkId: user.id,
      name: getDisplayName(user),
      email,
      imageUrl: user.imageUrl || null,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: users.clerkId,
      set: {
        name: getDisplayName(user),
        email,
        imageUrl: user.imageUrl || null,
        updatedAt,
      },
    });
}
