'use client';

import { useEffect, useLayoutEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import '@excalidraw/excalidraw/index.css';
import {
  Sparkles,
  Download,
  Check,
  RefreshCw,
  Trash2,
  FileText,
  X,
  Play
} from 'lucide-react';
import { useWhiteboardStore, selectActiveWhiteboard, useStorageError } from '../store';
import type { Whiteboard } from '../types';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { diagramRequest, diagramSchema, layoutDiagram } from '../diagram';
import { createSceneSaver } from '../sceneSaver';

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
  const board = useWhiteboardStore(selectActiveWhiteboard);
  const failed = useStorageError();
  useEffect(() => {
    if (!failed) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [failed]);
  return (
    <div className="flex h-full flex-col">
      {failed && <div role="alert" className="bg-amber-100 p-3 text-sm text-amber-950">
        Browser storage is full or blocked. Changes are in memory only. Export before leaving.
        <button className="ml-3 underline" onClick={() => useWhiteboardStore.setState({})}>Retry save</button>
      </div>}
      {board ? <BoardEditor key={board.id} activeBoard={board} failed={failed} /> :
        <div className="m-auto text-center">
          <p className="mb-4 text-sm">Sketches are saved in this browser for this workspace.</p>
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
            onClick={() => useWhiteboardStore.getState().createWhiteboard()}>Create a whiteboard</button>
        </div>}
    </div>
  );
}

function BoardEditor({activeBoard, failed}: {activeBoard: Whiteboard; failed: boolean}) {
  const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null);
  const [initialData] = useState(() => structuredClone({
    elements: activeBoard.elements, appState: activeBoard.appState, files: activeBoard.files,
  }));
  const [saving, setSaving] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [diagramType, setDiagramType] = useState("flowchart");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const [saver] = useState(() => createSceneSaver(activeBoard, scene => {
    useWhiteboardStore.getState().updateWhiteboardContent(activeBoard.id, scene);
  }, setSaving));

  useLayoutEffect(() => {
    const flush = () => saver.flush();
    const hidden = () => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", flush);
    return () => {
      request.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [saver]);

  const handleAddStickyNote = async (color: string) => {
    if (!excalidrawAPI) return;
    const { convertToExcalidrawElements, CaptureUpdateAction } = await import("@excalidraw/excalidraw");
    if (useWhiteboardStore.getState().activeWhiteboardId !== activeBoard.id) return;
    const { scrollX, scrollY, width, height, zoom } = excalidrawAPI.getAppState();
    const current = excalidrawAPI.getSceneElements();
    const shift = (current.length % 7) * 12;
    const sticky = convertToExcalidrawElements([{
      type: "rectangle", x: -scrollX + width / (2*zoom.value) - 80 + shift,
      y: -scrollY + height / (2*zoom.value) - 80 + shift,
      width: 160, height: 160, strokeColor: "#475569", fillStyle: "solid", backgroundColor: color,
      label: {text: "Double click to edit", fontFamily: 2, fontSize: 16, textAlign: "center", verticalAlign: "middle"},
    }]);
    excalidrawAPI.updateScene({ elements: [...current, ...sticky], captureUpdate: CaptureUpdateAction.IMMEDIATELY });
  };

  function closeDialog() {
    request.current?.abort();
    request.current = null;
    setIsGenerating(false);
    setIsAiModalOpen(false);
    setError("");
  }

  const handleGenerateDiagram = async () => {
    if (!aiPrompt.trim() || !excalidrawAPI || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setIsGenerating(true);
    try {
      const { convertToExcalidrawElements, getCommonBounds, CaptureUpdateAction } = await import("@excalidraw/excalidraw");
      const response = await fetch("/api/whiteboard/generate-diagram", {
        method: "POST", signal: controller.signal,
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({prompt: aiPrompt.trim(), diagramType}),
      });
      const data = await response.json();
      if (controller.signal.aborted || useWhiteboardStore.getState().activeWhiteboardId !== activeBoard.id) return;
      if (!response.ok) {
        setError(data.error || "Generation failed. Please try again.");
        return;
      }
      const diagram = diagramSchema.parse(data);
      const current = excalidrawAPI.getSceneElements();
      const [, top, right] = current.length ? getCommonBounds(current) : [0,0,-120,0];
      const {diagramType: mode} = diagramRequest.parse({prompt: aiPrompt, diagramType});
      const added = convertToExcalidrawElements(layoutDiagram(diagram, mode, right + 120, top));
      excalidrawAPI.updateScene({elements: [...current, ...added], captureUpdate: CaptureUpdateAction.IMMEDIATELY});
      excalidrawAPI.scrollToContent(added, {fitToContent: true});
      setAiPrompt("");
      setIsAiModalOpen(false);
    } catch {
      if (!controller.signal.aborted) setError("Could not load the diagram. Check your connection and retry.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setIsGenerating(false);
      }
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
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('Export failed:', err);
      alert('PNG export failed. Please try again.');
    }
  };

  // Clear Canvas Elements
  const handleClearCanvas = async () => {
    if (!excalidrawAPI || !activeBoard) return;
    if (confirm('Are you sure you want to clear this entire whiteboard canvas?')) {
      const {CaptureUpdateAction} = await import("@excalidraw/excalidraw");
      excalidrawAPI.updateScene({ elements: [], captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    }
  };


  return (
    <div className="relative flex min-h-0 flex-1 w-full flex-col overflow-hidden bg-white">
      {/* ─── Top Navbar ────────────────────────────────────────────────────────── */}
      <header className="flex flex-wrap gap-2 py-2 shrink-0 items-center justify-between border-b border-border bg-[hsl(var(--sidebar))] px-4 shadow-sm z-10">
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
        <div className="flex items-center gap-2 flex-wrap">
          {/* Save indicator */}
          <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 shadow-inner">
            {failed ? "Unsaved" : saving ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin text-primary" />
                <span className="font-sans">Saving...</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600 font-bold" />
                <span className="text-emerald-700 font-sans">Saved locally</span>
              </>
            )}
          </div>

          {/* AI Generator Trigger */}
          <button
            type="button"
            disabled={!excalidrawAPI} onClick={() => setIsAiModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 hover:-translate-y-0.5 hover:shadow-indigo-200/50"
          >
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            <span className="font-sans">AI Diagram</span>
          </button>

          {/* Export PNG */}
          <button
            type="button"
            disabled={!excalidrawAPI} onClick={handleExportPNG}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:-translate-y-0.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="font-sans">Export PNG</span>
          </button>

          {/* Clear board */}
          <button
            type="button"
            disabled={!excalidrawAPI} onClick={handleClearCanvas}
            title="Clear entire canvas"
            aria-label="Clear whiteboard"
            className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ─── Drawing Area ──────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 w-full relative z-0">
        <Excalidraw
          excalidrawAPI={setExcalidrawAPI}
          initialData={initialData}
          onChange={saver.change}
          viewModeEnabled={false}
          theme="light"
        />

        {/* ─── Miro Sticky Notes Quick Action Panel ────────────────────────────── */}
        <div className="absolute bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-md border border-slate-200 shadow-lg rounded-2xl px-4 py-2.5 flex items-center gap-3 z-10 transition hover:shadow-xl hover:bg-white select-none">
          <div className="hidden lg:flex items-center gap-1.5 border-r border-slate-200 pr-3">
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
            onClick={closeDialog}
          />

          {/* Modal Container */}
          <div role="dialog" aria-modal="true" aria-label="Generate diagram" onKeyDown={e => { if (e.key === "Escape") closeDialog(); }} className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 max-h-[90dvh] overflow-y-auto p-6 animate-dialog-in">
            {/* Close Button */}
            <button
              type="button"
              aria-label="Close"
              onClick={closeDialog}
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
                  id="ai-prompt" autoFocus maxLength={2000}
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

            {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
            <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={closeDialog}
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
