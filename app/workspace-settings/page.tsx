"use client";

import { LoadingSkeleton, InlineActivity } from "@/app/components/Loading";
import { useEffect, useState } from "react";
import { Users, Trash2, ShieldAlert, Copy, X } from "lucide-react";

import Link from "next/link";
import Image from "next/image";
import AppShell from "@/app/components/AppShell";

type Workspace = { id: number; name: string; description?: string | null; role: string };
type Member = {
  id: number; userId: number; name: string | null; email: string;
  imageUrl: string | null; role: string; isSelf: boolean;
};
type Invite = { token: string; role: string; id: number; email: string; status: string; expiresAt: string };

function InviteLink({ invite, expanded = false }: { invite: Invite; expanded?: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = new URL("/workspaces/invite/" + invite.token, window.location.origin);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this invitation link", url.href);
    }
  }
  return <div className="grid min-w-0 gap-2">
    {expanded && <>
      <p role="status" className="text-sm wrap-anywhere">Link ready for <strong>{invite.email}</strong></p>
      <input readOnly aria-label="Invitation link" className="account-field w-full text-sm" value={url.href} onFocus={e => e.target.select()} />
      {["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        <p className="text-xs text-muted-foreground">This link only works on this computer. Open ZSpace at a shared address to copy a link for another device.</p>}
    </>}
    <button type="button" className="account-secondary" onClick={copy} aria-live="polite">
      <Copy size={15} />{copied ? "Copied" : "Copy link"}
    </button>
  </div>;
}

export default function WorkspaceSettingsPage() {

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [created, setCreated] = useState<Invite | null>(null);
  const [message, setMessage] = useState("");

  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let stopped = false;
    let loading = false;
    let selected: number | null | undefined;
    async function fetchData() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const res = await fetch("/api/workspaces");
        if (!res.ok) throw new Error("Workspace unavailable");
        const data = await res.json();

        if (stopped) return;
        if (selected !== undefined && selected !== data.activeWorkspaceId) {
          window.location.reload();
          return;
        }
        selected = data.activeWorkspaceId;
        if (data.activeWorkspaceId && data.workspaces) {
          const active = data.workspaces.find((w: Workspace) => w.id === data.activeWorkspaceId);
          if (!active) throw new Error("Workspace unavailable");
          setWorkspace(active);
          const manage = ["owner","admin"].includes(active.role);
          const [membersRes, invitesRes] = await Promise.all([
            fetch(`/api/workspaces/${active.id}/members`),
            manage ? fetch(`/api/workspaces/${active.id}/invites`) : null
          ]);

          const people: Member[] = membersRes.ok ? await membersRes.json() : [];
          const invitations: Invite[] = invitesRes?.ok ? await invitesRes.json() : [];
          if (stopped) return;
          setMembers(people);
          setInvites(invitations);
          setCreated(row => invitations.some(i => i.id === row?.id && i.status === "pending") ? row : null);
          if (!membersRes.ok || (manage && !invitesRes?.ok)) {
            setLoadError("Some workspace details could not be loaded. Refresh to try again.");
          } else setLoadError("");
        }
      } catch (err) {
        console.error(err);
        setLoadError("Unable to load workspace settings. Refresh to try again.");
      } finally {
        loading = false;
        if (!stopped) setIsLoading(false);
      }
    }
    void fetchData();
    const timer = window.setInterval(fetchData, 30000);
    window.addEventListener("focus", fetchData);
    document.addEventListener("visibilitychange", fetchData);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("focus", fetchData);
      document.removeEventListener("visibilitychange", fetchData);
    };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !workspace) return;

    setIsInviting(true);
    setCreated(null);
    setMessage("");

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });

      if (!res.ok) {
        if (res.status === 409) {
          const data = await res.json();
          setMessage(data.code === "member" ? "This person is already a member." :
            "An invitation is already pending. Copy or cancel it in Invitations.");
          return;
        }
        setMessage(res.status === 400 ? "Enter a valid email address." :
          res.status === 403 ? "You don’t have permission to invite this role." :
          "Couldn’t create a link. Check your session and try again.");
        return;
      }
      const invite = await res.json();
      if (!invite?.token) throw new Error();
      setInvites(previous => [invite, ...previous]);
      setInviteEmail("");
      setCreated(invite);
    } catch {
      setMessage("Couldn’t confirm link creation. Refresh the invitation list before retrying.");
    } finally {
      setIsInviting(false);
    }
  };

  async function cancelInvite(invite: Invite) {
    if (!workspace || !confirm("Cancel the invitation for " + invite.email + "? The link will stop working.")) return;
    const res = await fetch(`/api/workspaces/${workspace.id}/invites?inviteId=${invite.id}`, {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok) {
      setLoadError("Could not cancel the invitation. Refresh to check its current status.");
      return;
    }
    setInvites(rows => rows.filter(row => row.id !== invite.id));
    setCreated(row => row?.id === invite.id ? null : row);
    window.dispatchEvent(new Event("preferences-changed"));
  }

  const handleRemoveMember = async (memberId: number) => {
    if (!workspace) return;
    if (!confirm("Are you sure you want to remove this member?")) return;

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/members/${memberId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        const email = members.find(m => m.userId === memberId)?.email.toLowerCase();
        setMembers(members.filter(m => m.userId !== memberId));
        setInvites(rows => rows.filter(i => i.status !== "pending" || i.email.toLowerCase() !== email));
        setCreated(row => row?.email.toLowerCase() === email ? null : row);
      } else {
        alert(await res.text());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateRole = async (memberId: number, role: string) => {
    if (!workspace) return;
    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/members/${memberId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        setMembers(members.map(m => m.userId === memberId ? { ...m, role } : m));
      } else {
        alert(await res.text());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!workspace) return;
    if (workspace.name !== prompt(`To delete this workspace, type its name: ${workspace.name}`)) {
      alert("Workspace name didn't match.");
      return;
    }

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}`, { method: "DELETE" });
      if (res.ok) {
        window.location.href = "/";
      } else {
        alert(await res.text());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLeaveWorkspace = async () => {
    if (!workspace) return;
    if (!confirm("Are you sure you want to leave this workspace?")) return;

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/leave`, { method: "POST" });
      if (res.ok) {
        window.location.href = "/";
      } else {
        alert(await res.text());
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) return (
    <AppShell><main className="account-view"><LoadingSkeleton kind="settings" /></main></AppShell>
  );

  if (!workspace) {
    return (
      <AppShell>
        <main className="account-view grid place-items-center">
          <section className="account-status max-w-md">
            <h1 className="workspace-heading">Workspace settings</h1>
            <p className="mt-3 text-sm text-muted-foreground" role={loadError ? "alert" : "status"}>
              {loadError ||
                "You’re in Personal. Choose or create a workspace in the sidebar to manage its members."}
            </p>
            {!loadError && (
              <Link href="/workspaces/create" className="account-primary mt-4">Create workspace</Link>
            )}
          </section>
        </main>
      </AppShell>
    );
  }

  const isOwner = workspace.role === "owner";
  const isAdmin = workspace.role === "admin" || isOwner;

  return (
    <AppShell>
      <main className="account-view">
        <div className="account-container">
          <header className="editor-banner workspace-banner">
            <h1 className="workspace-title sr-only md:not-sr-only">Workspace settings</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm md:mt-3">
              <strong className="[overflow-wrap:anywhere]">{workspace.name}</strong>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs capitalize text-foreground">{workspace.role}</span>
            </div>
            {workspace.description?.trim() && (
              <p className="workspace-caption whitespace-pre-line wrap-anywhere">{workspace.description.trim()}</p>
            )}
            <p className="workspace-caption">
              {isOwner ? "Invite teammates, change member roles and manage who has access to this workspace."
                : isAdmin ? "Invite members, review invitations and remove members from this workspace."
                : "See who belongs to this workspace and check their roles. Ask an owner or admin to invite someone."}
            </p>
          </header>
          <p className="text-sm text-muted-foreground">Members share boards, calendar tasks, notes, whiteboards, spaces and apps. Personal items and AI chats stay private.</p>
          {loadError && <p role="alert" className="account-error">{loadError}</p>}
          <div className="workspace-layout">
            <div className="grid min-w-0 gap-5">
              <section className="account-card">
                <h2 className="workspace-heading mb-2 flex items-center gap-2"><Users size={19} />Members</h2>
                <div className="divide-y divide-border">
                  {members.map(member => (
                    <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        {member.imageUrl ? (
                          <Image unoptimized src={member.imageUrl} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full" />
                        ) : (
                          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary uppercase">
                            {(member.name || member.email).charAt(0)}
                          </span>
                        )}
                        <div>
                          <p className="text-sm font-medium">{member.name}{member.isSelf && " (you)"}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isOwner && !member.isSelf && member.role !== "owner" ? (
                          <select className="account-field" aria-label={"Role for " + member.email}
                            value={member.role} onChange={e => handleUpdateRole(member.userId, e.target.value)}>
                            <option value="member">Member</option>
                            <option value="admin">Admin</option>
                          </select>
                        ) : (
                          <span className="text-sm capitalize text-muted-foreground">{member.role}</span>
                        )}
                        {isAdmin && !member.isSelf && (isOwner || member.role === "member") && member.role !== "owner" && (
                          <button aria-label={"Remove " + member.email} className="account-danger w-11"
                            onClick={() => handleRemoveMember(member.userId)}>
                            <X size={16} className="shrink-0" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              {invites.length > 0 && (
                <section className="account-card">
                  <h2 className="workspace-heading mb-2">Invitations</h2>
                  <div className="divide-y divide-border text-sm">
                    {invites.map(invite => {
                      const redundant = invite.status === "pending" && members.some(m => m.email.toLowerCase() === invite.email.toLowerCase());
                      return (
                        <div key={invite.id} className="flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0">
                          <div>
                            <p className="font-medium wrap-anywhere">{invite.email}</p>
                            <p className="text-xs text-muted-foreground"><span className="capitalize">{invite.role}</span> &middot; Expiry date {new Date(invite.expiresAt).toLocaleDateString()}</p>
                          </div>
                          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium capitalize">{redundant ? "Already joined" : invite.status}</span>
                          {!redundant && invite.status === "pending" && <InviteLink invite={invite} />}
                          {invite.status === "pending" && (isOwner || invite.role === "member") && (
                            <button className="account-danger" onClick={() => cancelInvite(invite)}>
                              <Trash2 size={15} /> Cancel invite
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
            <div className="grid min-w-0 gap-5">
              {isAdmin && (
                <section className="account-card min-w-0">
                  <h2 className="workspace-heading">Invite a member</h2>
                  <p className="my-3 text-sm text-muted-foreground">Share the link yourself. It lasts 7 days and only works with the verified email below.</p>
                  <form onSubmit={handleInvite} className="flex flex-col gap-3">
                    <input type="email" aria-label="Email address" value={inviteEmail} onChange={e => { setCreated(null); setInviteEmail(e.target.value); }} disabled={isInviting}
                      placeholder="Email address" className="account-field w-full" required />
                    <select aria-label="Invitation role" value={inviteRole} disabled={isInviting} onChange={e => { setCreated(null); setInviteRole(e.target.value); }} className="account-field w-full">
                      <option value="member">Member</option>
                      {isOwner && <option value="admin">Admin</option>}
                    </select>
                    <button type="submit" disabled={isInviting || !inviteEmail} className="account-primary">
                      {isInviting ? <InlineActivity label="Creating link" /> : "Create invite link"}
                    </button>
                    {message && <p role="alert" className="account-error text-sm">{message}</p>}
                    {created && <InviteLink key={created.id} invite={created} expanded />}
                  </form>
                </section>
              )}
              <section className="account-card flex flex-col gap-4">
                <h2 className="account-error flex items-center gap-2 font-medium"><ShieldAlert size={18} />Danger zone</h2>
                <p className="text-sm text-muted-foreground">
                  {isOwner ? "Deleting this workspace removes access for everyone in it."
                    : "Leaving removes your access. You’ll need a new invitation to rejoin."}
                </p>
                {isOwner ? (
                  <button onClick={handleDeleteWorkspace} className="account-danger"><Trash2 size={16} />Delete workspace</button>
                ) : (
                  <button onClick={handleLeaveWorkspace} className="account-danger">Leave workspace</button>
                )}
              </section>
            </div>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
