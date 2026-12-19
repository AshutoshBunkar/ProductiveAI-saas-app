"use client";

import { localKey } from "./dashboardData";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState, type ReactNode } from "react";

type Props = {
  area: "notes" | "whiteboard";
  persist: {
    setOptions: (options: { name: string }) => void;
    rehydrate: () => void | Promise<void>;
    hasHydrated: () => boolean;
  };
  openItem: (id: string) => boolean;
  children: ReactNode;
};

// Wait for the account and workspace before showing any browser-local content.
export default function LocalWorkspace({ area, persist, openItem, children }: Props) {
  const { userId } = useAuth();
  const [loadedFor, setLoadedFor] = useState<string>();
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    fetch('/api/workspaces', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { activeWorkspaceId } = await response.json();
        if (controller.signal.aborted) return;
        const name = localKey(area, userId, activeWorkspaceId);
        persist.setOptions({ name });
        await persist.rehydrate();
        if (!persist.hasHydrated()) throw new Error("Storage unavailable");
        if (controller.signal.aborted) return;
        const item = new URLSearchParams(window.location.search).get("item");
        if (item && !openItem(item)) setMissing(true);
        setLoadedFor(userId);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [userId, area, persist, openItem]);

  if (missing) return <p className="p-6">This item is unavailable in this workspace. <a className="underline" href={`/${area}`}>Open the list</a></p>;
  if (failed) return <p className="p-6">Unable to load this workspace. Refresh to retry.</p>;
  if (!userId || loadedFor !== userId) return <p className="p-6">Loading workspace…</p>;
  return children;
}
