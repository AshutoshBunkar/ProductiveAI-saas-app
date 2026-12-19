"use client";

import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type {
  Board,
  BoardTask,
  Column,
  CreateBoardPayload,
  CreateColumnPayload,
  CreateTaskPayload,
  DueDateFilter,
  FilterState,
  Label,
  Priority,
  UpdateBoardPayload,
  UpdateTaskPayload,
} from "../types";
import {
  apiCreateBoard,
  apiCreateColumn,
  apiCreateLabel,
  apiCreateTask,
  apiDeleteBoard,
  apiDeleteColumn,
  apiDeleteLabel,
  apiDeleteTask,
  apiMoveTask,
  apiReorderColumns,
  apiUpdateBoard,
  apiUpdateColumn,
  apiUpdateLabel,
  apiUpdateTask,
  fetchBoardDetail,
  fetchBoards,
  fetchLabels,
} from "../services/boardService";
import { buildPositionMap, reorderItems } from "../utils";

// ─── State Shape ──────────────────────────────────────────────────────────────

interface BoardState {
  // Data
  boards: Board[];
  columns: Record<number, Column[]>;   // keyed by boardId
  tasks: Record<number, BoardTask[]>;  // keyed by columnId
  labels: Label[];

  // UI
  activeBoardId: number | null;
  isLoadingBoards: boolean;
  isLoadingBoard: boolean;
  error: string | null;

  // Filters
  filters: FilterState;

  // Actions — Boards
  loadBoards: () => Promise<void>;
  loadBoardDetail: (boardId: number) => Promise<void>;
  setActiveBoard: (boardId: number) => void;
  createBoard: (payload: CreateBoardPayload) => Promise<void>;
  updateBoard: (boardId: number, payload: UpdateBoardPayload) => Promise<void>;
  deleteBoard: (boardId: number) => Promise<void>;

  // Actions — Columns
  createColumn: (payload: CreateColumnPayload) => Promise<string | null>;
  updateColumn: (columnId: number, name: string) => Promise<void>;
  deleteColumn: (columnId: number, boardId: number) => Promise<void>;
  reorderColumns: (boardId: number, activeId: number, overId: number) => Promise<void>;

  // Actions — Tasks
  createTask: (payload: CreateTaskPayload) => Promise<void>;
  updateTask: (taskId: number, columnId: number, payload: UpdateTaskPayload) => Promise<void>;
  deleteTask: (taskId: number, columnId: number) => Promise<void>;
  duplicateTask: (task: BoardTask) => Promise<void>;
  moveTask: (taskId: number, fromColumnId: number, toColumnId: number, newPosition: number) => Promise<void>;
  reorderTasksInColumn: (columnId: number, activeId: number, overId: number) => Promise<void>;

  // Actions — Labels
  loadLabels: () => Promise<void>;
  createLabel: (name: string, color: string) => Promise<void>;
  updateLabel: (labelId: number, name?: string, color?: string) => Promise<void>;
  deleteLabel: (labelId: number) => Promise<void>;

  // Actions — Filters
  setFilterPriority: (p: Priority | null) => void;
  toggleFilterLabel: (labelId: number) => void;
  setFilterDueDate: (f: DueDateFilter) => void;
  setSearchQuery: (q: string) => void;
  clearFilters: () => void;
}

// ─── Default Filter State ─────────────────────────────────────────────────────

