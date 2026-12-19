"use client";

import { useCallback, useRef, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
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
import TaskCard from "./TaskCard";
import type { BoardTask, Column } from "../types";
import { MAX_COLUMNS } from "../constants";

export default function KanbanBoard() {
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const boards = useBoardStore((s) => s.boards);
  const columns = useBoardStore((s) => s.columns);
  const tasks = useBoardStore((s) => s.tasks);
  const isLoadingBoard = useBoardStore((s) => s.isLoadingBoard);
  const moveTask = useBoardStore((s) => s.moveTask);
  const reorderColumns = useBoardStore((s) => s.reorderColumns);
  const reorderTasksInColumn = useBoardStore((s) => s.reorderTasksInColumn);
  const createColumn = useBoardStore((s) => s.createColumn);

  const [activeTask, setActiveTask] = useState<BoardTask | null>(null);
  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [columnError, setColumnError] = useState<string | null>(null);
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");

  const dragTypeRef = useRef<"task" | "column" | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const board = boards.find((b) => b.id === activeBoardId);
  const cols = activeBoardId ? [...(columns[activeBoardId] ?? [])].sort((a, b) => a.position - b.position) : [];
  const columnIds = cols.map((c) => `col-${c.id}`);

  // ── DnD Handlers ──────────────────────────────────────────────────────────

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      const data = active.data.current;
      if (!data) return;

      if (data.type === "task") {
        dragTypeRef.current = "task";
        const colTasks = tasks[data.columnId] ?? [];
        const task = colTasks.find((t) => t.id === data.taskId);
        if (task) setActiveTask(task);
      } else if (data.type === "column") {
        dragTypeRef.current = "column";
        const col = cols.find((c) => c.id === data.columnId);
        if (col) setActiveColumn(col);
      }
    },
    [tasks, cols]
  );

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      if (!over || dragTypeRef.current !== "task") return;

      const activeData = active.data.current;
      const overData = over.data.current;
      if (!activeData || !overData) return;

      const fromColId = activeData.columnId as number;
      const toColId =
        overData.type === "column"
          ? (overData.columnId as number)
          : (overData.columnId as number);

      if (fromColId === toColId) return;

      // Move task across columns
      const toTasks = tasks[toColId] ?? [];
      const newPos = overData.type === "task"
        ? toTasks.findIndex((t) => t.id === overData.taskId)
        : toTasks.length;

      moveTask(activeData.taskId as number, fromColId, toColId, Math.max(0, newPos));
    },
    [tasks, moveTask]
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveTask(null);
      setActiveColumn(null);
      dragTypeRef.current = null;

      if (!over || active.id === over.id) return;

      const activeData = active.data.current;
      const overData = over.data.current;
      if (!activeData || !overData) return;

      if (activeData.type === "task" && overData.type === "task") {
        // Reorder within column (same column)
        if (activeData.columnId === overData.columnId) {
          reorderTasksInColumn(
            activeData.columnId as number,
            activeData.taskId as number,
            overData.taskId as number
          );
        }
      } else if (activeData.type === "column" && overData.type === "column") {
        reorderColumns(activeBoardId!, activeData.columnId, overData.columnId);
      }
    },
    [activeBoardId, reorderColumns, reorderTasksInColumn]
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
      <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
        <div className="rounded-2xl border-2 border-dashed border-border p-10">
          <p className="text-base font-semibold text-slate-700">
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
      <div className="flex flex-1 items-center justify-center p-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading board…</p>
        </div>
      </div>
    );
  }

  if (!board.role) return <p className="p-5">Unable to load board permissions.</p>;
  if (board.role === "viewer") {
    return (
      <div className="flex flex-1 flex-col overflow-hidden p-5">
        <p className="mb-3 text-sm text-muted-foreground">View only</p>
        <div className="flex gap-4 overflow-auto">
          {cols.map(column => (
            <section key={column.id} className="w-[300px] shrink-0 rounded-xl bg-secondary/40 p-3">
              <h3 className="mb-3 font-semibold">{column.name}</h3>
              {(tasks[column.id] ?? []).map(task => (
                <article key={task.id} className="mb-2 break-words rounded-lg border bg-card p-3">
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
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="flex flex-1 gap-4 overflow-x-auto p-5 pb-8">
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
          <div className="w-[300px] shrink-0">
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
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                    className="h-8 flex-1 rounded-lg bg-slate-950 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    Add column
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsAddingColumn(false); setNewColumnName(""); setColumnError(null); }}
                    className="h-8 rounded-lg border border-border px-2.5 text-xs font-medium text-slate-600 transition hover:bg-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingColumn(true)}
                className="flex h-12 w-full items-center gap-2 rounded-2xl border-2 border-dashed border-border px-4 text-sm font-medium text-slate-400 transition hover:border-primary/50 hover:text-primary"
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
      <DragOverlay>
        {activeTask ? (
          <div className="rotate-2 scale-105">
            <TaskCard task={activeTask} />
          </div>
        ) : activeColumn ? (
          <div className="w-[300px] rounded-2xl border border-primary/30 bg-card shadow-2xl ring-2 ring-primary/20">
            <div className="flex items-center gap-2 px-4 py-3">
              <span className="text-sm font-semibold text-slate-800">
                {activeColumn.name}
              </span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
