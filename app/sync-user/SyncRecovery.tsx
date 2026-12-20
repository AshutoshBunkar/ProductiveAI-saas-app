"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { syncPath } from "../components/authPaths";
import type { Problem } from "./sync";

const messages = {
  session: process.env.NODE_ENV === "development"
    ? "ZSpace couldn't confirm your session. Sync your computer's clock, check that cookies are allowed, then retry."
    : "ZSpace couldn't confirm your session. Retry or sign in again.",
  provider: "We couldn’t load your account details from Clerk. Please retry in a moment.",
  email: "Your account needs an email address to set up ZSpace. Add an email in Clerk or use another account.",
  conflict: "This profile conflicts with an existing account. Try the original sign-in method. No accounts were merged.",
  database: "We couldn’t load your ZSpace account from the database. Please retry in a moment.",
};

export default function SyncRecovery({ problem, next, refreshed }: {
  problem: Problem; next: string; refreshed: boolean;
}) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const [failed, setFailed] = useState(false);
  const login = "/sign-in" + (next === "/" ? "" : "?redirect_url=" + encodeURIComponent(next));
  const checking = problem === "session" && !refreshed && !failed;

  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(() => setFailed(true), 12000);
    return () => clearTimeout(timer);
  }, [checking]);

  useEffect(() => {
    if (!checking || !isLoaded) return;
    if (!isSignedIn) {
      window.location.replace(login);
      return;
    }
    let active = true;
    // Refresh once only. An unavailable cookie must never bounce between routes forever.
    getToken({ skipCache: true }).then(token => {
      if (!active) return;
      if (token) window.location.replace(syncPath(next, true));
      else setFailed(true);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [checking, getToken, isLoaded, isSignedIn, login, next]);

  return (
    <main className="w-full">
      <section className="account-status">
        <h1 className="text-xl font-medium">{checking ? "Account setup" : "Unable to finish sign-in"}</h1>
        <p className="my-4 text-sm leading-6" role="status">
          {checking ? "Checking your session…" : messages[problem]}
        </p>
        {!checking && <div className="flex flex-wrap justify-center gap-2 text-sm">
          <button className="account-primary"
            onClick={() => window.location.replace(syncPath(next))}>Retry</button>
          <button className="account-secondary" onClick={() => {
            if (isSignedIn) void signOut({ redirectUrl: login });
            else window.location.replace(login);
          }}>{isSignedIn ? "Sign out and switch accounts" : "Sign in"}</button>
        </div>}
      </section>
    </main>
  );
}
