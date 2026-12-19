import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { Whiteboard, IndicatorColor } from './types';

function generateId(): string {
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
  whiteboards: Whiteboard[];
  activeWhiteboardId: string | null;
}

interface WhiteboardActions {
  createWhiteboard: (name?: string) => string;
  renameWhiteboard: (id: string, name: string) => void;
  deleteWhiteboard: (id: string) => void;
  updateWhiteboardContent: (id: string, elements: any[], appState: any, files: any) => void;
  setActiveWhiteboard: (id: string | null) => void;
}

export const useWhiteboardStore = create<WhiteboardState & WhiteboardActions>()(
  persist(
    immer((set) => ({
      whiteboards: [],
      activeWhiteboardId: null,

      createWhiteboard(name) {
        const id = generateId();
        const ts = now();
        // Pick a random indicator color
        const randomColor = INDICATOR_COLORS[Math.floor(Math.random() * INDICATOR_COLORS.length)].hex;
        
        set((state) => {
          state.whiteboards.unshift({
            id,
            name: name?.trim() || 'Untitled Board',
            elements: [],
            appState: {},
            files: {},
            color: randomColor,
            createdAt: ts,
            updatedAt: ts,
          });
          state.activeWhiteboardId = id;
        });
        return id;
      },

      renameWhiteboard(id, name) {
        set((state) => {
          const board = state.whiteboards.find((b) => b.id === id);
          if (!board) return;
          board.name = name.trim() || 'Untitled Board';
          board.updatedAt = now();
        });
      },

      deleteWhiteboard(id) {
        set((state) => {
          state.whiteboards = state.whiteboards.filter((b) => b.id !== id);
          if (state.activeWhiteboardId === id) {
            const remaining = state.whiteboards.filter((b) => b.id !== id);
            state.activeWhiteboardId = remaining.length > 0 ? remaining[0].id : null;
          }
        });
      },

      updateWhiteboardContent(id, elements, appState, files) {
        set((state) => {
          const board = state.whiteboards.find((b) => b.id === id);
          if (!board) return;
          board.elements = elements;
          
          // Save a clean, serializable version of appState (avoiding internal references if any)
          const serializedAppState: Record<string, any> = {};
          const keysToSave = ['theme', 'viewBackgroundColor', 'gridSize', 'scrollX', 'scrollY', 'zoom'];
          if (appState) {
            keysToSave.forEach((k) => {
              if (appState[k] !== undefined) {
                serializedAppState[k] = appState[k];
              }
            });
          }
          board.appState = serializedAppState;
          board.files = files || {};
          board.updatedAt = now();
        });
      },

      setActiveWhiteboard(id) {
        set((state) => {
          state.activeWhiteboardId = id;
        });
      },
    })),
    {
      name: 'mosaic-whiteboards-v1',
      skipHydration: true,
      merge: (saved, current) => ({
        ...current, whiteboards: [], activeWhiteboardId: null, ...(saved ?? {}),
      }),
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// ─── Selectors ────────────────────────────────────────────────────────────────

export function selectActiveWhiteboard(state: WhiteboardState & WhiteboardActions) {
  return state.whiteboards.find((b) => b.id === state.activeWhiteboardId) ?? null;
}
