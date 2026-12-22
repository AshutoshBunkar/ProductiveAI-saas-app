"use client";

import { useEffect, useState } from "react";
import { localKey } from "@/app/components/dashboardData";
import { generateId, useNotesStore as store } from "../store";
import { acknowledge, pendingChanges, reconcile, type RemoteNote } from "../sync";

type Status = "Loading notes" | "Syncing" | "Synced" | "Local only" | "Storage unavailable" | "Workspace changed";

export function useNotesSync(userId: string, workspaceId: number | null, onReady?: () => void) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status>("Loading notes");
  const [conflict, setConflict] = useState(false);
  const [retry, setRetry] = useState(0);
  const [editorVersion, setEditorVersion] = useState(0);

  useEffect(() => {
    const name = localKey("notes", userId, workspaceId);
    const headers = { "x-notes-scope": userId + ":" + (workspaceId ?? "personal") };
    let started = false;
    function markReady() {
      if (started) return;
      started = true;
      onReady?.();
      setReady(true);
    }
    let stopped = false;
    let running = false;
    let pulling = true;
    let applying = false;
    let timer: ReturnType<typeof setTimeout>;
    let unsubscribe = () => {};
    const valid = () => !stopped && store.persist.getOptions().name === name;

    async function sync() {
      if (running || !valid()) return;
      running = true;
      setStatus("Syncing");
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          if (pulling) {
            pulling = false;
            const res = await fetch("/api/notes", { headers, cache: "no-store", signal: AbortSignal.timeout(10000) });
            if (!res.ok) throw res;
            const rows: RemoteNote[] = await res.json();
            if (!valid()) return;
            const before = store.getState();
            if (rows.some(row => row.revision > (before.revisions[row.noteId] ?? 0))) {
              const { snapshot, conflicts } = reconcile(before, rows, generateId);
              applying = true;
              store.setState(snapshot);
              applying = false;
              if (conflicts) setConflict(true);
              if (before.notes.find(n => n.id === before.activeNoteId) !==
                  snapshot.notes.find(n => n.id === snapshot.activeNoteId)) {
                setEditorVersion(value => value + 1);
              }
            }
          }
          if (!valid()) return;
          markReady();
          const changes = pendingChanges(store.getState());
          let rejected = false;
          for (const sent of changes) {
            const res = await fetch("/api/notes", {
              method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
              body: JSON.stringify(sent), signal: AbortSignal.timeout(15000),
            });
            if (res.status === 422 || res.status === 413) { rejected = true; continue; }
            if (res.status === 409) { pulling = true; break; }
            if (!res.ok) throw res;
            const { revision } = await res.json();
            if (!valid()) return;
            store.setState(acknowledge(store.getState(), sent, revision));
          }
          if (rejected && !pulling) throw new Error("Some notes could not sync");
          if (!pulling) break;
        }
        if (valid()) {
          if (pulling || pendingChanges(store.getState()).length) schedule();
          else setStatus("Synced");
        }
      } catch (error) {
        applying = false;
        if (!valid()) return;
        pulling = true;
        markReady();
        setStatus(error instanceof Response && [401, 403].includes(error.status)
          ? "Workspace changed" : error instanceof DOMException && error.name !== "TimeoutError" ? "Storage unavailable" : "Local only");
      } finally {
        running = false;
      }
    }

    function schedule() {
      clearTimeout(timer);
      setStatus("Syncing");
      timer = setTimeout(sync, 650);
    }
    function refresh() { pulling = true; void sync(); }
    function flush() { if (document.hidden && valid()) void sync(); }
    async function start() {
      store.persist.setOptions({ name });
      await store.persist.rehydrate();
      if (!valid()) return;
      if (!store.persist.hasHydrated()) throw new Error("Cannot load local notes");
      unsubscribe = store.subscribe((next, previous) => {
        if (!applying && next.notes !== previous.notes && valid()) schedule();
      });
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
      document.addEventListener("visibilitychange", flush);
      await sync();
    }
    const poll = workspaceId ? window.setInterval(() => {
      if (!document.hidden && started && !running) refresh();
    }, 15000) : undefined;
    start().catch(() => { if (!stopped) setStatus("Storage unavailable"); });
    return () => {
      if (valid() && !pulling && pendingChanges(store.getState()).length) void sync();
      window.clearInterval(poll);
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [userId, workspaceId, retry, onReady]);

  return { ready, status, conflict, editorVersion, retry: () => setRetry(value => value + 1) };
}
