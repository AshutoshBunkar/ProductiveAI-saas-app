import {
  Briefcase,
  User,
  BookOpen,
  Users,
  FolderOpen,
  Bell,
  Heart,
  DollarSign,
  Star,
  Zap,
} from "lucide-react";
import type { TaskCategory } from "../types/task";

export const TASK_CATEGORIES: TaskCategory[] = [
  {
    slug: "work",
    name: "Work",
    icon: Briefcase,
    bgClass: "bg-sky-100",
    textClass: "text-sky-700",
    borderClass: "border-sky-200",
    dotClass: "bg-sky-500",
  },
  {
    slug: "personal",
    name: "Personal",
    icon: User,
    bgClass: "bg-violet-100",
    textClass: "text-violet-700",
    borderClass: "border-violet-200",
    dotClass: "bg-violet-500",
  },
  {
    slug: "study",
    name: "Study",
    icon: BookOpen,
    bgClass: "bg-emerald-100",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  {
    slug: "meeting",
    name: "Meeting",
    icon: Users,
    bgClass: "bg-amber-100",
    textClass: "text-amber-700",
    borderClass: "border-amber-200",
    dotClass: "bg-amber-500",
  },
  {
    slug: "project",
    name: "Project",
    icon: FolderOpen,
    bgClass: "bg-orange-100",
    textClass: "text-orange-700",
    borderClass: "border-orange-200",
    dotClass: "bg-orange-500",
  },
  {
    slug: "reminder",
    name: "Reminder",
    icon: Bell,
    bgClass: "bg-rose-100",
    textClass: "text-rose-700",
    borderClass: "border-rose-200",
    dotClass: "bg-rose-500",
  },
  {
    slug: "health",
    name: "Health",
    icon: Heart,
    bgClass: "bg-cyan-100",
    textClass: "text-cyan-700",
    borderClass: "border-cyan-200",
    dotClass: "bg-cyan-500",
  },
  {
    slug: "finance",
    name: "Finance",
    icon: DollarSign,
    bgClass: "bg-fuchsia-100",
    textClass: "text-fuchsia-700",
    borderClass: "border-fuchsia-200",
    dotClass: "bg-fuchsia-500",
  },
  {
    slug: "goal",
    name: "Goal",
    icon: Star,
    bgClass: "bg-yellow-100",
    textClass: "text-yellow-700",
    borderClass: "border-yellow-200",
    dotClass: "bg-yellow-500",
  },
  {
    slug: "focus",
    name: "Focus",
    icon: Zap,
    bgClass: "bg-indigo-100",
    textClass: "text-indigo-700",
    borderClass: "border-indigo-200",
    dotClass: "bg-indigo-500",
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  TASK_CATEGORIES.map((c) => [c.slug, c])
) as Record<string, TaskCategory>;

export const DEFAULT_CATEGORY_SLUG = "work";

// ─── Priority Config ─────────────────────────────────────────────────────────

export const PRIORITY_CONFIG = {
  low: {
    label: "Low",
    bgClass: "bg-slate-100",
    textClass: "text-slate-600",
    borderClass: "border-l-slate-400",
    dotClass: "bg-slate-400",
  },
  medium: {
    label: "Medium",
    bgClass: "bg-sky-100",
    textClass: "text-sky-700",
    borderClass: "border-l-sky-500",
    dotClass: "bg-sky-500",
  },
  high: {
    label: "High",
    bgClass: "bg-amber-100",
    textClass: "text-amber-700",
    borderClass: "border-l-amber-500",
    dotClass: "bg-amber-500",
  },
  urgent: {
    label: "Urgent",
    bgClass: "bg-rose-100",
    textClass: "text-rose-700",
    borderClass: "border-l-rose-500",
    dotClass: "bg-rose-500",
  },
} as const;

// ─── Task Color Palette ───────────────────────────────────────────────────────

export const TASK_COLORS = [
  { label: "Default", value: "default", class: "bg-slate-200" },
  { label: "Sky", value: "sky", class: "bg-sky-400" },
  { label: "Violet", value: "violet", class: "bg-violet-400" },
  { label: "Emerald", value: "emerald", class: "bg-emerald-400" },
  { label: "Amber", value: "amber", class: "bg-amber-400" },
  { label: "Rose", value: "rose", class: "bg-rose-400" },
  { label: "Orange", value: "orange", class: "bg-orange-400" },
  { label: "Cyan", value: "cyan", class: "bg-cyan-400" },
  { label: "Fuchsia", value: "fuchsia", class: "bg-fuchsia-400" },
] as const;

// ─── Day / Month Labels ───────────────────────────────────────────────────────

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
