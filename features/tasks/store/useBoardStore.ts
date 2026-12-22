"use client";

import { moveRows } from "@/features/tasks/taskRules";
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

let detailRequest = 0;
let revision = 0;
function notifySaved(boardId: number | null) {
  revision++;
  if (boardId) window.dispatchEvent(new CustomEvent("zspace-board-saved", {detail: boardId}));
}

interface BoardState {
  // Data
  boards: Board[];
  columns: Record<number, Column[]>;   // keyed by boardId
  tasks: Record<number, BoardTask[]>;  // keyed by columnId
  labels: Label[];

  // UI
  activeBoardId: number | null;
  isMoving: boolean;
  isLoadingBoards: boolean;
  isLoadingBoard: boolean;
  error: string | null;

  // Filters
  filters: FilterState;

  // Actions — Boards
  loadBoards: () => Promise<void>;
  loadBoardDetail: (boardId: number, quiet?: boolean) => Promise<void>;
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
    isMoving: false,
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
          const nextId = boards.find(b => b.id === requested)?.id
            ?? boards.find(b => b.id === s.activeBoardId)?.id ?? boards[0]?.id ?? null;
          if (nextId !== s.activeBoardId) s.filters = defaultFilters;
          s.activeBoardId = nextId;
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

    loadBoardDetail: async (boardId, quiet = false) => {
      const request = ++detailRequest;
      const started = revision;
      if (!quiet) set((s) => { s.isLoadingBoard = true; });
      try {
        const { board, columns } = await fetchBoardDetail(boardId);
        if (request !== detailRequest || get().activeBoardId !== boardId) return;
        if (quiet && (get().isMoving || started !== revision)) return;
        set((s) => {
          const item = s.boards.find(b => b.id === boardId);
          if (item) { item.role = board.role; item.name = board.name; item.color = board.color; }
          for (const old of s.columns[boardId] ?? []) {
            if (!columns.some(col => col.id === old.id)) delete s.tasks[old.id];
          }
          if (s.error === "Live refresh failed. Retrying automatically.") s.error = null;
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
        if (request !== detailRequest || get().activeBoardId !== boardId) return;
        const lostAccess = e instanceof Error && "status" in e && [401,403,404].includes(Number(e.status));
        if (quiet && !lostAccess) {
          set({error:"Live refresh failed. Retrying automatically."});
          return;
        }
        set((s) => {
          for (const old of s.columns[boardId] ?? []) delete s.tasks[old.id];
          s.error = lostAccess ? "This board is no longer available to you." : String(e);
          s.isLoadingBoard = false;
          delete s.columns[boardId];
          const board = s.boards.find(item => item.id === boardId);
          if (board) delete board.role;
          if (lostAccess) {
            s.boards = s.boards.filter(item => item.id !== boardId);
            s.activeBoardId = null;
          }
        });
      }
    },

    setActiveBoard: async (boardId) => {
      if (get().activeBoardId === boardId && get().isLoadingBoard) return;
      set((s) => {
        if (s.activeBoardId !== boardId) s.filters = defaultFilters;
        s.activeBoardId = boardId;
        s.error = null;
      });
      await get().loadBoardDetail(boardId);
    },

    createBoard: async (payload) => {
      const { board, columns } = await apiCreateBoard(payload);
      set((s) => {
        s.boards.push({ ...board, role: "owner" });
        s.columns[board.id] = columns;
        columns.forEach((c) => { s.tasks[c.id] = []; });
        s.activeBoardId = board.id;
        s.filters = defaultFilters;
        s.isLoadingBoard = false;
      });
    },

    updateBoard: async (boardId, payload) => {
      const changedBoard = get().activeBoardId;
      const updated = await apiUpdateBoard(boardId, payload);
      notifySaved(changedBoard);
      set((s) => {
        const idx = s.boards.findIndex((b) => b.id === boardId);
        if (idx !== -1) s.boards[idx] = { ...updated, role: "owner" };
      });
    },

    deleteBoard: async (boardId) => {
      await apiDeleteBoard(boardId);
      const wasActive = get().activeBoardId === boardId;
      notifySaved(boardId);
      set((s) => {
        s.boards = s.boards.filter((b) => b.id !== boardId);
        for (const col of s.columns[boardId] ?? []) delete s.tasks[col.id];
        delete s.columns[boardId];
        if (s.activeBoardId === boardId) {
          s.activeBoardId = s.boards[0]?.id ?? null;
          s.filters = defaultFilters;
          s.isLoadingBoard = false;
        }
      });
      if (wasActive && get().activeBoardId) await get().loadBoardDetail(get().activeBoardId!);
    },

    // ── Columns ─────────────────────────────────────────────────────────────

    createColumn: async (payload) => {
      try {
        const changedBoard = get().activeBoardId;
        const col = await apiCreateColumn(payload);
        notifySaved(changedBoard);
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
      const boardId = get().activeBoardId!;
      const changedBoard = get().activeBoardId;
      const updated = await apiUpdateColumn(columnId, { name });
      notifySaved(changedBoard);
      set((s) => {
        const cols = s.columns[boardId] ?? [];
        const idx = cols.findIndex((c) => c.id === columnId);
        if (idx !== -1) s.columns[boardId][idx].name = updated.name;
      });
    },

    deleteColumn: async (columnId, boardId) => {
      const changedBoard = get().activeBoardId;
      await apiDeleteColumn(columnId);
      notifySaved(changedBoard);
      set((s) => {
        s.columns[boardId] = (s.columns[boardId] ?? []).filter(
          (c) => c.id !== columnId
        );
        delete s.tasks[columnId];
      });
    },

    reorderColumns: async (boardId, activeId, overId) => {
      const current = get().columns[boardId] ?? [];
      const reordered = reorderItems(current, activeId, overId).map((col, position) => ({ ...col, position }));
      // Optimistic update
      set((s) => { s.columns[boardId] = reordered; });
      try {
        const changedBoard = get().activeBoardId;
        await apiReorderColumns(buildPositionMap(reordered));
        notifySaved(changedBoard);
      } catch {
        // rollback
        set((s) => { s.columns[boardId] = current; s.error = "Column order could not be saved."; });
      }
    },

    // ── Tasks ────────────────────────────────────────────────────────────────

    createTask: async (payload) => {
      const changedBoard = get().activeBoardId;
      const task = await apiCreateTask(payload);
      notifySaved(changedBoard);
      const colId = task.columnId ?? payload.columnId;
      if (colId) {
        set((s) => {
          if (!s.tasks[colId]) s.tasks[colId] = [];
          s.tasks[colId].push(task);
        });
      }
    },

    updateTask: async (taskId, columnId, payload) => {
      const changedBoard = get().activeBoardId;
      const updated = await apiUpdateTask(taskId, payload);
      notifySaved(changedBoard);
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
        const changedBoard = get().activeBoardId;
        await apiDeleteTask(taskId);
        notifySaved(changedBoard);
      } catch {
        set((s) => { s.tasks[columnId] = prev; s.error = "This task could not be deleted."; });
      }
    },

    duplicateTask: async (task) => {
      const changedBoard = get().activeBoardId;
      const dup = await apiCreateTask({
        columnId: task.columnId ?? undefined,
        title: `${task.title} (copy)`,
        description: task.description ?? undefined,
        priority: task.priority,
        dueDate: task.dueDate,
        scheduledDate: task.scheduledDate,
        calendarSync: task.calendarSync,
        linkedNoteId: task.linkedNoteId,
        labelIds: task.labels.map((l) => l.id),
      });
      notifySaved(changedBoard);
      const colId = dup.columnId ?? task.columnId;
      if (colId) {
        set((s) => {
          if (!s.tasks[colId]) s.tasks[colId] = [];
          s.tasks[colId].push(dup);
        });
      }
    },

    moveTask: async (taskId, fromColumnId, toColumnId, newPosition) => {
      const { activeBoardId, tasks, columns } = get();
      if (!activeBoardId || get().isMoving) return;
      const target = columns[activeBoardId]?.find(col => col.id === toColumnId);
      const from = tasks[fromColumnId] ?? [];
      const to = tasks[toColumnId] ?? [];
      if (!target || !from.some(row => row.id === taskId)) return;
      const rows = moveRows(fromColumnId === toColumnId ? from : [...from, ...to], taskId, target, newPosition);
      set(s => {
        s.isMoving = true;
        s.error = null;
        s.tasks[fromColumnId] = rows.filter(row => row.columnId === fromColumnId);
        s.tasks[toColumnId] = rows.filter(row => row.columnId === toColumnId);
      });
      try {
        const changedBoard = get().activeBoardId;
        await apiMoveTask({ taskId, targetColumnId: toColumnId, newPosition });
        notifySaved(changedBoard);
      } catch {
        set(s => {
          s.tasks[fromColumnId] = from;
          s.tasks[toColumnId] = to;
          s.error = "Could not save the move. Please try again.";
        });
      } finally {
        set({ isMoving: false });
      }
    },

    reorderTasksInColumn: async (columnId, activeId, overId) => {
      const index = get().tasks[columnId]?.findIndex(row => row.id === overId);
      if (index >= 0) await get().moveTask(activeId, columnId, columnId, index);
    },

    // Labels ───────────────────────────────────────────────────────────────

    loadLabels: async () => {
      const labels = await fetchLabels();
      set((s) => {
        s.labels = labels;
        s.filters.labelIds = s.filters.labelIds.filter(id => labels.some(label => label.id === id));
      });
    },

    createLabel: async (name, color) => {
      const changedBoard = get().activeBoardId;
      const label = await apiCreateLabel({ name, color });
      notifySaved(changedBoard);
      set((s) => { s.labels.push(label); });
    },

    updateLabel: async (labelId, name, color) => {
      const changedBoard = get().activeBoardId;
      const updated = await apiUpdateLabel(labelId, { name, color });
      notifySaved(changedBoard);
      set((s) => {
        const idx = s.labels.findIndex((l) => l.id === labelId);
        if (idx !== -1) s.labels[idx] = updated;
        for (const tasks of Object.values(s.tasks)) {
          for (const task of tasks) {
            const index = task.labels.findIndex(label => label.id === labelId);
            if (index !== -1) task.labels[index] = updated;
          }
        }
      });
    },

    deleteLabel: async (labelId) => {
      const changedBoard = get().activeBoardId;
      await apiDeleteLabel(labelId);
      notifySaved(changedBoard);
      set((s) => {
        s.labels = s.labels.filter((l) => l.id !== labelId);
        s.filters.labelIds = s.filters.labelIds.filter(id => id !== labelId);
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
