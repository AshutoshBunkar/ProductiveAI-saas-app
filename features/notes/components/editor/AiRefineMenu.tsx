'use client';

import { ActivityDots } from "@/app/components/Loading";
import { Glass } from "@/app/components/Glass";

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ChevronRight,
  MessageSquare,
  Scissors,
  Smile,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { Editor } from '@tiptap/react';

export type AiAction =
  | 'improve_grammar'
  | 'rephrase'
  | 'make_shorter'
  | 'make_longer'
  | 'simplify'
  | 'professional'
  | 'friendly'
  | 'formal';

const AI_ACTIONS: {
  id: AiAction;
  label: string;
  icon: React.ReactNode;
  description: string;
}[] = [
  {
    id: 'improve_grammar',
    label: 'Improve Grammar',
    icon: <Sparkles className="h-3.5 w-3.5" />,
    description: 'Fix grammar and spelling',
  },
  {
    id: 'rephrase',
    label: 'Rephrase',
    icon: <ArrowDownUp className="h-3.5 w-3.5" />,
    description: 'Rewrite in a different way',
  },
  {
    id: 'make_shorter',
    label: 'Make Shorter',
    icon: <Scissors className="h-3.5 w-3.5" />,
    description: 'Condense the text',
  },
  {
    id: 'make_longer',
    label: 'Make Longer',
    icon: <ChevronRight className="h-3.5 w-3.5" />,
    description: 'Expand with more detail',
  },
  {
    id: 'simplify',
    label: 'Simplify Language',
    icon: <MessageSquare className="h-3.5 w-3.5" />,
    description: 'Use simpler words',
  },
  {
    id: 'professional',
    label: 'Professional Tone',
    icon: <Wand2 className="h-3.5 w-3.5" />,
    description: 'Sound more professional',
  },
  {
    id: 'friendly',
    label: 'Friendly Tone',
    icon: <Smile className="h-3.5 w-3.5" />,
    description: 'Warm and approachable',
  },
  {
    id: 'formal',
    label: 'Formal Tone',
    icon: <Wand2 className="h-3.5 w-3.5" />,
    description: 'Formal and structured',
  },
];

interface AiRefineMenuProps {
  editor: Editor;
  onClose: () => void;
}

export function AiRefineMenu({ editor, onClose }: AiRefineMenuProps) {
  const [loading, setLoading] = useState<AiAction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), [editor]);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  async function handleAction(action: AiAction) {
    if (pending.current) return;
    const { doc, selection: { from, to } } = editor.state;
    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    if (!selectedText.trim()) return;

    const controller = new AbortController();
    pending.current = controller;
    setLoading(action);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ai-refine', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selectedText, action }),
      });

      const data = await response.json() as { result?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? `HTTP ${response.status}`);
      }

      const refined = data.result?.trim();
      if (controller.signal.aborted || editor.isDestroyed) return;
      if (editor.state.doc !== doc) {
        setErrorMsg("The note changed. Select the text again to refine it.");
        return;
      }
      if (refined) {
        editor
          .chain()
          .focus()
          .insertContentAt({ from, to }, { type: "text", text: refined })
          .run();
        onClose();
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('AI Refine error:', msg);
      setErrorMsg(msg);
    } finally {
      pending.current = null;
      setLoading(null);
    }
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="AI Refine options"
      className="w-56 glass-host editor-popup relative animate-context-in"
    >
      <Glass />
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-foreground">AI Refine</span>
      </div>

      {/* Error message */}
      {errorMsg && (
        <div className="border-b border-border bg-rose-50 px-3 py-2">
          <p className="text-xs text-rose-700 font-medium">Error</p>
          <p className="mt-0.5 text-xs text-rose-600 break-all">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="mt-1 text-xs text-rose-500 underline hover:text-rose-700"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="p-1">
        {AI_ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            role="menuitem"
            disabled={loading !== null}
            onClick={() => handleAction(action.id)}
            className={[
              'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors duration-100',
              loading === action.id
                ? 'bg-primary/10 text-primary'
                : 'hover:bg-secondary',
              loading !== null && loading !== action.id ? 'opacity-50' : '',
            ].join(' ')}
          >
            <span className="shrink-0 text-primary">
              {loading === action.id ? (
                <ActivityDots />
              ) : (
                action.icon
              )}
            </span>
            <span className="font-medium">{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
