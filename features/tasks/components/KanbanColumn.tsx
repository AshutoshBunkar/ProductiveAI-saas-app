"use client";

import { useMemo, useState } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal, Plus, AlertCircle } from "lucide-react";
import type { BoardTask, Column } from "../types";
import { useBoardStore } from "../store/useBoardStore";
import { filterTasks } from "../utils";
import TaskCard from "./TaskCard";
import TaskDialog from "../dialogs/TaskDialog";
import EditColumnDialog from "../dialogs/EditColumnDialog";
import { MAX_COLUMNS } from "../constants";

interface Props {
  column: Column;
  tasks: BoardTask[];
  boardId: number;
  totalColumns: number;
  isOverlay?: boolean;
}

export default function KanbanColumn({ column, tasks, boardId, totalColumns, isOverlay }: Props) {
  const filters = useBoardStore((s) => s.filters);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  // Filtered tasks for display
  const displayTasks = useMemo(
    () => filterTasks(tasks, filters),
    [tasks, filters]
  );

  // Droppable for column body (accepting tasks)
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `col-drop-${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  // Sortable for the column itself (column reordering)
  const {
    attributes,
    listeners,
    setNodeRef: setSortRef,
    transform,
    transition,
    isDragging: isColumnDragging,
  } = useSortable({
    id: `col-${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isColumnDragging ? 0.5 : 1,
  };

  const taskIds = displayTasks.map((t) => `task-${t.id}`);

  return (
    <>
      <div
        ref={setSortRef}
        style={style}
        className={[
          "flex w-[300px] shrink-0 flex-col rounded-2xl border border-border bg-secondary/40 transition-all duration-200",
          isOverlay ? "shadow-2xl ring-2 ring-primary/30" : "",
          isColumnDragging ? "opacity-50" : "",
        ].join(" ")}
      >
        {/* Column Header */}
        <div className="flex items-center gap-2 rounded-t-2xl border-b border-border bg-card/80 px-4 py-3 backdrop-blur-sm">
          {/* Drag handle */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab touch-none text-slate-300 transition hover:text-slate-500 active:cursor-grabbing"
            aria-label={`Drag column ${column.name}`}
            tabIndex={-1}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {/* Column name */}
          <h3 className="flex-1 truncate text-sm font-semibold text-slate-800">
            {column.name}
          </h3>

          {/* Task count */}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 tabular-nums">
            {displayTasks.length}
            {displayTasks.length !== tasks.length && (
              <span className="text-slate-400">/{tasks.length}</span>
            )}
          </span>

          {/* Edit button */}
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            aria-label={`Edit column ${column.name}`}
            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-secondary hover:text-slate-700"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* Column Body — task list */}
        <div
          ref={setDropRef}
          className={[
            "flex flex-1 flex-col gap-2.5 overflow-y-auto p-3 transition-colors",
            isOver ? "bg-primary/5" : "",
          ].join(" ")}
          style={{ minHeight: "120px", maxHeight: "calc(100vh - 320px)" }}
        >
          <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
            {displayTasks.map((task) => (
              <SortableTaskCard key={task.id} task={task} />
            ))}
          </SortableContext>

          {displayTasks.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-6 text-center">
              <p className="text-xs font-medium text-slate-400">
                {tasks.length === 0 ? "No tasks yet" : "No matching tasks"}
              </p>
            </div>
          )}
        </div>

        {/* Column Footer — add task */}
        <div className="border-t border-border p-3">
          {totalColumns >= MAX_COLUMNS ? null : null}
          <button
            type="button"
            onClick={() => setShowAddTask(true)}
            className="flex h-9 w-full items-center gap-2 rounded-xl border border-dashed border-border px-3 text-sm font-medium text-slate-500 transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            aria-label={`Add task to ${column.name}`}
          >
            <Plus className="h-4 w-4" />
            Add task
          </button>
        </div>
      </div>

      {showAddTask && (
        <TaskDialog
          mode="create"
          columnId={column.id}
          isOpen={showAddTask}
          onClose={() => setShowAddTask(false)}
        />
      )}
      {showEdit && (
        <EditColumnDialog
          columnId={column.id}
          boardId={boardId}
          currentName={column.name}
          isOpen={showEdit}
          onClose={() => setShowEdit(false)}
        />
      )}
    </>
  );
}

// ─── Sortable Task Card Wrapper ────────────────────────────────────────────────

function SortableTaskCard({ task }: { task: BoardTask }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `task-${task.id}`,
    data: { type: "task", taskId: task.id, columnId: task.columnId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div id={`board-task-${task.id}`} ref={setNodeRef} style={style} {...attributes}>
      <TaskCard
        task={task}
        isDragging={isDragging}
        dragHandleProps={listeners}
      />
    </div>
  );
}
