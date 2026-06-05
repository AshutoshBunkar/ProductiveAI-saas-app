export interface Whiteboard {
  id: string;
  name: string;
  elements: any[]; // Holds Excalidraw's canvas elements list
  appState: any;   // Holds Excalidraw's canvas settings (zoom, pan state, etc.)
  files: any;      // Holds Excalidraw's uploaded images map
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

export interface AIDiagramNode {
  id: string;
  label: string;
  type: 'rectangle' | 'circle' | 'diamond' | 'sticky';
  color: string;
  description?: string;
}

export interface AIDiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface AIDiagramResponse {
  title: string;
  nodes: AIDiagramNode[];
  edges: AIDiagramEdge[];
}
