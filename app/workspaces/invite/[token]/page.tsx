"use client";

import { InlineActivity } from "@/app/components/Loading";
import AccountScene from "@/app/components/AccountScene";
import { syncPath } from "@/app/components/authPaths";
import { useState } from "react";
import { useParams } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { UsersRound } from "lucide-react";

const problems = {
  invalid: "This link is invalid or no longer available. Ask for a new invitation.",
  expired: "This invitation has expired. Ask a workspace admin for a new link.",
  recipient: "This invitation requires the verified email address it was created for. Check your account or switch accounts.",
  retry: "We couldn’t accept the invitation. Check your connection and try again.",
  switch: "You joined the workspace, but we couldn’t open it. Retry or select it from the dashboard.",
};

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const path = "/workspaces/invite/" + encodeURIComponent(token);
  const suffix = "?redirect_url=" + encodeURIComponent(path);

  async function accept() {
    setBusy(true);
    setProblem(null);
    const request = (method: string, body: object) => ({
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    let joined = false;
    try {
      const response = await fetch("/api/workspaces/accept", request("POST", { token }));
      const data = await response.json().catch(() => null);
      if (response.status === 401 || data?.code === "sync") {
        window.location.replace(syncPath(path));
        return;
      }
      if (!response.ok || !data?.success || !Number.isSafeInteger(data.workspaceId)) {
        const code = data?.code;
        setProblem(code === "recipient" || code === "expired" || code === "invalid" ? code : "retry");
        return;
      }
      joined = true;
      const active = await fetch("/api/workspaces/active", request("PUT", { workspaceId: data.workspaceId }));
      if (!active.ok || (await active.json()).activeWorkspaceId !== data.workspaceId) {
        setProblem("switch");
        return;
      }
      window.location.replace("/");
    } catch {
      setProblem(joined ? "switch" : "retry");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountScene>
      <main className="account-status flex flex-col items-center gap-4">
        <UsersRound size={32} className="text-primary" aria-hidden />
        <h1 className="text-2xl font-semibold tracking-tight">Workspace invitation</h1>
        {!isLoaded ? <p role="status"><InlineActivity label="Checking your account" /></p>
          : !isSignedIn ? <>
            <p className="text-muted-foreground">Use the email address that received this invitation.</p>
            <a className="account-primary w-full" href={"/sign-in" + suffix}>Sign in to continue</a>
            <a className="account-secondary w-full" href={"/sign-up" + suffix}>Create an account</a>
          </> : <>
            <p className="text-sm text-muted-foreground">Signed in as <strong className="text-foreground">{user.primaryEmailAddress?.emailAddress}</strong></p>
            {problem ? <p role="alert" className="account-error">{problems[problem]}</p>
              : <p className="text-sm text-muted-foreground">Joining will switch your active workspace. Members can see your name and email.</p>}
            {problem !== "invalid" && problem !== "expired" && (
              <button className="account-primary w-full" disabled={busy} onClick={accept}>
                {busy ? <InlineActivity label="Joining workspace" /> : problem ? "Try again" : "Accept invitation"}
              </button>
            )}
            <button className="account-secondary w-full" disabled={busy}
              onClick={() => void signOut({ redirectUrl: "/sign-in" + suffix })}>Sign out and switch accounts</button>
            <Link href="/" className="text-sm font-medium text-primary">Go to dashboard</Link>
          </>}
      </main>
    </AccountScene>
  );
}
