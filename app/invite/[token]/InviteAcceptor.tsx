"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2, Users } from "lucide-react";
import { acceptInvite } from "@/features/collaboration/services/collaborationService";

interface Props {
  token: string;
}

export default function InviteAcceptor({ token }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<"ready" | "loading" | "success" | "error">("ready");
  const [boardId, setBoardId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const pending = useRef<{ token: string; result: ReturnType<typeof acceptInvite> } | null>(null);
  const [workspaceId, setWorkspaceId] = useState<number | null>(null);

  useEffect(() => {
    if (status !== "loading") return;
    let active = true;
    if (pending.current?.token !== token) pending.current = { token, result: acceptInvite(token) };
    pending.current.result.then(data => {
      if (!active) return;
      setBoardId(data.boardId);
      setWorkspaceId(data.workspaceId);
      setStatus("success");
    }).catch(error => {
      if (!active) return;
      setErrorMsg(error.message);
      setStatus("error");
    });
    return () => { active = false; };
  }, [token, status]);

  async function openBoard() {
    const response = await fetch("/api/workspaces/active", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    }).catch(() => null);
    if (!response?.ok) {
      setErrorMsg("Unable to switch workspace. Open the board from Tasks.");
      setStatus("error");
      return;
    }
    window.location.assign(`/tasks?board=${boardId}`);
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl text-center">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10">
        <Users className="h-7 w-7 text-primary" />
      </div>

      {status === "ready" && (
        <>
          <h1 className="font-semibold">Join a shared board?</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use the account with the invited email address. Your name and email will be visible to board members.</p>
          <button type="button" className="mt-5 w-full rounded-xl bg-primary p-3 text-primary-foreground" onClick={() => setStatus("loading")}>Accept invitation</button>
          <button type="button" className="mt-3 text-sm underline" onClick={() => router.push("/tasks")}>Cancel</button>
        </>
      )}
      {status === "loading" && (
        <>
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary mb-3" />
          <h1 className="text-lg font-semibold text-slate-900">Joining board…</h1>
          <p className="mt-1 text-sm text-muted-foreground">Validating your invite token.</p>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500 mb-3" />
          <h1 className="text-lg font-semibold text-slate-900">You&apos;re in!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You now have access to this board.
          </p>
          <button
            type="button"
            onClick={openBoard}
            className="mt-5 h-10 w-full rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            Open Board
          </button>
        </>
      )}

      {status === "error" && (
        <>
          <XCircle className="mx-auto h-8 w-8 text-red-500 mb-3" />
          <h1 className="text-lg font-semibold text-slate-900">Invite failed</h1>
          <p className="mt-1 text-sm text-red-600">{errorMsg}</p>
          <button
            type="button"
            onClick={() => router.push("/tasks")}
            className="mt-5 h-10 w-full rounded-xl border border-border text-sm font-medium text-slate-700 transition hover:bg-secondary"
          >
            Go to Boards
          </button>
        </>
      )}
    </div>
  );
}
