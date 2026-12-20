"use client";

import { ShieldCheck } from "lucide-react";
import { useClerk, useUser } from "@clerk/nextjs";

export default function ProfileSettings() {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  return <section>
    <h2 className="workspace-heading">Profile and security</h2>
    <div className="my-5 flex items-center gap-4 rounded-[20px] bg-secondary/60 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-semibold text-primary-foreground" aria-hidden="true">
        {(user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || "Z").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 wrap-anywhere">
        <p className="font-medium">{user?.fullName || user?.username}</p>
        <p className="text-sm text-muted-foreground">{user?.primaryEmailAddress?.emailAddress}</p>
      </div>
    </div>
    <button onClick={()=>openUserProfile()} disabled={!user}
      className="account-primary"><ShieldCheck size={17} />Manage account and security</button>
  </section>;
}
