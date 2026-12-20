"use client";

import { useClerk, useUser } from "@clerk/nextjs";

export default function ProfileSettings() {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  return <section>
    <h2 className="text-xl font-semibold">Profile and security</h2>
    <p className="mt-5 font-medium">{user?.fullName || user?.username}</p>
    <p className="mb-5 break-all text-sm text-muted-foreground">{user?.primaryEmailAddress?.emailAddress}</p>
    <button onClick={()=>openUserProfile()} disabled={!user}
      className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">Manage account and security</button>
  </section>;
}
