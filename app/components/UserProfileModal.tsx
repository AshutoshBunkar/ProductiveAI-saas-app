"use client";

import { useUser } from "@clerk/nextjs";
import { X, CalendarDays, CheckCircle2, FileText, FolderOpen, LayoutTemplate, Sparkles } from "lucide-react";
import { useUserStore } from "@/features/user/store";
import { useEffect, useRef } from "react";

interface Props {
  onClose: () => void;
}

export default function UserProfileModal({ onClose }: Props) {
  const { user } = useUser();
  const { workspaceStats } = useUserStore();
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  if (!user) return null;

  const creationDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div 
        ref={modalRef}
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-border"
      >
        <div className="flex items-center justify-between border-b border-border p-6">
          <h2 className="text-xl font-bold text-slate-900">User Profile</h2>
          <button 
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary hover:text-slate-900 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          {/* User Information */}
          <div className="p-6 md:col-span-1 bg-secondary/30">
            <div className="flex flex-col items-center text-center">
              <div className="h-24 w-24 overflow-hidden rounded-full ring-4 ring-background shadow-sm mb-4 bg-slate-900 text-white flex items-center justify-center text-3xl font-bold">
                {user.imageUrl ? (
                  <img src={user.imageUrl} alt={user.fullName || "User"} className="h-full w-full object-cover" />
                ) : (
                  user.firstName?.charAt(0) || "U"
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{user.fullName}</h3>
              <p className="text-sm text-slate-500">{user.primaryEmailAddress?.emailAddress}</p>
              
              <div className="mt-6 w-full space-y-3 text-left">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Account Created</p>
                  <p className="text-sm text-slate-800 flex items-center gap-2 mt-1">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    {creationDate}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="p-6 md:col-span-2">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Workspace Statistics</h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
              <StatCard icon={<FileText />} label="Total Pages" value={workspaceStats.totalPages} color="bg-blue-100 text-blue-700" />
              <StatCard icon={<FolderOpen />} label="Total Spaces" value={workspaceStats.totalSpaces} color="bg-cyan-100 text-cyan-700" />
              <StatCard icon={<LayoutTemplate />} label="Total Tasks" value={workspaceStats.totalTasks} color="bg-violet-100 text-violet-700" />
              <StatCard icon={<CheckCircle2 />} label="Completed Tasks" value={workspaceStats.completedTasks} color="bg-emerald-100 text-emerald-700" />
              <StatCard icon={<FileText />} label="Notes Created" value={workspaceStats.notesCreated} color="bg-rose-100 text-rose-700" />
              <StatCard icon={<Sparkles />} label="AI Usage" value={`${workspaceStats.aiUsageCredits}/${workspaceStats.aiUsageMax}`} color="bg-fuchsia-100 text-fuchsia-700" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-4">Activity Overview</h3>
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between text-sm py-2">
                <span className="text-slate-500">Last Login</span>
                <span className="font-medium text-slate-900">{new Date(user.lastSignInAt || Date.now()).toLocaleDateString()}</span>
              </div>
              <hr className="border-border" />
              <div className="flex items-center justify-between text-sm py-2">
                <span className="text-slate-500">Workspace Contributions</span>
                <span className="font-medium text-slate-900">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: string | number, color: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3 shadow-sm">
      <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
}
