'use client';

import { LiquidLoader, ActivityDots } from "@/app/components/Loading";
import { useEditorTheme } from "@/app/components/EditorTheme";
import { Glass } from "@/app/components/Glass";

import { useEffect, useLayoutEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import '@excalidraw/excalidraw/index.css';
import {
  Sparkles,
  Download,
  Check,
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
    loading: () => <LiquidLoader label="Preparing the canvas" />,
  }
);

export default function WhiteboardCanvas({ status }: { status: string }) {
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
      {board ? <BoardEditor key={board.id} status={status} activeBoard={board} failed={failed} /> :
        <div className="m-auto max-w-md p-5 text-center">
          <h1 className="workspace-heading mb-2">Whiteboard</h1>
          <p className="mb-1 text-sm">Sketch a flow, connect ideas or map out a project.</p>
          <p className="mb-4 text-sm">{status === "Saved locally" ? "Personal sketches are saved in this browser." : "Workspace sketches are shared with your team."}</p>
          <button className="min-h-11 rounded-full bg-primary px-4 py-2 text-primary-foreground"
            onClick={() => useWhiteboardStore.getState().createWhiteboard()}>Create a whiteboard</button>
        </div>}
    </div>
  );
}

function BoardEditor({activeBoard, failed, status}: {status: string; activeBoard: Whiteboard; failed: boolean}) {
  const theme = useEditorTheme();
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
  }, setSaving, status !== "Saved locally"));

  useLayoutEffect(() => {
    const flush = () => saver.flush();
    const hidden = () => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", flush);
    window.addEventListener("flush-whiteboard", flush);
    return () => {
      request.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("flush-whiteboard", flush);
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
    <div className="relative flex min-h-0 flex-1 w-full flex-col overflow-hidden bg-card">
      {/* ─── Top Navbar ────────────────────────────────────────────────────────── */}
      <header className="editor-banner flex flex-wrap shrink-0 items-center justify-between gap-2 p-3">
        {/* Left: Active board details */}
        <div className="flex items-center gap-2 min-w-0">
          <span
            style={{ backgroundColor: activeBoard.color }}
            className="h-3.5 w-3.5 rounded-full shadow-sm shrink-0"
          />
          <h1 title={activeBoard.name} className="truncate workspace-title">
            {activeBoard.name}
          </h1>
        </div>

        {/* Right: Actions */}
        <div className="glass-host canvas-actions relative flex items-center justify-evenly gap-1 flex-wrap rounded-[26px] p-1">
          <Glass />
          {/* Save indicator */}
          <div className="canvas-status flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground shadow-inner">
            {failed ? "Unsaved" : saving ? (
              <>
                <ActivityDots />
                <span className="font-sans">Saving…</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600 font-bold" />
                <span className="text-primary font-sans">{status}</span>
              </>
            )}
          </div>

          {/* AI Generator Trigger */}
          <button
            type="button"
            disabled={!excalidrawAPI} onClick={() => setIsAiModalOpen(true)}
            className="canvas-action bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Sparkles className="h-3.5 w-3.5 " />
            <span className="font-sans">AI Diagram</span>
          </button>

          {/* Export PNG */}
          <button
            type="button"
            disabled={!excalidrawAPI} onClick={handleExportPNG}
            className="canvas-action hover:bg-card"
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
            className="canvas-action text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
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
          theme={theme}
        />

        {/* ─── Miro Sticky Notes Quick Action Panel ────────────────────────────── */}
        <div className="glass-host sticky-dock absolute bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 rounded-full p-2 flex items-center gap-3 z-10 select-none">
          <Glass />
          <div className="hidden xl:flex items-center gap-1.5 border-r border-border pr-3">
            <FileText className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-bold text-muted-foreground font-sans tracking-wide">Sticky Notes</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Yellow sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#fef08a')}
              title="Add Yellow Sticky Note"
              className="size-9 rounded-full bg-yellow-200 border border-yellow-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Green sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#bbf7d0')}
              title="Add Green Sticky Note"
              className="size-9 rounded-full bg-emerald-200 border border-emerald-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Blue sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#bfdbfe')}
              title="Add Blue Sticky Note"
              className="size-9 rounded-full bg-blue-200 border border-blue-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
            />
            {/* Pink sticky button */}
            <button
              type="button"
              onClick={() => handleAddStickyNote('#fbcfe8')}
              title="Add Pink Sticky Note"
              className="size-9 rounded-full bg-pink-200 border border-pink-300 shadow-sm transition-transform hover:scale-110 hover:-translate-y-0.5 active:scale-95"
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
          <div role="dialog" aria-modal="true" aria-label="Generate diagram" onKeyDown={e => { if (e.key === "Escape") closeDialog(); }} className="relative w-full max-w-md bg-card rounded-[28px] shadow-xl border border-border max-h-[90dvh] overflow-y-auto p-6 animate-dialog-in">
            {/* Close Button */}
            <button
              type="button"
              aria-label="Close"
              onClick={closeDialog}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-50"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="flex items-center gap-2.5 pb-4 border-b border-border">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                <Sparkles className="h-5 w-5 " />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground font-sans">AI Diagram Generator</h3>
                <p className="text-xs text-muted-foreground font-sans">Generate visual flows using Gemini AI</p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {/* Prompt textarea */}
              <div className="space-y-1.5">
                <label htmlFor="ai-prompt" className="text-xs font-bold text-muted-foreground font-sans uppercase tracking-wider">
                  Describe your diagram
                </label>
                <textarea
                  id="ai-prompt" autoFocus maxLength={2000}
                  rows={4}
                  placeholder="E.g., A system architecture diagram for an e-commerce checkout flow with microservices..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={isGenerating}
                  className="w-full rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-card transition"
                />
              </div>

              {/* Diagram Type selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground font-sans uppercase tracking-wider">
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
                          ? 'border-ring bg-accent/70 text-primary ring-2 ring-ring/10'
                          : 'border-border bg-card text-muted-foreground hover:bg-secondary',
                      ].join(' ')}
                    >
                      {t.lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
            <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-border">
              <button
                type="button"
                onClick={closeDialog}
                className="min-h-11 px-4 rounded-full border border-border text-sm font-semibold text-muted-foreground hover:bg-secondary transition font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateDiagram}
                disabled={isGenerating || !aiPrompt.trim()}
                className="min-h-11 px-4 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 disabled:opacity-50 transition flex items-center gap-2 font-sans"
              >
                {isGenerating ? (
                  <>
                    <ActivityDots />
                    Generating…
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
