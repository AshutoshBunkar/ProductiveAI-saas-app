"use client";

import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { UserPlus, Settings2, Trash2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import AppShell from "@/app/components/AppShell";

export default function WorkspaceSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [workspace, setWorkspace] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [message, setMessage] = useState("");
  
  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/workspaces");
        const data = await res.json();
        
        if (data.activeWorkspaceId && data.workspaces) {
          const active = data.workspaces.find((w: any) => w.id === data.activeWorkspaceId);
          if (active) {
            setWorkspace(active);
            const [membersRes, invitesRes] = await Promise.all([
              fetch(`/api/workspaces/${active.id}/members`),
              fetch(`/api/workspaces/${active.id}/invites`)
            ]);
            
            if (membersRes.ok) setMembers(await membersRes.json());
            if (invitesRes.ok) setInvites(await invitesRes.json());
          }
        }
      } catch (err) {
        console.error(err);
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
      setMessage(`Invited ${inviteEmail}. Invite URL: ${invite.inviteUrl}`);
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: number) => {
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

  if (isLoading) {
    return <AppShell><div className="p-8 max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">Loading workspace settings...</div></AppShell>;
  }

  if (!workspace) {
    return <AppShell><div className="p-8 max-w-4xl mx-auto text-center text-slate-500 min-h-[400px] flex items-center justify-center">No active workspace found.</div></AppShell>;
  }

  const isOwner = workspace.role === "owner";
  const isAdmin = workspace.role === "admin" || isOwner;

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl p-6 md:p-8 flex flex-col gap-8 w-full">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Workspace Settings</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your team and workspace preferences.</p>
        </div>
      
      <div className="flex items-center gap-4 p-4 border border-border rounded-xl bg-card">
        <div className="grid h-12 w-12 place-items-center rounded-lg bg-slate-900 text-xl text-white font-bold">
          {workspace.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{workspace.name}</h2>
          <p className="text-sm text-slate-500 capitalize">{workspace.role}</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-6">
          
          {/* Members List */}
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-slate-500" />
              Members
            </h3>
            
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="divide-y divide-border">
                {members.map(member => (
                  <div key={member.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <img src={member.imageUrl || "/avatar-placeholder.png"} alt={member.name} className="h-8 w-8 rounded-full" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {isAdmin && member.userId !== user?.id && member.role !== "owner" ? (
                        <select 
                          className="text-sm border border-border rounded-md px-2 py-1 bg-transparent"
                          value={member.role}
                          onChange={(e) => handleUpdateRole(member.userId, e.target.value)}
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className="text-sm text-slate-500 capitalize">{member.role}</span>
                      )}
                      
                      {isAdmin && member.userId !== user?.id && member.role !== "owner" && (
                        <button 
                          onClick={() => handleRemoveMember(member.userId)}
                          className="text-slate-400 hover:text-red-600 transition"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Pending Invites */}
          {invites.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-slate-900">Pending Invites</h3>
              <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border text-sm">
                {invites.map(invite => (
                  <div key={invite.id} className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-medium text-slate-900">{invite.email}</p>
                      <p className="text-xs text-slate-500">Expires: {new Date(invite.expiresAt).toLocaleDateString()}</p>
                    </div>
                    <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-xs font-medium">{invite.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        <div className="flex flex-col gap-6">
          {/* Invite Form */}
          {isAdmin && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-4">Invite new member</h3>
              
              <form onSubmit={handleInvite} className="flex flex-col gap-3">
                <input 
                  type="email" 
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  required
                />
                
                <select 
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
                
                <button 
                  type="submit"
                  disabled={isInviting || !inviteEmail}
                  className="w-full rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition disabled:opacity-50 mt-1"
                >
                  {isInviting ? "Inviting..." : "Send Invite"}
                </button>
                
                {message && (
                  <p className="text-xs text-slate-600 mt-2 break-all">{message}</p>
                )}
              </form>
            </div>
          )}
          
          {/* Danger Zone */}
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-5 flex flex-col gap-4">
            <h3 className="text-base font-semibold text-red-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Danger Zone
            </h3>
            
            {!isOwner ? (
              <button 
                onClick={handleLeaveWorkspace}
                className="flex items-center justify-center gap-2 w-full rounded-lg bg-white border border-red-200 text-red-600 py-2 text-sm font-semibold hover:bg-red-50 transition"
              >
                Leave Workspace
              </button>
            ) : (
              <button 
                onClick={handleDeleteWorkspace}
                className="flex items-center justify-center gap-2 w-full rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 transition"
              >
                <Trash2 className="h-4 w-4" />
                Delete Workspace
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