const defaultFilters: FilterState = {
  priority: null,
  labelIds: [],
  dueDateFilter: null,
  searchQuery: "",
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBoardStore = create<BoardState>()(
  immer((set, get) => ({
    boards: [],
    columns: {},
    tasks: {},
    labels: [],
    activeBoardId: null,
    isLoadingBoards: false,
    isLoadingBoard: false,
    error: null,
    filters: defaultFilters,

    // ── Boards ──────────────────────────────────────────────────────────────

    loadBoards: async () => {
      set((s) => { s.isLoadingBoards = true; s.error = null; });
      try {
        const boards = await fetchBoards();
        set((s) => {
          s.boards = boards;
          const requested = Number(new URLSearchParams(window.location.search).get("board"));
          s.activeBoardId = boards.find(b => b.id === requested)?.id
            ?? boards.find(b => b.id === s.activeBoardId)?.id ?? boards[0]?.id ?? null;
          s.columns = {};
          s.tasks = {};
          s.isLoadingBoards = false;
        });
        // Load the active board detail
        const { activeBoardId } = get();
        if (activeBoardId) await get().loadBoardDetail(activeBoardId);
      } catch (e) {
        set((s) => { s.error = String(e); s.isLoadingBoards = false; });
      }
    },

    loadBoardDetail: async (boardId) => {
      set((s) => { s.isLoadingBoard = true; });
      try {
        const { board, columns } = await fetchBoardDetail(boardId);
        set((s) => {
          const item = s.boards.find(b => b.id === boardId);
          if (item) item.role = board.role;
          s.columns[boardId] = columns.map((c) => ({
            id: c.id, boardId: c.boardId, name: c.name,
            position: c.position, createdAt: c.createdAt,
          }));
          for (const col of columns) {
            s.tasks[col.id] = col.tasks;
          }
          s.isLoadingBoard = false;
        });
      } catch (e) {
        set((s) => { s.error = String(e); s.isLoadingBoard = false; });
      }
    },

    setActiveBoard: async (boardId) => {
      set((s) => { s.activeBoardId = boardId; });
      if (!get().columns[boardId]) {
        await get().loadBoardDetail(boardId);
      }
    },

    createBoard: async (payload) => {
      const { board, columns } = await apiCreateBoard(payload);
      set((s) => {
        s.boards.push({ ...board, role: "owner" });
        s.columns[board.id] = columns;
        columns.forEach((c) => { s.tasks[c.id] = []; });
        s.activeBoardId = board.id;
      });
    },

    updateBoard: async (boardId, payload) => {
      const updated = await apiUpdateBoard(boardId, payload);
      set((s) => {
        const idx = s.boards.findIndex((b) => b.id === boardId);
        if (idx !== -1) s.boards[idx] = { ...updated, role: "owner" };
      });
    },

    deleteBoard: async (boardId) => {
      await apiDeleteBoard(boardId);
      set((s) => {
        s.boards = s.boards.filter((b) => b.id !== boardId);
        delete s.columns[boardId];
        if (s.activeBoardId === boardId) {
          s.activeBoardId = s.boards[0]?.id ?? null;
        }
      });
    },

    // ── Columns ─────────────────────────────────────────────────────────────

    createColumn: async (payload) => {
      try {
        const col = await apiCreateColumn(payload);
        set((s) => {
          if (!s.columns[payload.boardId]) s.columns[payload.boardId] = [];
          s.columns[payload.boardId].push(col);
          s.tasks[col.id] = [];
        });
        return null;
      } catch (e: unknown) {
        return e instanceof Error ? e.message : String(e);
      }
    },

    updateColumn: async (columnId, name) => {
      const updated = await apiUpdateColumn(columnId, { name });
      const boardId = get().activeBoardId!;
      set((s) => {
        const cols = s.columns[boardId] ?? [];
        const idx = cols.findIndex((c) => c.id === columnId);
        if (idx !== -1) s.columns[boardId][idx].name = updated.name;
      });
    },

    deleteColumn: async (columnId, boardId) => {
      await apiDeleteColumn(columnId);
      set((s) => {
        s.columns[boardId] = (s.columns[boardId] ?? []).filter(
          (c) => c.id !== columnId
        );
        delete s.tasks[columnId];
      });
    },

    reorderColumns: async (boardId, activeId, overId) => {
      const current = get().columns[boardId] ?? [];
      const reordered = reorderItems(current, activeId, overId);
      // Optimistic update
      set((s) => { s.columns[boardId] = reordered; });
      try {
        await apiReorderColumns(buildPositionMap(reordered));
      } catch {
        // rollback
        set((s) => { s.columns[boardId] = current; });
      }
    },

    // ── Tasks ────────────────────────────────────────────────────────────────

    createTask: async (payload) => {
      const task = await apiCreateTask(payload);
      const colId = task.columnId ?? payload.columnId;
      if (colId) {
        set((s) => {
          if (!s.tasks[colId]) s.tasks[colId] = [];
          s.tasks[colId].push(task);
        });
      }
    },

    updateTask: async (taskId, columnId, payload) => {
      const updated = await apiUpdateTask(taskId, payload);
      set((s) => {
        const tasks = s.tasks[columnId] ?? [];
        const idx = tasks.findIndex((t) => t.id === taskId);
        if (idx !== -1) s.tasks[columnId][idx] = updated;
      });
    },

    deleteTask: async (taskId, columnId) => {
      // Optimistic
      const prev = get().tasks[columnId] ?? [];
      set((s) => {
        s.tasks[columnId] = (s.tasks[columnId] ?? []).filter((t) => t.id !== taskId);
      });
      try {
        await apiDeleteTask(taskId);
      } catch {
        set((s) => { s.tasks[columnId] = prev; });
      }
    },

    duplicateTask: async (task) => {
      const dup = await apiCreateTask({
        columnId: task.columnId ?? undefined,
        title: `${task.title} (copy)`,
        description: task.description ?? undefined,
        priority: task.priority,
        dueDate: task.dueDate,
        calendarSync: task.calendarSync,
        linkedNoteId: task.linkedNoteId,
        labelIds: task.labels.map((l) => l.id),
      });
      const colId = dup.columnId ?? task.columnId;
      if (colId) {
        set((s) => {
          if (!s.tasks[colId]) s.tasks[colId] = [];
          s.tasks[colId].push(dup);
        });
      }
    },

    moveTask: async (taskId, fromColumnId, toColumnId, newPosition) => {
      const fromTasks = [...(get().tasks[fromColumnId] ?? [])];
      const toTasks = [...(get().tasks[toColumnId] ?? [])];
      const task = fromTasks.find((t) => t.id === taskId);
      if (!task) return;

      // Optimistic
      set((s) => {
        s.tasks[fromColumnId] = (s.tasks[fromColumnId] ?? []).filter(
          (t) => t.id !== taskId
        );
        const moved = { ...task, columnId: toColumnId };
        const dest = [...(s.tasks[toColumnId] ?? [])];
        dest.splice(newPosition, 0, moved);
        s.tasks[toColumnId] = dest;
      });

      try {
        await apiMoveTask({ taskId, targetColumnId: toColumnId, newPosition });
      } catch {
        // rollback
        set((s) => {
          s.tasks[fromColumnId] = fromTasks;
          s.tasks[toColumnId] = toTasks;
        });
      }
    },

    reorderTasksInColumn: async (columnId, activeId, overId) => {
      const current = get().tasks[columnId] ?? [];
      const reordered = reorderItems(current, activeId, overId);
      set((s) => { s.tasks[columnId] = reordered; });
    },

    // ── Labels ───────────────────────────────────────────────────────────────

    loadLabels: async () => {
      const labels = await fetchLabels();
      set((s) => { s.labels = labels; });
    },

    createLabel: async (name, color) => {
      const label = await apiCreateLabel({ name, color });
      set((s) => { s.labels.push(label); });
    },

    updateLabel: async (labelId, name, color) => {
      const updated = await apiUpdateLabel(labelId, { name, color });
      set((s) => {
        const idx = s.labels.findIndex((l) => l.id === labelId);
        if (idx !== -1) s.labels[idx] = updated;
      });
    },

    deleteLabel: async (labelId) => {
      await apiDeleteLabel(labelId);
      set((s) => {
        s.labels = s.labels.filter((l) => l.id !== labelId);
        // Remove from all tasks
        Object.keys(s.tasks).forEach((colId) => {
          s.tasks[Number(colId)] = s.tasks[Number(colId)].map((t) => ({
            ...t,
            labels: t.labels.filter((l) => l.id !== labelId),
          }));
        });
      });
    },

    // ── Filters ──────────────────────────────────────────────────────────────

    setFilterPriority: (p) =>
      set((s) => { s.filters.priority = s.filters.priority === p ? null : p; }),

    toggleFilterLabel: (labelId) =>
      set((s) => {
        const ids = s.filters.labelIds;
        const idx = ids.indexOf(labelId);
        if (idx === -1) ids.push(labelId);
        else ids.splice(idx, 1);
      }),

    setFilterDueDate: (f) =>
      set((s) => {
        s.filters.dueDateFilter = s.filters.dueDateFilter === f ? null : f;
      }),

    setSearchQuery: (q) => set((s) => { s.filters.searchQuery = q; }),

    clearFilters: () => set((s) => { s.filters = defaultFilters; }),
  }))
);
