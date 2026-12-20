"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePresence } from "../hooks/usePresence";
import { useBoardStore } from "../../tasks/store/useBoardStore";
import { client, useBroadcastEvent, useEventListener, useStatus } from "../liveblocks/config";

export default function BoardSync({ boardId }: {boardId: number}) {
  const {setActivity} = usePresence();
  useEffect(() => {
    function activity(event: Event) {
      const taskId = (event as CustomEvent<number | null>).detail;
      setActivity(taskId ? { type: "dragging_task", taskId } : {type:"viewing"});
    }
    window.addEventListener("zspace-drag", activity);
    return () => window.removeEventListener("zspace-drag", activity);
  }, [setActivity]);
  const broadcast = useBroadcastEvent();
  const status = useStatus();
  const timer = useRef<number | undefined>(undefined);
  const role = useBoardStore(state => state.boards.find(b => b.id === boardId)?.role);
  const previous = useRef(role);

  // A later sign-in or board entry must obtain fresh room permissions.
  useEffect(() => () => { client.logout(); }, []);

  // Events carry no task content. Every recipient must pass the API access check.
  const refresh = useCallback(function schedule() {
    if (timer.current !== undefined) return;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const state = useBoardStore.getState();
      if (state.activeBoardId !== boardId || document.hidden) return;
      if (state.isMoving || state.isLoadingBoard || document.querySelector('[data-board-dragging="true"]')) {
        schedule();
        return;
      }
      void state.loadBoardDetail(boardId, true);
    }, 350);
  }, [boardId]);

  useEventListener(({event}) => {
    if (event.type === "BOARD_CHANGED" || event.type === "MEMBERS_CHANGED") refresh();
  });

  useEffect(() => {
    if (previous.current !== role) {
      previous.current = role;
      client.logout();
    }
  }, [role]);

  useEffect(() => {
    const saved = (event: Event) => {
      if ((event as CustomEvent<number>).detail === boardId && status === "connected") {
        broadcast({ type: "BOARD_CHANGED" });
      }
    };
    if (status === "connected") refresh();
    // Reconcile missed events, including calendar edits and access changes.
    const interval = window.setInterval(refresh, status === "connected" ? 60000 : 20000);
    window.addEventListener("zspace-board-saved", saved);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer.current);
      timer.current = undefined;
      window.removeEventListener("zspace-board-saved", saved);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [boardId, broadcast, refresh, status]);
  return null;
}
