import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';
import type { Whiteboard, IndicatorColor } from './types';

export function generateId(): string {
  return `board_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

export const INDICATOR_COLORS: IndicatorColor[] = [
  { value: 'indigo',  label: 'Indigo',  hex: '#6366f1', bg: 'bg-indigo-50',     dot: 'bg-indigo-500' },
  { value: 'emerald', label: 'Emerald', hex: '#10b981', bg: 'bg-emerald-50',    dot: 'bg-emerald-500' },
  { value: 'rose',    label: 'Rose',    hex: '#f43f5e', bg: 'bg-rose-50',       dot: 'bg-rose-500' },
  { value: 'amber',   label: 'Amber',   hex: '#f59e0b', bg: 'bg-amber-50',      dot: 'bg-amber-500' },
  { value: 'sky',     label: 'Sky',     hex: '#0ea5e9', bg: 'bg-sky-50',        dot: 'bg-sky-500' },
  { value: 'orange',  label: 'Orange',  hex: '#f97316', bg: 'bg-orange-50',     dot: 'bg-orange-500' },
];

interface WhiteboardState {
  revisions: Record<string, number>;
  pending: Record<string, boolean>;
  whiteboards: Whiteboard[];
  activeWhiteboardId: string | null;
}

interface WhiteboardActions {
  createWhiteboard: (name?: string) => string;
  renameWhiteboard: (id: string, name: string) => void;
  deleteWhiteboard: (id: string) => void;
  updateWhiteboardContent: (id: string, scene: Pick<Whiteboard, 'elements' | 'appState' | 'files'>) => void;
  setActiveWhiteboard: (id: string | null) => void;
}

// Keep the warning outside the persisted store so a failed write cannot trigger a write loop.
export const useStorageError = create<boolean>(() => false);
const storage: StateStorage = {
  getItem: name => localStorage.getItem(name),
  removeItem: name => localStorage.removeItem(name),
  setItem(name, value) {
    try {
      localStorage.setItem(name, value);
      useStorageError.setState(false);
    } catch {
      useStorageError.setState(true);
    }
  },
};

export const useWhiteboardStore = create<WhiteboardState & WhiteboardActions>()(
  persist(
    (set, get) => ({
      whiteboards: [], revisions: {}, pending: {},
      activeWhiteboardId: null,
      createWhiteboard(name) {
        const id = generateId();
        const ts = now();
        const board: Whiteboard = {
          id, name: name?.trim() || 'Untitled Board', elements: [], appState: {}, files: {},
          color: INDICATOR_COLORS[get().whiteboards.length % INDICATOR_COLORS.length].hex,
          createdAt: ts, updatedAt: ts,
        };
        set(state => ({ pending: { ...state.pending, [id]: true }, whiteboards: [board, ...state.whiteboards], activeWhiteboardId: id }));
        return id;
      },
      renameWhiteboard(id, name) {
        set(state => ({ pending: { ...state.pending, [id]: true }, whiteboards: state.whiteboards.map(board => board.id === id
          ? { ...board, name: name.trim() || 'Untitled Board', updatedAt: now() } : board) }));
      },
      deleteWhiteboard(id) {
        const whiteboards = get().whiteboards.filter(board => board.id !== id);
        set({ pending: { ...get().pending, [id]: true }, whiteboards, activeWhiteboardId: get().activeWhiteboardId === id
          ? whiteboards[0]?.id ?? null : get().activeWhiteboardId });
      },
      updateWhiteboardContent(id, scene) {
        if (!get().whiteboards.some(board => board.id === id)) return;
        set(state => ({ pending: { ...state.pending, [id]: true }, whiteboards: state.whiteboards.map(board => board.id === id
          ? { ...board, ...scene, updatedAt: now() } : board) }));
      },
      setActiveWhiteboard(id) {
        if (id !== get().activeWhiteboardId) set({ activeWhiteboardId: id });
      },
    }),
    {
      name: 'mosaic-whiteboards-v1',
      skipHydration: true,
      merge(saved, current) {
        const data = saved as WhiteboardState | undefined;
        const whiteboards = data?.whiteboards ?? [];
        if (!Array.isArray(whiteboards) || whiteboards.some(board =>
          !board || typeof board.id !== "string" || typeof board.name !== "string" ||
          !Array.isArray(board.elements) || !Number.isFinite(Date.parse(board.updatedAt)))) {
          throw new Error("Invalid whiteboard storage");
        }
        const activeWhiteboardId = whiteboards.find(b => b.id === data?.activeWhiteboardId)?.id
          ?? whiteboards[0]?.id ?? null;
        useStorageError.setState(false);
        return { ...current, whiteboards, activeWhiteboardId,
          revisions: data?.revisions ?? {}, pending: data?.pending ?? {} };
      },
      storage: createJSONStorage(() => storage),
    }
  )
);

export function selectActiveWhiteboard(state: WhiteboardState) {
  return state.whiteboards.find(b => b.id === state.activeWhiteboardId) ?? null;
}
