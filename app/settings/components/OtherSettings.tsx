"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { updateUserSettings } from "../actions";

export default function OtherSettings({ settings, setSettings }: { settings: any, setSettings: any }) {
  const [isSaving, setIsSaving] = useState(false);
  const [localSettings, setLocalSettings] = useState({
    theme: settings?.theme || "system",
    defaultCalendarView: settings?.defaultCalendarView || "month",
    defaultTaskPriority: settings?.defaultTaskPriority || "medium",
    autoSave: settings?.autoSave ?? true,
  });

  const handleChange = (key: string, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated = await updateUserSettings(localSettings);
      setSettings(updated);
    } catch (error) {
      console.error("Failed to save settings", error);
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = 
    localSettings.theme !== settings?.theme ||
    localSettings.defaultCalendarView !== settings?.defaultCalendarView ||
    localSettings.defaultTaskPriority !== settings?.defaultTaskPriority ||
    localSettings.autoSave !== settings?.autoSave;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Preferences</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Customize your app experience.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-100 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Save className="w-4 h-4" />
          {isSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="space-y-6">
        {/* Appearance */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl">
          <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-4">Appearance</h3>
          <div className="flex gap-4">
            {["light", "dark", "system"].map((t) => (
              <button
                key={t}
                onClick={() => handleChange("theme", t)}
                className={`flex-1 py-2 px-4 rounded-lg border text-sm font-medium capitalize transition-colors ${
                  localSettings.theme === t 
                    ? "border-indigo-600 text-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:text-indigo-400 dark:bg-indigo-500/10" 
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Defaults */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col sm:flex-row gap-6">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Default Calendar View</label>
            <select 
              value={localSettings.defaultCalendarView}
              onChange={e => handleChange("defaultCalendarView", e.target.value)}
              className="w-full mt-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm outline-none focus:border-indigo-500"
            >
              <option value="month">Month</option>
              <option value="week">Week</option>
              <option value="day">Day</option>
            </select>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Default Task Priority</label>
            <select 
              value={localSettings.defaultTaskPriority}
              onChange={e => handleChange("defaultTaskPriority", e.target.value)}
              className="w-full mt-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm outline-none focus:border-indigo-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        {/* Toggles */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y divide-zinc-200 dark:divide-zinc-800">
          <div className="p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Auto-save</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Automatically save notes and whiteboard changes.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={localSettings.autoSave}
                onChange={e => handleChange("autoSave", e.target.checked)}
              />
              <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
            </label>
          </div>
          
          {/* Static toggle for Notifications as placeholder */}
          <div className="p-5 flex items-center justify-between opacity-75">
            <div>
              <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Email Notifications</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Receive daily summaries and event reminders.</p>
            </div>
            <label className="relative inline-flex items-center cursor-not-allowed">
              <input type="checkbox" className="sr-only peer" disabled defaultChecked />
              <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
            </label>
          </div>
        </div>

        {/* Data Export & Privacy */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Data & Privacy</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Download a copy of your data or manage privacy settings.</p>
          </div>
          <button className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-colors">
            Export Data
          </button>
        </div>

      </div>
    </div>
  );
}
