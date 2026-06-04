"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2, Users } from "lucide-react";
import { acceptInvite } from "@/features/collaboration/services/collaborationService";

interface Props {
  token: string;
}

export default function InviteAcceptor({ token }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [boardId, setBoardId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    acceptInvite(token)
      .then(async () => {
        // The API returns { success, boardId }
        const res = await fetch(`/api/collaboration/invites/${token}`, { method: "POST" });
        const data = await res.json();
        if (data.boardId) setBoardId(data.boardId);
        setStatus("success");
      })
      .catch((e) => {
        setErrorMsg(e.message);
        setStatus("error");
      });
  }, [token]);

  // Re-invoke acceptInvite properly:
  useEffect(() => {
    fetch(`/api/collaboration/invites/${token}`, { method: "POST" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to accept invite");
        setBoardId(data.boardId ?? null);
        setStatus("success");
      })
      .catch((e: Error) => {
        setErrorMsg(e.message);
        setStatus("error");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl text-center">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10">
        <Users className="h-7 w-7 text-primary" />
      </div>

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
            onClick={() => router.push(boardId ? `/tasks?board=${boardId}` : "/tasks")}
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
