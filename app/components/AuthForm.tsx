"use client";

import { SignIn, SignUp, useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { destination, syncPath } from "./authPaths";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, [isLoaded]);
  const params = useSearchParams();
  const next = destination(params.get("redirect_url"), typeof window === "undefined" ? undefined : window.location.origin);
  const sync = syncPath(next);
  const suffix = next === "/" ? "" : "?redirect_url=" + encodeURIComponent(next);

  useEffect(() => {
    // Use a new request so the server sees the latest session cookie.
    if (isLoaded && isSignedIn) window.location.replace(sync);
  }, [isLoaded, isSignedIn, sync]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 p-4">
      {!isLoaded && timedOut ? (
        <div role="alert" className="max-w-sm text-center text-white">
          <p>Sign-in is taking too long. Check your connection and allow Clerk to load.</p>
          <button className="mt-4 underline" onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : !isLoaded || isSignedIn ? (
        <p role="status" className="text-white">Checking your session…</p>
      ) : mode === "sign-in" ? (
        <SignIn path="/sign-in" routing="path" forceRedirectUrl={sync} signUpUrl={"/sign-up" + suffix} />
      ) : (
        <SignUp path="/sign-up" routing="path" forceRedirectUrl={sync} signInUrl={"/sign-in" + suffix} />
      )}
    </main>
  );
}
