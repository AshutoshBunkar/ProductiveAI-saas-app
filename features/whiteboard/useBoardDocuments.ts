"use client";

import { useEffect, useState } from "react";
import { localKey } from "@/app/components/dashboardData";
import { generateId, useWhiteboardStore as store } from "./store";
import type { Whiteboard } from "./types";

type Remote = { id: string; revision: number; document: Whiteboard | null };
type State = ReturnType<typeof store.getState>;

export function mergeBoards(state: State, rows: Remote[]) {
  const boards = new Map(state.whiteboards.map(board => [board.id, board]));
  const revisions = { ...state.revisions };
  const pending = { ...state.pending };
  let active = state.activeWhiteboardId;
  let reload = false;
  let conflict = false;
  for (const { id, revision, document } of rows) {
    if ((revisions[id] ?? 0) >= revision) continue;
    const local = boards.get(id);
    if (local && (pending[id] || !revisions[id]) && local.updatedAt !== document?.updatedAt) {
      const copy = generateId();
      boards.set(copy, { ...local, id: copy, name: local.name + " (recovered copy)" });
      pending[copy] = true;
      if (id === active) active = copy;
      conflict = true;
    }
    if (id === active) reload = true;
    if (document) boards.set(id, document);
    else boards.delete(id);
    revisions[id] = revision;
    delete pending[id];
  }
  const whiteboards = [...boards.values()];
  for (const board of whiteboards) if (!revisions[board.id]) pending[board.id] = true;
  const activeWhiteboardId = active && boards.has(active) ? active : whiteboards[0]?.id ?? null;
  return { snapshot: { whiteboards, revisions, pending, activeWhiteboardId }, reload, conflict };
}

export function useBoardDocuments(userId: string, workspaceId: number | null, onReady?: () => void) {
  const [status, setStatus] = useState("Loading");
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const [conflict, setConflict] = useState(false);
  useEffect(() => {
    const name = localKey("whiteboard", userId, workspaceId);
    const headers = { "x-board-scope": userId + ":" + workspaceId, "Content-Type": "application/json" };
    let stopped = false, running = false, applying = false, initialized = false;
    let opened = false;
    let version: string | undefined;
    function readyOnce() {
      if (opened) return;
      opened = true;
      onReady?.();
      setReady(true);
    }
    let unsubscribe = () => {};
    let timer: number;
    const valid = () => !stopped && store.persist.getOptions().name === name;
    function schedule() {
      clearTimeout(timer);
      setStatus("Syncing");
      timer = window.setTimeout(() => sync(false), 700);
    }
    async function sync(pull: boolean) {
      if (!valid() || running || !workspaceId) return;
      running = true;
      try {
        if (pull) {
          const response = await fetch("/api/whiteboard", { headers: version ? { ...headers, "x-board-version": version } : headers, cache: "no-store", signal: AbortSignal.timeout(15000) });
          if (!response.ok && response.status !== 304) throw response;
          const rows: Remote[] = response.status === 304 ? [] : await response.json();
          if (response.status !== 304) version = String(rows.reduce((sum, row) => sum + row.revision, 0));
          if (!valid()) return;
          // Flush Excalidraw's debounce before comparing remote revisions.
          window.dispatchEvent(new Event("flush-whiteboard"));
          const state = store.getState();
          if (!initialized || rows.some(row => row.revision > (state.revisions[row.id] ?? 0))) {
            const { snapshot, reload, conflict } = mergeBoards(state, rows);
            applying = true;
            store.setState(snapshot);
            applying = false;
            if (reload) setVersion(v => v + 1);
            if (conflict) setConflict(true);
          }
          initialized = true;
        }
        readyOnce();
        for (const id of Object.keys(store.getState().pending)) {
          if (!valid()) return;
          const state = store.getState();
          const document = state.whiteboards.find(b => b.id === id) ?? null;
          const res = await fetch("/api/whiteboard", {
            method: "PUT", headers, signal: AbortSignal.timeout(20000),
            body: JSON.stringify({ id, revision: state.revisions[id] ?? 0, document }),
          });
          if (res.status === 409 && valid()) {
            clearTimeout(timer);
            timer = window.setTimeout(() => sync(true), 250);
            return;
          }
          if (!res.ok) throw res;
          const { revision } = await res.json();
          if (!valid()) return;
          const latest = store.getState();
          const pending = { ...latest.pending };
          if ((latest.whiteboards.find(b => b.id === id) ?? null) === document) delete pending[id];
          store.setState({ revisions: { ...latest.revisions, [id]: revision }, pending });
        }
        if (Object.keys(store.getState().pending).length) schedule();
        else setStatus("Synced");
      } catch (error) {
        if (!valid()) return;
        setStatus(error instanceof Response && [401, 403].includes(error.status) ? "Workspace changed" : "Local only");
        readyOnce();
      } finally { running = false; }
    }
    const refresh = () => { if (!document.hidden && opened) void sync(true); };
    async function start() {
      store.persist.setOptions({ name });
      await store.persist.rehydrate();
      if (!valid()) return;
      if (!store.persist.hasHydrated()) throw new Error();
      if (!workspaceId) { readyOnce(); setStatus("Saved locally"); return; }
      unsubscribe = store.subscribe((next, prev) => {
        if (valid() && !applying && next.whiteboards !== prev.whiteboards) schedule();
      });
      await sync(true);
    }
    void start().catch(() => { if (valid()) setStatus("Storage unavailable"); });
    const interval = workspaceId ? window.setInterval(refresh, 30000) : undefined;
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      stopped = true;
      unsubscribe();
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [userId, workspaceId, onReady]);
  return { ready, status, version, conflict };
}
