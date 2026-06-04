"use client";

// ─── TaskThread ───────────────────────────────────────────────────────────────
// Liveblocks comments thread for a single task card.
// Thread ID format: task_{taskId}
// Renders inside TaskDetailPanel's comments column.

import { MessageCircle } from "lucide-react";
import { useThreads, useCreateThread } from "../liveblocks/config";
import { usePresence } from "../hooks/usePresence";
import dynamic from "next/dynamic";

// Liveblocks React UI — dynamically imported to avoid SSR issues
const Thread = dynamic(
  () => import("@liveblocks/react-ui").then((m) => m.Thread),
  { ssr: false }
);
const Composer = dynamic(
  () => import("@liveblocks/react-ui").then((m) => m.Composer),
  { ssr: false }
);

interface TaskThreadProps {
  taskId: number;
  taskTitle: string;
}

export default function TaskThread({ taskId, taskTitle }: TaskThreadProps) {
  const { threads, isLoading } = useThreads({
    query: { metadata: { taskId: String(taskId) } },
  });
  const createThread = useCreateThread();
  const { setCommenting, clearActivity } = usePresence();

  // Mark user as commenting when focused
  const handleFocus = () => setCommenting(taskId);
  const handleBlur = () => clearActivity();

  // The task's thread — one thread per task, identified by metadata
  const taskThread = threads?.find((t) => t.metadata?.taskId === String(taskId));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-primary mr-2" />
        Loading comments…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-slate-900">
          Comments
          {taskThread && taskThread.comments.length > 0 && (
            <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {taskThread.comments.length}
            </span>
          )}
        </h3>
      </div>

      {/* Existing thread */}
      {taskThread ? (
        <Thread thread={taskThread} className="lb-root lb-thread" />
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-6 text-center">
          <MessageCircle className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-500">No comments yet</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Be the first to comment on this task.
          </p>
        </div>
      )}

      {/* Composer — creates a new thread on first submit */}
      <div onFocus={handleFocus} onBlur={handleBlur}>
        {taskThread ? (
          <Composer threadId={taskThread.id} className="lb-root lb-composer" />
        ) : (
          <Composer
            className="lb-root lb-composer"
            onComposerSubmit={({ body }, event) => {
              event.preventDefault();
              createThread({
                body,
                metadata: { taskId: String(taskId), taskTitle },
              });
            }}
          />
        )}
      </div>
    </div>
  );
}
