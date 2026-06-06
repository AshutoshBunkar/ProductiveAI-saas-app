'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import '@excalidraw/excalidraw/index.css';
import {
  Sparkles,
  Download,
  CloudLightning,
  Check,
  RefreshCw,
  Plus,
  Trash2,
  FileText,
  HelpCircle,
  X,
  Play
} from 'lucide-react';
import { useWhiteboardStore, selectActiveWhiteboard } from '../store';
import type { AIDiagramNode, AIDiagramEdge, AIDiagramResponse } from '../types';

// Dynamically import Excalidraw to prevent SSR window/document issues
const Excalidraw = dynamic(
  async () => (await import('@excalidraw/excalidraw')).Excalidraw,
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-slate-500">Loading Whiteboard Canvas...</p>
      </div>
    ),
  }
);

export default function WhiteboardCanvas() {
  const activeBoard = useWhiteboardStore(selectActiveWhiteboard);
  const updateWhiteboardContent = useWhiteboardStore((s) => s.updateWhiteboardContent);

  const [excalidrawAPI, setExcalidrawAPI] = useState<any>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [diagramType, setDiagramType] = useState('flowchart');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Track current board ID to detect when it changes
  const lastBoardIdRef = useRef<string | null>(null);

  // Debounce state saving
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load new board into scene when active board changes
  useEffect(() => {
    if (!excalidrawAPI || !activeBoard) return;

    if (lastBoardIdRef.current !== activeBoard.id) {
      lastBoardIdRef.current = activeBoard.id;
      
      // Load elements and appState from store (deep clone to prevent immer readonly errors)
      excalidrawAPI.updateScene({
        elements: JSON.parse(JSON.stringify(activeBoard.elements || [])),
        appState: {
          ...JSON.parse(JSON.stringify(activeBoard.appState || {})),
          // Maintain workspace size/resizing
          width: excalidrawAPI.getAppState().width,
          height: excalidrawAPI.getAppState().height,
        },
        files: JSON.parse(JSON.stringify(activeBoard.files || {})),
      });
    }
  }, [activeBoard?.id, excalidrawAPI]);

  // Handle canvas changes
  const handleCanvasChange = (elements: readonly any[], appState: any, files: any) => {
    if (!activeBoard) return;

    // Detect if this change is just an initial load or window resize
    // We only trigger saving if elements changed or viewport scrolled/zoomed
    setSaveStatus('saving');

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      // Deep clone to prevent Immer from freezing Excalidraw's internal in-memory objects!
      const clonedElements = JSON.parse(JSON.stringify(elements));
      const clonedFiles = files ? JSON.parse(JSON.stringify(files)) : {};

      updateWhiteboardContent(
        activeBoard.id,
        clonedElements,
        appState,
        clonedFiles
      );
      setSaveStatus('saved');
    }, 600); // Debounce save by 600ms
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Utility to fetch current viewport center in canvas coordinates
  const getCanvasCenter = () => {
    if (!excalidrawAPI) return { x: 0, y: 0 };
    const appState = excalidrawAPI.getAppState();
    const zoom = appState.zoom.value;
    const width = appState.width;
    const height = appState.height;

    // Canvas coordinates center calculation
    const centerX = -appState.scrollX + width / (2 * zoom);
    const centerY = -appState.scrollY + height / (2 * zoom);
    return { x: centerX, y: centerY };
  };

  // Add a custom Sticky Note to the canvas
  const handleAddStickyNote = async (colorHex: string, customText = 'Double click to edit') => {
    if (!excalidrawAPI || !activeBoard) return;

    const { convertToExcalidrawElements } = await import('@excalidraw/excalidraw');
    const { x, y } = getCanvasCenter();

    const groupId = `sticky_group_${Date.now()}`;
    const rectId = `sticky_rect_${Date.now()}`;
    const textId = `sticky_text_${Date.now()}`;

    const size = 140;
    
    // Pastel color borders
    const borderColors: Record<string, string> = {
      '#fef08a': '#ca8a04', // Yellow
      '#bbf7d0': '#16a34a', // Green
      '#bfdbfe': '#2563eb', // Blue
      '#fbcfe8': '#db2777', // Pink
    };
    const strokeColor = borderColors[colorHex] || '#475569';

    const stickyRect = {
      type: 'rectangle',
      id: rectId,
      x: x - size / 2,
      y: y - size / 2,
      width: size,
      height: size,
      strokeColor,
      backgroundColor: colorHex,
      fillStyle: 'solid',
      strokeWidth: 1,
      strokeStyle: 'solid',
      roughness: 1,
      opacity: 100,
      groupIds: [groupId],
      roundness: { type: 3 }, // Slightly rounded corners
    };

    const stickyText = {
      type: 'text',
      id: textId,
      x: x - (size - 20) / 2,
      y: y - (size - 40) / 2,
      width: size - 20,
      height: size - 40,
      strokeColor: '#1e293b',
      backgroundColor: 'transparent',
      fillStyle: 'solid',
      strokeWidth: 1,
      strokeStyle: 'solid',
      roughness: 1,
      opacity: 100,
      text: customText,
      fontSize: 14,
      fontFamily: 1, // Helvetica/Arial
      textAlign: 'center',
      verticalAlign: 'middle',
      groupIds: [groupId],
    };

    const excalidrawElements = convertToExcalidrawElements([stickyRect, stickyText] as any);
    
    const currentElements = excalidrawAPI.getSceneElements();
    excalidrawAPI.updateScene({
      elements: [...currentElements, ...excalidrawElements],
    });
  };

  // Generate Diagram with AI and layout elements on canvas
  const handleGenerateDiagram = async () => {
    if (!aiPrompt.trim() || !excalidrawAPI || !activeBoard) return;
    setIsGenerating(true);

    try {
      const { convertToExcalidrawElements } = await import('@excalidraw/excalidraw');
      
      const res = await fetch('/api/whiteboard/generate-diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, diagramType }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate diagram');
      }

      const diagramData: AIDiagramResponse = await res.json();
      const { nodes, edges } = diagramData;

      if (!nodes || nodes.length === 0) {
        throw new Error('AI did not return any nodes.');
      }

      // ─── Hierarchical Layered Layout Algorithm ───
      const adjList: Record<string, string[]> = {};
      const inDegree: Record<string, number> = {};

      nodes.forEach((n) => {
        adjList[n.id] = [];
        inDegree[n.id] = 0;
      });

      if (edges) {
        edges.forEach((e) => {
          if (adjList[e.from]) {
            adjList[e.from].push(e.to);
          }
          inDegree[e.to] = (inDegree[e.to] || 0) + 1;
        });
      }

      // Find roots (inDegree = 0)
      let roots = nodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
      if (roots.length === 0) {
        roots = [nodes[0].id];
      }

      // BFS to assign layers
      const layers: Record<string, number> = {};
      const queue: { id: string; depth: number }[] = [];
      const visited = new Set<string>();

      roots.forEach((r) => {
        queue.push({ id: r, depth: 0 });
        layers[r] = 0;
      });

      while (queue.length > 0) {
        const { id, depth } = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);

        const neighbors = adjList[id] || [];
        neighbors.forEach((neighborId) => {
          const nextDepth = Math.max(layers[neighborId] || 0, depth + 1);
          layers[neighborId] = nextDepth;
          queue.push({ id: neighborId, depth: nextDepth });
        });
      }

      // Assign layer 0 to any orphan nodes
      nodes.forEach((n) => {
        if (layers[n.id] === undefined) {
          layers[n.id] = 0;
        }
      });

      // Group nodes by layer
      const nodesByLayer: Record<number, string[]> = {};
      nodes.forEach((n) => {
        const l = layers[n.id];
        if (!nodesByLayer[l]) nodesByLayer[l] = [];
        nodesByLayer[l].push(n.id);
      });

      // Map node ids to computed canvas layout coordinates
      const { x: centerX, y: centerY } = getCanvasCenter();
      const nodeCoords: Record<string, { x: number; y: number; w: number; h: number }> = {};
      
      const layerSpacing = 220;
      const nodeSpacing = 250;

      // Layout nodes layer by layer
      Object.keys(nodesByLayer).forEach((layerKey) => {
        const l = parseInt(layerKey, 10);
        const nodeIds = nodesByLayer[l];
        const numNodes = nodeIds.length;

        nodeIds.forEach((id, index) => {
          const node = nodes.find((n) => n.id === id)!;
          
          let w = 170;
          let h = 75;

          if (node.type === 'circle') {
            w = 80;
            h = 80;
          } else if (node.type === 'diamond') {
            w = 105;
            h = 105;
          } else if (node.type === 'sticky') {
            w = 120;
            h = 120;
          }

          // Centered horizontal layout for nodes in the same layer
          const offsetX = (index - (numNodes - 1) / 2) * nodeSpacing;
          const nodeX = centerX + offsetX - w / 2;
          const nodeY = centerY + (l * layerSpacing) - 100; // Offset up slightly

          nodeCoords[id] = { x: nodeX, y: nodeY, w, h };
        });
      });

      // ─── Generate Excalidraw Elements JSON ───
      const generatedElementsList: any[] = [];
      const parentGroupId = `ai_diagram_${Date.now()}`;

      // Create nodes
      nodes.forEach((node) => {
        const coords = nodeCoords[node.id];
        if (!coords) return;

        const nodeGroupId = `group_${node.id}_${Date.now()}`;
        const rectId = `shape_${node.id}_${Date.now()}`;
        const textId = `text_${node.id}_${Date.now()}`;

        // Node outline/shape
        let excalidrawShape: any = {
          id: rectId,
          type: node.type === 'circle' ? 'ellipse' : node.type === 'diamond' ? 'diamond' : 'rectangle',
          x: coords.x,
          y: coords.y,
          width: coords.w,
          height: coords.h,
          strokeColor: '#334155', // Slate 700 border
          backgroundColor: node.color || '#fef08a',
          fillStyle: 'solid',
          strokeWidth: 1.5,
          roughness: 1,
          opacity: 100,
          groupIds: [nodeGroupId, parentGroupId],
        };

        if (node.type === 'rectangle') {
          excalidrawShape.roundness = { type: 3 }; // Rounded rectangle
        }

        // Center text in shape
        const textWidth = Math.min(coords.w - 16, node.label.length * 8 + 12);
        const textHeight = 20;
        const textX = coords.x + (coords.w - textWidth) / 2;
        const textY = coords.y + (coords.h - textHeight) / 2;

        const excalidrawText = {
          id: textId,
          type: 'text',
          x: textX,
          y: textY,
          width: textWidth,
          height: textHeight,
          strokeColor: '#1e293b', // Slate 900 text
          backgroundColor: 'transparent',
          roughness: 1,
          opacity: 100,
          text: node.label,
          fontSize: 13,
          fontFamily: 1, // Helvetica
          textAlign: 'center',
          verticalAlign: 'middle',
          groupIds: [nodeGroupId, parentGroupId],
        };

        generatedElementsList.push(excalidrawShape, excalidrawText);
      });

      // Create edges (Arrows)
      if (edges) {
        edges.forEach((edge) => {
          const fromCoords = nodeCoords[edge.from];
          const toCoords = nodeCoords[edge.to];
          if (!fromCoords || !toCoords) return;

          // Connect bottom-center of parent to top-center of child
          const startX = fromCoords.x + fromCoords.w / 2;
          const startY = fromCoords.y + fromCoords.h;
          const endX = toCoords.x + toCoords.w / 2;
          const endY = toCoords.y;

          const arrowId = `arrow_${edge.from}_to_${edge.to}_${Date.now()}`;
          const arrowElement = {
            id: arrowId,
            type: 'arrow',
            x: startX,
            y: startY,
            width: Math.abs(endX - startX),
            height: Math.abs(endY - startY),
            strokeColor: '#64748b', // Slate 500 arrow
            strokeWidth: 2,
            roughness: 1,
            opacity: 100,
            points: [[0, 0], [endX - startX, endY - startY]],
            groupIds: [parentGroupId],
          };

          generatedElementsList.push(arrowElement);

          // Optional Edge labels (Yes/No descriptions)
          if (edge.label) {
            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            const edgeTextId = `label_${arrowId}_${Date.now()}`;
            
            const edgeTextWidth = edge.label.length * 7;
            const edgeTextElement = {
              id: edgeTextId,
              type: 'text',
              x: midX - edgeTextWidth / 2,
              y: midY - 8,
              width: edgeTextWidth,
              height: 16,
              strokeColor: '#475569',
              backgroundColor: 'transparent',
              roughness: 1,
              opacity: 100,
              text: edge.label,
              fontSize: 11,
              fontFamily: 1,
              textAlign: 'center',
              verticalAlign: 'middle',
              groupIds: [parentGroupId],
            };
            generatedElementsList.push(edgeTextElement);
          }
        });
      }

      const elements = convertToExcalidrawElements(generatedElementsList);
      
      // Merge with existing elements
      const currentElements = excalidrawAPI.getSceneElements();
      excalidrawAPI.updateScene({
        elements: [...currentElements, ...elements],
      });

      // Clear states & close modal
      setAiPrompt('');
      setIsAiModalOpen(false);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Could not generate diagram. Check console.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Export board to PNG
  const handleExportPNG = async () => {
    if (!excalidrawAPI || !activeBoard) return;

    try {
      const { exportToBlob } = await import('@excalidraw/excalidraw');
      
      const elements = excalidrawAPI.getSceneElements();
      if (!elements || elements.length === 0) {
        alert('Cannot export an empty board. Draw something first!');
        return;
      }

      const blob = await exportToBlob({
        elements,
        appState: {
          ...excalidrawAPI.getAppState(),
          exportBackground: true,
          viewBackgroundColor: '#ffffff',
        },
        files: excalidrawAPI.getFiles() || {},
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${activeBoard.name.toLowerCase().replace(/\s+/g, '_')}_export.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
      alert('PNG export failed. Please try again.');
    }
  };

  // Clear Canvas Elements
  const handleClearCanvas = () => {
    if (!excalidrawAPI || !activeBoard) return;
    if (confirm('Are you sure you want to clear this entire whiteboard canvas?')) {
      excalidrawAPI.updateScene({ elements: [] });
    }
  };

  if (!activeBoard) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50 gap-4 text-center p-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-orange-100 text-orange-600 shadow-md">
          <FileText className="h-8 w-8" />
        </div>
        <div className="max-w-xs">
          <h3 className="text-lg font-bold text-slate-800 font-sans">No active whiteboard</h3>
          <p className="mt-1.5 text-sm text-muted-foreground font-sans">
            Select a whiteboard from the sidebar or click the new board button to begin drawing.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-white">
      {/* ─── Top Navbar ────────────────────────────────────────────────────────── */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-[hsl(var(--sidebar))] px-4 shadow-sm z-10">
        {/* Left: Active board details */}
        <div className="flex items-center gap-2 min-w-0">
          <span
            style={{ backgroundColor: activeBoard.color }}
            className="h-3.5 w-3.5 rounded-full shadow-sm shrink-0"
          />
          <h1 className="truncate text-base font-bold text-slate-800 font-sans">
            {activeBoard.name}
          </h1>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          {/* Save indicator */}
          <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 shadow-inner">
            {saveStatus === 'saving' ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin text-primary" />
                <span className="font-sans">Saving...</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600 font-bold" />
                <span className="text-emerald-700 font-sans">Saved</span>
              </>
            )}
          </div>

          {/* AI Generator Trigger */}
          <button
            type="button"
            onClick={() => setIsAiModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 hover:-translate-y-0.5 hover:shadow-indigo-200/50"
          >
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            <span className="font-sans">AI Diagram</span>
          </button>

          {/* Export PNG */}
          <button
            type="button"
            onClick={handleExportPNG}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:-translate-y-0.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="font-sans">Export PNG</span>
          </button>

          {/* Clear board */}
          <button
            type="button"
            onClick={handleClearCanvas}
            title="Clear entire canvas"
            aria-label="Clear whiteboard"
            className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ─── Drawing Area ──────────────────────────────────────────────────────── */}
      <div className="flex-1 w-full relative z-0">
        <Excalidraw
          excalidrawAPI={setExcalidrawAPI}
          onChange={handleCanvasChange}
          viewModeEnabled={false}
          theme="light"
        />

        {/* ─── Miro Sticky Notes Quick Action Panel ────────────────────────────── */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-md border border-slate-200 shadow-lg rounded-2xl px-4 py-2.5 flex items-center gap-3 z-10 transition hover:shadow-xl hover:bg-white select-none">
          <div className="flex items-center gap-1.5 border-r border-slate-200 pr-3">
            <FileText className="h-4 w-4 text-orange-600 shrink-0" />
            <span className="text-xs font-bold text-slate-600 font-sans tracking-wide">Sticky Notes</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Yellow sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#fef08a')}
              title="Add Yellow Sticky Note"
              className="h-7 w-7 rounded-lg bg-yellow-200 border border-yellow-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Green sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#bbf7d0')}
              title="Add Green Sticky Note"
              className="h-7 w-7 rounded-lg bg-emerald-200 border border-emerald-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Blue sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#bfdbfe')}
              title="Add Blue Sticky Note"
              className="h-7 w-7 rounded-lg bg-blue-200 border border-blue-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Pink sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#fbcfe8')}
              title="Add Pink Sticky Note"
              className="h-7 w-7 rounded-lg bg-pink-200 border border-pink-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
          </div>
        </div>
      </div>

      {/* ─── AI Diagram Generator Dialog Modal ─────────────────────────────────── */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          {/* Modal Backdrop closer */}
          <button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 cursor-default"
            onClick={() => !isGenerating && setIsAiModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden p-6 animate-dialog-in">
            {/* Close Button */}
            <button
              type="button"
              aria-label="Close"
              onClick={() => setIsAiModalOpen(false)}
              disabled={isGenerating}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-800 font-sans">AI Diagram Generator</h3>
                <p className="text-xs text-muted-foreground font-sans">Generate visual flows using Gemini AI</p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {/* Prompt textarea */}
              <div className="space-y-1.5">
                <label htmlFor="ai-prompt" className="text-xs font-bold text-slate-600 font-sans uppercase tracking-wider">
                  Describe your diagram
                </label>
                <textarea
                  id="ai-prompt"
                  rows={4}
                  placeholder="E.g., A system architecture diagram for an e-commerce checkout flow with microservices..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={isGenerating}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              {/* Diagram Type selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 font-sans uppercase tracking-wider">
                  Diagram Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'flowchart', lbl: 'Flowchart' },
                    { val: 'mindmap', lbl: 'Mind Map' },
                    { val: 'architecture', lbl: 'Architecture' },
                    { val: 'process', lbl: 'Process Flow' },
                  ].map((t) => (
                    <button
                      key={t.val}
                      type="button"
                      onClick={() => setDiagramType(t.val)}
                      disabled={isGenerating}
                      className={[
                        'flex h-10 items-center justify-center rounded-xl border text-xs font-semibold px-2 transition font-sans',
                        diagramType === t.val
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-600/10'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                      ].join(' ')}
                    >
                      {t.lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                disabled={isGenerating}
                className="h-10 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-500 hover:bg-slate-50 transition font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateDiagram}
                disabled={isGenerating || !aiPrompt.trim()}
                className="h-10 px-4 rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50 transition flex items-center gap-2 font-sans"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-white" />
                    Generate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
