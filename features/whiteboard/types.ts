import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

export interface Whiteboard {
  id: string;
  name: string;
  elements: readonly ExcalidrawElement[];
  appState: Partial<Pick<AppState, "viewBackgroundColor" | "gridSize" | "gridModeEnabled" | "scrollX" | "scrollY" | "zoom">>;
  files: BinaryFiles;
  color: string;   // Hex color for the sidebar icon/indicator
  createdAt: string;
  updatedAt: string;
}

export interface IndicatorColor {
  value: string;
  label: string;
  hex: string;
  bg: string;
  dot: string;
}
