import type { Priority } from "../types";

// ─── Column Defaults ──────────────────────────────────────────────────────────

export const DEFAULT_COLUMNS = ["Todo", "In Progress", "Done"] as const;

export const MAX_COLUMNS = 5;

// ─── Priority Configuration ───────────────────────────────────────────────────

export const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  low: {
    label: "Low",
    color: "text-slate-500",
    bg: "bg-slate-100",
    border: "border-slate-300",
    dot: "bg-slate-400",
  },
  medium: {
    label: "Medium",
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  high: {
    label: "High",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
  },
  urgent: {
    label: "Urgent",
    color: "text-rose-700",
    bg: "bg-rose-100",
    border: "border-rose-300",
    dot: "bg-rose-600",
  },
};

// ─── Board Color Palette ──────────────────────────────────────────────────────

export const PRIORITIES = Object.keys(PRIORITY_CONFIG) as Priority[];

export const BOARD_COLORS = [
  { label: "Indigo",  value: "#6366f1" },
  { label: "Violet",  value: "#8b5cf6" },
  { label: "Sky",     value: "#0ea5e9" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber",   value: "#f59e0b" },
  { label: "Rose",    value: "#f43f5e" },
  { label: "Orange",  value: "#f97316" },
  { label: "Teal",    value: "#14b8a6" },
  { label: "Fuchsia", value: "#d946ef" },
  { label: "Slate",   value: "#64748b" },
] as const;

// ─── Label Preset Colors ──────────────────────────────────────────────────────

export const LABEL_COLORS = [
  "#6366f1", "#8b5cf6", "#0ea5e9", "#10b981",
  "#f59e0b", "#f43f5e", "#f97316", "#14b8a6",
  "#d946ef", "#64748b", "#ec4899", "#84cc16",
] as const;

// ─── Default Labels ───────────────────────────────────────────────────────────

export const DEFAULT_LABEL_SUGGESTIONS = [
  { name: "Frontend",  color: "#0ea5e9" },
  { name: "Backend",   color: "#6366f1" },
  { name: "Bug",       color: "#f43f5e" },
  { name: "Feature",   color: "#10b981" },
  { name: "Design",    color: "#d946ef" },
  { name: "Research",  color: "#f59e0b" },
] as const;
