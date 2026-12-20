"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { Plus, AlertTriangle } from "lucide-react";
import { useBoardStore } from "../store/useBoardStore";
import KanbanColumn from "./KanbanColumn";
import TaskDetailPanel from "../../collaboration/components/TaskDetailPanel";
import TaskCard from "./TaskCard";
import type { BoardTask, Column } from "../types";
import { MAX_COLUMNS } from "../constants";

export default function KanbanBoard() {
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const boards = useBoardStore((s) => s.boards);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);
  const isLoadingBoard = useBoardStore((s) => s.isLoadingBoard);
  const isMoving = useBoardStore(s => s.isMoving);
  const moveTask = useBoardStore((s) => s.moveTask);
  const reorderColumns = useBoardStore((s) => s.reorderColumns);
  const reorderTasksInColumn = useBoardStore((s) => s.reorderTasksInColumn);
  const createColumn = useBoardStore((s) => s.createColumn);

  const [viewId, setViewId] = useState<number | null>(null);
  const [activeTask, setActiveTask] = useState<BoardTask | null>(null);
  useEffect(() => {
    if (!activeTask) return;
    window.dispatchEvent(new CustomEvent("zspace-drag", {detail: activeTask.id}));
    return () => { window.dispatchEvent(new CustomEvent("zspace-drag", {detail:null})); };
  }, [activeTask]);
  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [columnError, setColumnError] = useState<string | null>(null);
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");


  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const board = boards.find((b) => b.id === activeBoardId);
  const cols = useMemo(() => activeBoardId ? [...(columns[activeBoardId] ?? [])].sort((a, b) => a.position - b.position) : [], [activeBoardId, columns]);
  useEffect(() => {
    if (isLoadingBoard || !board?.role) return;
    const params = new URLSearchParams(window.location.search);
    const taskId = Number(params.get("task"));
    if (!taskId || Number(params.get("board")) !== board.id) return;
    const card = document.getElementById(`board-task-${taskId}`);
    if (!card) return;
    card.scrollIntoView({ block: "center", inline: "nearest" });
    card.classList.add("ring-2", "ring-indigo-500", "rounded-xl");
    const clear = () => card.classList.remove("ring-2", "ring-indigo-500", "rounded-xl");
    const timer = window.setTimeout(clear, 3500);
    return () => { window.clearTimeout(timer); clear(); };
  }, [isLoadingBoard, board?.role, board?.id]);

  const columnIds = cols.map((c) => `col-${c.id}`);

  // ── DnD Handlers ──────────────────────────────────────────────────────────

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      const data = active.data.current;
      if (!data) return;

      if (data.type === "task") {
        const colTasks = tasks[data.columnId] ?? [];
        const task = colTasks.find((t) => t.id === data.taskId);
        if (task) setActiveTask(task);
      } else if (data.type === "column") {
        const col = cols.find((c) => c.id === data.columnId);
        if (col) setActiveColumn(col);
      }
    },
    [tasks, cols]
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveTask(null);
      setActiveColumn(null);


      if (!over || active.id === over.id) return;

      const activeData = active.data.current;
      const overData = over.data.current;
      if (!activeData || !overData) return;

      if (activeData.type === "task") {
        const from = activeData.columnId;
        const to = overData.columnId;
        if (!to) return;
        if (from === to && overData.type === "task") {
          reorderTasksInColumn(from, activeData.taskId, overData.taskId);
        } else {
          const rows = tasks[to] ?? [];
          const index = rows.findIndex(row => row.id === overData.taskId);
          moveTask(activeData.taskId, from, to, index < 0 ? rows.length : index);
        }
      } else if (activeData.type === "column" && overData.columnId) {
        reorderColumns(activeBoardId!, activeData.columnId, overData.columnId);
      }
    },
    [activeBoardId, reorderColumns, reorderTasksInColumn, tasks, moveTask]
  );

  // ── Add Column ─────────────────────────────────────────────────────────────

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColumnName.trim() || !activeBoardId) return;
    setColumnError(null);
    const err = await createColumn({ boardId: activeBoardId, name: newColumnName.trim() });
    if (err) {
      setColumnError(err);
    } else {
      setNewColumnName("");
      setIsAddingColumn(false);
    }
  };

  // ── Empty / Loading States ─────────────────────────────────────────────────

  if (!board) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
        <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6">
          <p className="text-base font-semibold text-foreground">
            No board selected
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a board from the sidebar or create a new one.
          </p>
        </div>
      </div>
    );
  }

  if (isLoadingBoard) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading board…</p>
        </div>
      </div>
    );
  }

  if (!board.role) return <p className="p-5">Unable to load board permissions.</p>;
  if (board.role === "viewer") {
    const view = cols.flatMap(col => tasks[col.id] ?? []).find(t => t.id === viewId);
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {view && <TaskDetailPanel task={view} isOpen onClose={() => setViewId(null)} />}
        <p className="mb-3 text-sm text-muted-foreground">View only</p>
        <div className="flex gap-4 overflow-auto">
          {cols.map(column => (
            <section key={column.id} className="w-[min(300px,88vw)] shrink-0 rounded-[24px] bg-secondary p-3">
              <h3 className="mb-3 font-semibold">{column.name}</h3>
              {(tasks[column.id] ?? []).map(task => (
                <article id={`board-task-${task.id}`} key={task.id} className="mb-2 break-words rounded-2xl border bg-card p-3">
                  <h4 className="font-medium">{task.title}</h4>
                  <p className="text-sm text-muted-foreground">{task.description}</p>
                  <p className="mt-2 text-xs capitalize">{task.priority} priority {task.dueDate}</p>
                </article>
              ))}
            </section>
          ))}
        </div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={isMoving ? [] : sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragCancel={() => { setActiveTask(null); setActiveColumn(null); }}
      onDragEnd={onDragEnd}
    >
      <div className="flex min-w-0 flex-1 gap-4 overflow-x-auto pb-3">
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          {cols.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={tasks[col.id] ?? []}
              boardId={activeBoardId!}
              totalColumns={cols.length}
            />
          ))}
        </SortableContext>

        {/* Add Column */}
        {cols.length < MAX_COLUMNS ? (
          <div className="w-[min(300px,88vw)] shrink-0">
            {isAddingColumn ? (
              <form
                onSubmit={handleAddColumn}
                className="rounded-2xl border border-border bg-secondary/40 p-3"
              >
                <input
                  autoFocus
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  placeholder="Column name…"
                  maxLength={40}
                  className="h-11 w-full rounded-full border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {columnError && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertTriangle className="h-3 w-3" />
                    {columnError}
                  </p>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={!newColumnName.trim()}
                    className="h-11 flex-1 rounded-full bg-primary text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                  >
                    Add column
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsAddingColumn(false); setNewColumnName(""); setColumnError(null); }}
                    className="h-11 rounded-full border border-border px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingColumn(true)}
                className="flex h-12 w-full items-center gap-2 rounded-full bg-card border-2 border-dashed border-border px-4 text-sm font-medium text-muted-foreground transition hover:border-primary/50 hover:text-primary"
                aria-label="Add column"
              >
                <Plus className="h-4 w-4" />
                Add column
              </button>
            )}
          </div>
        ) : (
          <div className="flex w-[240px] shrink-0 items-center gap-2 rounded-2xl border border-border bg-amber-50 px-4 py-3 text-sm text-amber-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Max {MAX_COLUMNS} columns reached</span>
          </div>
        )}
      </div>

      {/* DragOverlay — ghost element while dragging */}
      {(activeColumn || activeTask) && <span hidden data-board-dragging="true" />}
      <DragOverlay>
        {activeTask ? (
          <div className="rotate-2 scale-105">
            <TaskCard task={activeTask} />
          </div>
        ) : activeColumn ? (
          <div className="w-[min(300px,88vw)] rounded-2xl border border-primary/30 bg-card shadow-2xl ring-2 ring-primary/20">
            <div className="flex items-center gap-2 px-4 py-3">
              <span className="text-sm font-semibold text-foreground">
                {activeColumn.name}
              </span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
