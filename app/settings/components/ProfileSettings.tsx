"use client";

import { UserProfile } from "@clerk/nextjs";

export default function ProfileSettings() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Profile</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Manage your public profile and account details.</p>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Clerk handles the entire profile UI out of the box nicely */}
        <div className="w-full flex justify-center py-6 bg-zinc-50 dark:bg-zinc-950/50">
           <UserProfile 
              appearance={{
                elements: {
                  rootBox: "mx-auto w-full max-w-full",
                  card: "border-0 shadow-none bg-transparent dark:bg-transparent",
                  navbar: "hidden",
                  navbarMobileMenuButton: "hidden",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                }
              }}
              routing="hash"
           />
        </div>
      </div>
    </div>
  );
}
