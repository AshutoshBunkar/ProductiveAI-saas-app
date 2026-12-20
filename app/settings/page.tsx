import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserSettings, getSettingsCategories } from "./actions";
import SettingsClient from "./SettingsClient";
import AppShell from "@/app/components/AppShell";

export const metadata = {
  title: "Settings - ZSpace",
};

export default async function SettingsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // Fetch initial data to pass to the client component
  const userSettings = await getUserSettings();
  const categories = await getSettingsCategories();

  return (
    <AppShell>
      <main className="account-view">
        <div className="account-container">
          <header className="sr-only md:not-sr-only">
            <h1 className="workspace-title editor-banner rounded-[28px] p-6">Settings</h1>
          </header>
          <div className="settings-layout">
            <SettingsClient initialSettings={userSettings} initialCategories={categories} />
          </div>
        </div>
      </main>
    </AppShell>
  );
}
