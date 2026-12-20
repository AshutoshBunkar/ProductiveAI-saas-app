"use client";

import { useMemo, useState } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal, Plus } from "lucide-react";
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
          "flex w-[min(300px,88vw)] shrink-0 flex-col rounded-[24px] border border-border bg-secondary/70 transition-colors duration-200",
          isOverlay ? "shadow-2xl ring-2 ring-primary/30" : "",
          isColumnDragging ? "opacity-50" : "",
        ].join(" ")}
      >
        {/* Column Header */}
        <div className="flex items-center gap-2 rounded-t-[24px] border-b border-border bg-card px-4 py-2">
          {/* Drag handle */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="grid h-11 w-7 place-items-center cursor-grab touch-none text-muted-foreground transition hover:text-foreground active:cursor-grabbing"
            aria-label={`Drag column ${column.name}`}
            tabIndex={-1}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {/* Column name */}
          <h3 className="flex-1 truncate text-sm font-semibold text-foreground">
            {column.name}
          </h3>

          {/* Task count */}
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
            {displayTasks.length}
            {displayTasks.length !== tasks.length && (
              <span className="text-muted-foreground">/{tasks.length}</span>
            )}
          </span>

          {/* Edit button */}
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            aria-label={`Edit column ${column.name}`}
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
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
          style={{ minHeight: "160px", maxHeight: "max(240px, calc(100dvh - 500px))" }}
        >
          <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
            {displayTasks.map((task) => (
              <SortableTaskCard key={task.id} task={task} />
            ))}
          </SortableContext>

          {displayTasks.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-6 text-center">
              <p className="text-xs font-medium text-muted-foreground">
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
            className="flex h-11 w-full items-center gap-2 rounded-full bg-card border border-dashed border-border px-3 text-sm font-medium text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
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
