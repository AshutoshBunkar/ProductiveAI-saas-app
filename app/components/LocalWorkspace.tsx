"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useState, type ReactNode } from "react";

type Props = {
  area: "notes" | "whiteboard";
  persist: {
    setOptions: (options: { name: string }) => void;
    rehydrate: () => void | Promise<void>;
    hasHydrated: () => boolean;
  };
  children: ReactNode;
};

// Wait for the account and workspace before showing any browser-local content.
export default function LocalWorkspace({ area, persist, children }: Props) {
  const { userId } = useAuth();
  const [loadedFor, setLoadedFor] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    fetch('/api/workspaces', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { activeWorkspaceId } = await response.json();
        if (controller.signal.aborted) return;
        const name = `zspace:${area}:${userId}:${activeWorkspaceId ?? 'personal'}`;
        persist.setOptions({ name });
        await persist.rehydrate();
        if (!persist.hasHydrated()) throw new Error("Storage unavailable");
        if (!controller.signal.aborted) setLoadedFor(userId);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [userId, area, persist]);

  if (failed) return <p className="p-6">Unable to load this workspace. Refresh to retry.</p>;
  if (!userId || loadedFor !== userId) return <p className="p-6">Loading workspace…</p>;
  return children;
}
