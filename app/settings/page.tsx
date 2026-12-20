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
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-white px-6 dark:bg-zinc-950 dark:border-zinc-800">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Settings</h1>
        </header>
        <main className="min-h-0 flex-1 overflow-hidden p-2 md:p-6 bg-zinc-50/50 dark:bg-zinc-950/50">
          <div className="mx-auto max-w-5xl h-full bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col md:flex-row">
            <SettingsClient initialSettings={userSettings} initialCategories={categories} />
          </div>
        </main>
      </div>
    </AppShell>
  );
}
