"use client";

// ─── InviteUserForm ───────────────────────────────────────────────────────────
// Email invite input with role selector. Shows a copyable invite link on success.

import { ActivityDots } from "@/app/components/Loading";
import { useState } from "react";
import { UserPlus, Send, Copy, CheckCircle2 } from "lucide-react";
import { inviteUserToBoard } from "../services/collaborationService";

interface InviteUserFormProps {
  boardId: number;
  onInvited?: () => void;
}

export default function InviteUserForm({ boardId, onInvited }: InviteUserFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "loading" || !email.trim()) return;
    setCopied(false);
    setStatus("loading");
    setErrorMsg("");
    try {
      const { inviteLink: link } = await inviteUserToBoard(boardId, { email: email.trim(), role });
      setInviteLink(link);
      setStatus("success");
      setEmail("");
      onInvited?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create invitation");
      setStatus("error");
    }
  };

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(inviteLink); }
    catch { window.prompt("Copy this invitation link", inviteLink); return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-border bg-secondary/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10">
          <UserPlus className="h-4 w-4 text-primary" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">Invite Collaborator</h3>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">Share the link yourself. It lasts seven days and replaces any previous link for this email. Workspace boards require workspace membership first.</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Email input */}
        <div>
          <label htmlFor="invite-email" className="block text-xs font-medium text-muted-foreground mb-1">
            Email Address
          </label>
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@company.com"
            required
            className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground"
          />
        </div>

        {/* Role selector */}
        <div>
          <label htmlFor="invite-role" className="block text-xs font-medium text-muted-foreground mb-1">
            Role
          </label>
          <select
            id="invite-role"
            value={role}
            onChange={(e) => setRole(e.target.value as "editor" | "viewer")}
            className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="editor">Editor — can create & edit tasks</option>
            <option value="viewer">Viewer — read-only access</option>
          </select>
        </div>

        {/* Error */}
        {status === "error" && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={status === "loading" || !email.trim()}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
        >
          {status === "loading" ? (
            <ActivityDots />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          {status === "loading" ? "Creating link" : "Create invite link"}
        </button>
      </form>

      {/* Success: copyable invite link */}
      {status === "success" && inviteLink && (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-semibold text-emerald-700">Invite created!</span>
          </div>
          <p className="text-xs text-emerald-800 mb-2">
            Send this link to the invited account. No email was sent.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-md bg-white px-2 py-1 text-xs font-mono text-emerald-950 border border-emerald-200 truncate">
              {inviteLink}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-emerald-200 bg-white text-emerald-700 transition hover:bg-emerald-100"
              aria-label="Copy invite link"
            >
              {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
