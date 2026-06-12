"use client";

import { useState } from "react";
import { Bell, Mail, Bot, FolderOpen, Check } from "lucide-react";

export default function NotificationSettings({ settings, setSettings }: { settings: any, setSettings: (s: any) => void }) {
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const notifications = settings?.notificationSettings || {
    emailNotifications: true,
    taskReminders: true,
    aiNotifications: true,
    workspaceNotifications: true
  };

  const [toggles, setToggles] = useState(notifications);

  const handleToggle = (key: string) => {
    setToggles((prev: any) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSuccess(false);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toggles)
      });
      if (res.ok) {
        const data = await res.json();
        setSettings({ ...settings, notificationSettings: data.notificationSettings });
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Notification Preferences</h2>
        <p className="mt-1 text-sm text-slate-500">Manage how you receive updates and alerts.</p>
      </div>

      <div className="space-y-4">
        <ToggleItem 
          icon={Mail} 
          title="Email Notifications" 
          description="Receive daily summaries and important updates via email." 
          checked={toggles.emailNotifications} 
          onChange={() => handleToggle("emailNotifications")} 
        />
        <ToggleItem 
          icon={Bell} 
          title="Task Reminders" 
          description="Get notified when a task is due or overdue." 
          checked={toggles.taskReminders} 
          onChange={() => handleToggle("taskReminders")} 
        />
        <ToggleItem 
          icon={Bot} 
          title="AI Notifications" 
          description="Alerts for completed AI drafts and insights." 
          checked={toggles.aiNotifications} 
          onChange={() => handleToggle("aiNotifications")} 
        />
        <ToggleItem 
          icon={FolderOpen} 
          title="Workspace Notifications" 
          description="Activity updates from shared workspaces and team members." 
          checked={toggles.workspaceNotifications} 
          onChange={() => handleToggle("workspaceNotifications")} 
        />
      </div>

      <div className="flex items-center gap-3 pt-4 border-t border-border">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save Preferences"}
        </button>
        {success && (
          <span className="flex items-center gap-1 text-sm font-medium text-emerald-600">
            <Check className="h-4 w-4" /> Saved
          </span>
        )}
      </div>
    </div>
  );
}

function ToggleItem({ icon: Icon, title, description, checked, onChange }: any) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border p-4">
      <div className="flex items-center gap-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-secondary text-slate-600">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-slate-900 text-sm">{title}</p>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>
      <button
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 ${
          checked ? 'bg-slate-900' : 'bg-slate-200'
        }`}
      >
        <span className="sr-only">Toggle {title}</span>
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
