"use client";

import { useState } from "react";
import { User, CreditCard, Layers, Bot, Settings as SettingsIcon } from "lucide-react";
import ProfileSettings from "./components/ProfileSettings";
import SubscriptionSettings from "./components/SubscriptionSettings";
import CategorySettings from "./components/CategorySettings";
import AISettings from "./components/AISettings";
import OtherSettings from "./components/OtherSettings";
import NotificationSettings from "./components/NotificationSettings";
import { Bell } from "lucide-react";

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "categories", label: "Categories", icon: Layers },
  { id: "ai", label: "AI Models", icon: Bot },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "other", label: "Preferences", icon: SettingsIcon },
];

export default function SettingsClient({ initialSettings, initialCategories }: { initialSettings: any, initialCategories: any[] }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [settings, setSettings] = useState(initialSettings);
  const [categories, setCategories] = useState(initialCategories);

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return <ProfileSettings />;
      case "subscription":
        return <SubscriptionSettings settings={settings} />;
      case "categories":
        return <CategorySettings categories={categories} setCategories={setCategories} />;
      case "ai":
        return <AISettings settings={settings} setSettings={setSettings} />;
      case "notifications":
        return <NotificationSettings settings={settings} setSettings={setSettings} />;
      case "other":
        return <OtherSettings settings={settings} setSettings={setSettings} />;
      default:
        return null;
    }
  };

  return (
    <>
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900 flex-shrink-0">
        <nav className="flex flex-row md:flex-col gap-1 p-4 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 border border-transparent"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-2xl">
          {renderContent()}
        </div>
      </div>
    </>
  );
}
