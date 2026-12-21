"use client";

import { InlineActivity } from "@/app/components/Loading";
import dynamic from "next/dynamic";
import { useStatus, useThreads } from "../liveblocks/config";
import { usePresence } from "../hooks/usePresence";
import { useBoardStore } from "../../tasks/store/useBoardStore";
import { useBoardPermission } from "../hooks/useBoardPermission";

const Thread = dynamic(() => import("@liveblocks/react-ui").then(m => m.Thread), { ssr: false });
const Composer = dynamic(() => import("@liveblocks/react-ui").then(m => m.Composer), { ssr: false });

export default function TaskThread({ taskId, taskTitle }: {taskId:number; taskTitle:string}) {
  const status = useStatus();
  const boardId = useBoardStore(s => s.activeBoardId);
  const { isViewer } = useBoardPermission(boardId);
  const { threads, isLoading, error } = useThreads({ query: { metadata: { taskId: String(taskId) } } });
  const { setCommenting, clearActivity } = usePresence();

  if (error || status === "disconnected") return <p role="alert">Comments unavailable. Reconnect and try again.</p>;
  if (isLoading) return <p role="status"><InlineActivity label="Loading comments" /></p>;
  const writable = !isViewer && status === "connected";
  const first = threads?.[0];
  return (
    <div className="space-y-3" onFocus={() => writable && setCommenting(taskId)} onBlur={clearActivity}>
      {!first && <p className="text-sm text-muted-foreground">No comments yet.</p>}
      {threads?.map(thread => (
        <Thread key={thread.id} thread={thread} showComposer={false} showResolveAction={false}
          showActions={writable} showReactions={writable} />
      ))}
      {writable ? first
        ? <Composer key={first.id} threadId={first.id} />
        : <Composer key={taskId} metadata={{ taskId: String(taskId), taskTitle: taskTitle.slice(0,150) }} />
        : <p className="text-xs text-muted-foreground">{isViewer ? "View only" : "Reconnecting…"}</p>}
    </div>
  );
}
