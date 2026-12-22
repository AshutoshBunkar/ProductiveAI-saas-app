import type { ExcalidrawProps } from "@excalidraw/excalidraw/types";
import type { Whiteboard } from "./types";

type Scene = Pick<Whiteboard, "elements" | "appState" | "files">;

// Excalidraw also fires onChange for pointer and selection changes.
function fingerprint({elements, appState, files}: Scene, team: boolean) {
  return JSON.stringify([
    elements.map(e => [e.id, e.version, e.versionNonce]),
    Object.keys(files), team ? null : [appState.scrollX ?? 0, appState.scrollY ?? 0, appState.zoom?.value ?? 1],
    appState.viewBackgroundColor ?? "#ffffff", appState.gridSize ?? 20, !!appState.gridModeEnabled,
  ]);
}

export function createSceneSaver(initial: Scene, save: (scene: Scene) => void, status: (saving: boolean) => void, team = false) {
  let previous = fingerprint(initial, team);
  let pending: Scene | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function flush() {
    clearTimeout(timer);
    if (!pending) return;
    const snapshot = structuredClone(pending);
    pending = undefined;
    save(snapshot);
    status(false);
  }
  const change: NonNullable<ExcalidrawProps["onChange"]> = (elements, state, files) => {
    if (state.isLoading) return;
    const {scrollX, scrollY, zoom, viewBackgroundColor, gridSize, gridModeEnabled} = state;
    const visible = elements.filter(e => !e.isDeleted);
    const used = new Set<string>(visible.flatMap(e => e.type === "image" && e.fileId ? [e.fileId] : []));
    const scene = {
      elements: visible, appState: {scrollX, scrollY, zoom, viewBackgroundColor, gridSize, gridModeEnabled},
      files: Object.fromEntries(Object.entries(files).filter(([key]) => used.has(key))),
    };
    const next = fingerprint(scene, team);
    if (previous === next) return;
    previous = next;
    if (!pending) status(true);
    pending = scene;
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  };
  return { flush, change };
}
