"use client";

import { InlineActivity } from "@/app/components/Loading";
import AccountScene from "@/app/components/AccountScene";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser, SignInButton } from "@clerk/nextjs";

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const [status, setStatus] = useState<"loading" | "error" | "success">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      // Keep loading state but prompt for login
      return;
    }

    async function accept() {
      try {
        const res = await fetch(`/api/workspaces/invites/${token}/accept`, {
          method: "POST"
        });
        
        if (!res.ok) {
          throw new Error(await res.text());
        }
        
        const data = await res.json();
        
        // Optionally switch to this workspace automatically
        if (data.workspaceId) {
          await fetch("/api/workspaces/active", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ workspaceId: data.workspaceId })
          });
        }
        
        setStatus("success");
        setTimeout(() => {
          router.push("/");
        }, 2000);
      } catch (err) {
        setStatus("error");
        setErrorMsg((err instanceof Error && err.message) || "Failed to accept invite.");
      }
    }
    
    accept();
  }, [token, isLoaded, isSignedIn, router]);

  return (
    <AccountScene>
      <main className="account-status flex flex-col items-center gap-4">
        <h1 className="text-xl font-medium tracking-tight">Workspace Invitation</h1>
        
        {!isLoaded ? (
          <p className="text-muted-foreground" role="status"><InlineActivity label="Checking your account" /></p>
        ) : !isSignedIn ? (
          <div className="flex flex-col items-center gap-4">
            <p className="text-muted-foreground">Please sign in to accept this invitation.</p>
            <SignInButton mode="modal">
              <button className="account-primary">
                Sign In
              </button>
            </SignInButton>
          </div>
        ) : status === "loading" ? (
          <p className="text-muted-foreground" role="status"><InlineActivity label="Accepting invitation" /></p>
        ) : status === "error" ? (
          <div className="flex flex-col gap-2 w-full">
            <div role="alert" className="account-error">
              {errorMsg}
            </div>
            <button 
              onClick={() => router.push("/")}
              className="account-secondary mt-2"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 w-full">
            <div role="status" className="rounded-2xl bg-secondary p-4 text-sm font-medium text-primary">
              Invitation accepted! Redirecting...
            </div>
          </div>
        )}
      </main>
    </AccountScene>
  );
}
