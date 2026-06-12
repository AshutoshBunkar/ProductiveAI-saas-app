"use client";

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
      } catch (err: any) {
        setStatus("error");
        setErrorMsg(err.message || "Failed to accept invite.");
      }
    }
    
    accept();
  }, [token, isLoaded, isSignedIn, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-slate-200 text-center flex flex-col items-center gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Workspace Invitation</h1>
        
        {!isLoaded ? (
          <p className="text-slate-500">Loading...</p>
        ) : !isSignedIn ? (
          <div className="flex flex-col items-center gap-4">
            <p className="text-slate-500">Please sign in to accept this invitation.</p>
            <SignInButton mode="modal">
              <button className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition">
                Sign In
              </button>
            </SignInButton>
          </div>
        ) : status === "loading" ? (
          <p className="text-slate-500">Accepting invitation...</p>
        ) : status === "error" ? (
          <div className="flex flex-col gap-2 w-full">
            <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100">
              {errorMsg}
            </div>
            <button 
              onClick={() => router.push("/")}
              className="text-slate-500 hover:text-slate-900 text-sm mt-2"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 w-full">
            <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg text-sm border border-emerald-100 font-medium">
              Invitation accepted! Redirecting...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
