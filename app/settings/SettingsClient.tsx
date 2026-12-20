"use client";

import { Glass } from "@/app/components/Glass";
import { useSearchParams, useRouter } from "next/navigation";
import type { getUserSettings, getSettingsCategories } from "./actions";
import { useState } from "react";
import { User, CreditCard, Layers, Bot, Settings as SettingsIcon } from "lucide-react";
import ProfileSettings from "./components/ProfileSettings";
import SubscriptionSettings from "./components/SubscriptionSettings";
import CategorySettings from "./components/CategorySettings";
import PreferenceForm from "./components/PreferenceForm";
import { Bell } from "lucide-react";

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "categories", label: "Categories", icon: Layers },
  { id: "ai", label: "AI preferences", icon: Bot },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "other", label: "Preferences", icon: SettingsIcon },
];

export default function SettingsClient({ initialSettings, initialCategories }: { initialSettings: Awaited<ReturnType<typeof getUserSettings>>, initialCategories: Awaited<ReturnType<typeof getSettingsCategories>> }) {
  const query = useSearchParams();
  const router = useRouter();
  const activeTab = tabs.find(t=>t.id===query.get("tab"))?.id ?? "profile";
  const [settings, setSettings] = useState(initialSettings);
  const [categories, setCategories] = useState(initialCategories);

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return <ProfileSettings />;
      case "subscription":
        return <SubscriptionSettings />;
      case "categories":
        return <CategorySettings categories={categories} setCategories={setCategories} />;
      default:
        return <PreferenceForm key={activeTab} tab={activeTab} settings={settings} onSave={patch=>setSettings(prev=>({...prev,...patch}))} />;
    }
  };

  return (
    <>
      <aside className="glass-host settings-dock">
        <Glass />
        <nav aria-label="Settings sections" className="flex gap-1 overflow-auto p-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              aria-current={activeTab===tab.id ? "page" : undefined}
              onClick={() => activeTab !== tab.id && router.push("/settings?tab=" + tab.id, {scroll:false})}
              className="settings-tab"
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="account-card min-w-0">
        <div className="mx-auto max-w-5xl">
          {renderContent()}
        </div>
      </div>
    </>
  );
}
