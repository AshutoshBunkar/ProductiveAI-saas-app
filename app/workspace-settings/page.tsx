"use client";

import { useEffect, useState } from "react";
import { Users, Trash2, ShieldAlert, X } from "lucide-react";

import Image from "next/image";
import AppShell from "@/app/components/AppShell";

type Workspace = { id: number; name: string; role: string };
type Member = {
  id: number; userId: number; name: string | null; email: string;
  imageUrl: string | null; role: string; isSelf: boolean;
};
type Invite = { id: number; email: string; status: string; expiresAt: string };

export default function WorkspaceSettingsPage() {

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [message, setMessage] = useState("");

  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/workspaces");
        if (!res.ok) throw new Error("Workspace unavailable");
        const data = await res.json();

        if (data.activeWorkspaceId && data.workspaces) {
          const active = data.workspaces.find((w: Workspace) => w.id === data.activeWorkspaceId);
          if (!active) throw new Error("Workspace unavailable");
          setWorkspace(active);
          const [membersRes, invitesRes] = await Promise.all([
            fetch(`/api/workspaces/${active.id}/members`),
            fetch(`/api/workspaces/${active.id}/invites`)
          ]);

          if (membersRes.ok) setMembers(await membersRes.json());
          if (invitesRes.ok) setInvites(await invitesRes.json());
          if (!membersRes.ok || (!invitesRes.ok && ["owner", "admin"].includes(active.role))) {
            setLoadError("Some workspace details could not be loaded. Refresh to try again.");
          }
        }
      } catch (err) {
        console.error(err);
        setLoadError("Unable to load workspace settings. Refresh to try again.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !workspace) return;

    setIsInviting(true);
    setMessage("");

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });

      if (!res.ok) throw new Error(await res.text());
      const invite = await res.json();

      setInvites([...invites, invite]);
      setInviteEmail("");
      setMessage(`Share this link with ${inviteEmail} — ${invite.inviteUrl}`);
    } catch (err) {
      setMessage(`Error: ${err instanceof Error ? err.message : "Could not create an invitation."}`);
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    if (!workspace) return;
    if (!confirm("Are you sure you want to remove this member?")) return;

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/members/${memberId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setMembers(members.filter(m => m.userId !== memberId));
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

  if (isLoading || !workspace) {
    return (
      <AppShell>
        <main className="account-view grid place-items-center">
          <section className="account-status max-w-md">
            <h1 className="workspace-heading">Workspace settings</h1>
            <p className="mt-3 text-sm text-muted-foreground" role={loadError ? "alert" : "status"}>
              {isLoading ? "Loading workspace settings..." : loadError ||
                "You’re in Personal. Choose or create a workspace in the sidebar to manage its members."}
            </p>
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
          <header className="editor-banner rounded-[28px] p-5 sm:p-6">
            <h1 className="workspace-title sr-only md:not-sr-only">Workspace settings</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm md:mt-3">
              <strong className="[overflow-wrap:anywhere]">{workspace.name}</strong>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs capitalize text-foreground">{workspace.role}</span>
            </div>
          </header>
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
                        {isAdmin && !member.isSelf && member.role !== "owner" && (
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
                    {invites.map(invite => (
                      <div key={invite.id} className="flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0">
                        <div>
                          <p className="font-medium">{invite.email}</p>
                          <p className="text-xs text-muted-foreground">Expiry date {new Date(invite.expiresAt).toLocaleDateString()}</p>
                        </div>
                        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium capitalize">{invite.status}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
            <div className="grid min-w-0 gap-5">
              {isAdmin && (
                <section className="account-card min-w-0">
                  <h2 className="workspace-heading">Invite a member</h2>
                  <p className="my-3 text-sm text-muted-foreground">Share the link yourself. No email will be sent.</p>
                  <form onSubmit={handleInvite} className="flex flex-col gap-3">
                    <input type="email" aria-label="Email address" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                      placeholder="Email address" className="account-field w-full" required />
                    <select aria-label="Invitation role" value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="account-field w-full">
                      <option value="member">Member</option>
                      {isOwner && <option value="admin">Admin</option>}
                    </select>
                    <button type="submit" disabled={isInviting || !inviteEmail} className="account-primary">
                      {isInviting ? "Creating..." : "Create invite link"}
                    </button>
                    {message && <p role="status" className="text-sm">{message}</p>}
                  </form>
                </section>
              )}
              <section className="account-card flex flex-col gap-4">
                <h2 className="account-error flex items-center gap-2 font-medium"><ShieldAlert size={18} />Danger zone</h2>
                {isOwner ? (
                  <button onClick={handleDeleteWorkspace} className="account-danger"><Trash2 size={16} />Delete Workspace</button>
                ) : (
                  <button onClick={handleLeaveWorkspace} className="account-danger">Leave Workspace</button>
                )}
              </section>
            </div>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
