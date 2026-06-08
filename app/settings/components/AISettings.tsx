"use client";

import { useState } from "react";
import { Sparkles, Save } from "lucide-react";
import { updateUserSettings } from "../actions";

export default function AISettings({ settings, setSettings }: { settings: any, setSettings: any }) {
  const [isSaving, setIsSaving] = useState(false);
  const [localSettings, setLocalSettings] = useState({
    aiModel: settings?.aiModel || "gemini-pro",
    aiBehavior: settings?.aiBehavior || "helpful",
    aiTone: settings?.aiTone || "professional",
    aiFeaturesEnabled: settings?.aiFeaturesEnabled ?? true,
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
      console.error("Failed to save AI settings", error);
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = 
    localSettings.aiModel !== settings?.aiModel ||
    localSettings.aiBehavior !== settings?.aiBehavior ||
    localSettings.aiTone !== settings?.aiTone ||
    localSettings.aiFeaturesEnabled !== settings?.aiFeaturesEnabled;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-1">AI Models & Behavior</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Configure how the AI assists you across the app.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-100 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {isSaving ? <Sparkles className="w-4 h-4 animate-pulse" /> : <Save className="w-4 h-4" />}
          {isSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="space-y-4">
        {/* Enable AI Features */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Enable AI Features</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm">Turn on AI Assistant, AI Refine, and AI Template Builder across the app.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              className="sr-only peer" 
              checked={localSettings.aiFeaturesEnabled}
              onChange={e => handleChange("aiFeaturesEnabled", e.target.checked)}
            />
            <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
          </label>
        </div>

        {/* Preferred Model */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl">
          <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Preferred AI Model</label>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">Choose which model powers your generations.</p>
          <select 
            value={localSettings.aiModel}
            onChange={e => handleChange("aiModel", e.target.value)}
            disabled={!localSettings.aiFeaturesEnabled}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
          >
            <option value="gemini-pro">Gemini 1.5 Pro</option>
            <option value="gemini-flash">Gemini 1.5 Flash</option>
            <option value="gpt-4o" disabled>GPT-4o (Pro Only)</option>
            <option value="claude-3-opus" disabled>Claude 3 Opus (Pro Only)</option>
          </select>
        </div>

        {/* Tone and Style */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col sm:flex-row gap-6">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Response Tone</label>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">How should the AI sound?</p>
            <select 
              value={localSettings.aiTone}
              onChange={e => handleChange("aiTone", e.target.value)}
              disabled={!localSettings.aiFeaturesEnabled}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
            >
              <option value="professional">Professional & Concise</option>
              <option value="friendly">Friendly & Casual</option>
              <option value="creative">Creative & Expressive</option>
              <option value="academic">Academic & Detailed</option>
            </select>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">Default Behavior</label>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">What should be its primary role?</p>
            <select 
              value={localSettings.aiBehavior}
              onChange={e => handleChange("aiBehavior", e.target.value)}
              disabled={!localSettings.aiFeaturesEnabled}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm outline-none focus:border-indigo-500 disabled:opacity-50"
            >
              <option value="helpful">Helpful Assistant</option>
              <option value="editor">Strict Copy Editor</option>
              <option value="coach">Productivity Coach</option>
              <option value="brainstorm">Brainstorming Partner</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
