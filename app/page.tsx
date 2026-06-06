"use client";

import { useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Bell,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Lightbulb,
  Menu,
  PenTool,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  iconClass: string;
  active?: boolean;
};

type OverviewCard = {
  title: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  iconClass: string;
  progress: number;
  progressClass: string;
};

type ActivityItem = {
  title: string;
  meta: string;
  icon: LucideIcon;
  iconClass: string;
};

const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    iconClass: "bg-sky-100 text-sky-600 ring-sky-200/80",
    active: true,
  },
  {
    label: "AI Assistant",
    icon: Bot,
    iconClass: "bg-violet-100 text-violet-600 ring-violet-200/80",
  },
  {
    label: "Calendar",
    icon: CalendarDays,
    iconClass: "bg-amber-100 text-amber-700 ring-amber-200/80",
  },
  {
    label: "Tasks / Kanban",
    icon: ClipboardList,
    iconClass: "bg-emerald-100 text-emerald-700 ring-emerald-200/80",
  },
  {
    label: "Notes",
    icon: FileText,
    iconClass: "bg-rose-100 text-rose-600 ring-rose-200/80",
  },
  {
    label: "Whiteboard",
    icon: PenTool,
    iconClass: "bg-orange-100 text-orange-700 ring-orange-200/80",
  },
  {
    label: "Page Spaces",
    icon: FolderOpen,
    iconClass: "bg-cyan-100 text-cyan-700 ring-cyan-200/80",
  },
  {
    label: "AI Template Builder",
    icon: Sparkles,
    iconClass: "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200/80",
  },
  {
    label: "Settings",
    icon: Settings,
    iconClass: "bg-slate-100 text-slate-600 ring-slate-200/80",
  },
];

const overviewCards: OverviewCard[] = [
  {
    title: "Tasks overview",
    value: "18",
    detail: "6 due this week",
    icon: ClipboardList,
    iconClass: "bg-emerald-100 text-emerald-700",
    progress: 68,
    progressClass: "bg-emerald-500",
  },
  {
    title: "Notes overview",
    value: "42",
    detail: "9 updated recently",
    icon: FileText,
    iconClass: "bg-rose-100 text-rose-600",
    progress: 52,
    progressClass: "bg-rose-500",
  },
  {
    title: "Whiteboards overview",
    value: "7",
    detail: "3 active sessions",
    icon: PenTool,
    iconClass: "bg-orange-100 text-orange-700",
    progress: 74,
    progressClass: "bg-orange-500",
  },
];

const activityItems: ActivityItem[] = [
  {
    title: "Sprint planning board refreshed",
    meta: "Mia added 12 sticky notes",
    icon: PenTool,
    iconClass: "bg-orange-100 text-orange-700",
  },
  {
    title: "Product OS notes summarized",
    meta: "AI created a concise brief",
    icon: Bot,
    iconClass: "bg-violet-100 text-violet-600",
  },
  {
    title: "Roadmap task moved to review",
    meta: "Due tomorrow at 10:00 AM",
    icon: CircleCheck,
    iconClass: "bg-emerald-100 text-emerald-700",
  },
];

const quickActions = [
  { label: "New page", icon: FileText, className: "bg-sky-600 text-white" },
  { label: "New board", icon: PenTool, className: "bg-orange-500 text-white" },
  { label: "Ask AI", icon: Sparkles, className: "bg-violet-600 text-white" },
  { label: "Invite team", icon: Users, className: "bg-slate-900 text-white" },
];

const aiSuggestions = [
  "Turn weekly notes into a decision log",
  "Cluster whiteboard ideas by project risk",
  "Draft a launch checklist from open tasks",
];

export default function Home() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <main className="min-h-screen bg-background text-foreground">
      {isMobileOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
          type="button"
        />
      ) : null}

      <div className="md:flex">
        <Sidebar
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
          onToggleCollapse={() => setIsCollapsed((current) => !current)}
        />

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:hidden">
            <div className="flex items-center justify-between gap-3">
              <button
                aria-label="Open sidebar"
                className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-slate-700 shadow-sm transition hover:bg-secondary"
                onClick={() => setIsMobileOpen(true)}
                type="button"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 text-center">
                <p className="truncate text-sm font-semibold text-slate-950">
                  Mosaic Dashboard
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Creative workspace
                </p>
              </div>
              <button
                aria-label="Notifications"
                className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-slate-700 shadow-sm transition hover:bg-secondary"
                type="button"
              >
                <Bell className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
            <DashboardHeader />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-5">
                <WelcomeBanner />

                <section className="grid gap-4 lg:grid-cols-3">
                  {overviewCards.map((card) => (
                    <OverviewCard key={card.title} card={card} />
                  ))}
                </section>

                <section className="grid gap-5 lg:grid-cols-2">
                  <NotesOverview />
                  <WhiteboardsOverview />
                </section>
              </div>

              <aside className="space-y-5">
                <AiSuggestions />
                <RecentActivity />
                <QuickActions />
              </aside>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Sidebar({
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
  onToggleCollapse,
}: {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
}) {
  return (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-border bg-[hsl(var(--sidebar))] shadow-[var(--shadow-panel)] transition-all duration-300 ease-out md:sticky md:top-0 md:z-20 md:h-screen md:translate-x-0",
        isCollapsed ? "md:w-20" : "md:w-[280px]",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
      ].join(" ")}
    >
      <button
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-7 hidden h-7 w-7 place-items-center rounded-full border border-border bg-card text-slate-600 shadow-md transition hover:-translate-y-0.5 hover:text-slate-950 md:grid"
        onClick={onToggleCollapse}
        type="button"
      >
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>

      <div
        className={[
          "flex h-16 items-center justify-between gap-3 border-b border-border px-4",
          isCollapsed ? "md:justify-center md:px-0" : "",
        ].join(" ")}
      >
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark />
          <div className={isCollapsed ? "min-w-0 md:hidden" : "min-w-0"}>
            <p className="truncate text-sm font-semibold text-slate-950">
              Mosaic
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Creative workspace
            </p>
          </div>
        </div>
        <button
          aria-label="Close sidebar"
          className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-secondary hover:text-slate-950 md:hidden"
          onClick={onCloseMobile}
          type="button"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navigationItems.map((item) => (
          <SidebarItem
            isCollapsed={isCollapsed}
            item={item}
            key={item.label}
            onSelect={onCloseMobile}
          />
        ))}
      </nav>

      <SidebarFooter isCollapsed={isCollapsed} />
    </aside>
  );
}

function SidebarItem({
  item,
  isCollapsed,
  onSelect,
}: {
  item: NavigationItem;
  isCollapsed: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const href =
    item.label === "Dashboard"
      ? "/"
      : item.label === "Calendar"
        ? "/calendar"
        : item.label === "Tasks / Kanban"
          ? "/tasks"
          : item.label === "Notes"
            ? "/notes"
            : item.label === "Whiteboard"
              ? "/whiteboard"
              : item.label === "Page Spaces"
                ? "/pages-spaces"
                : undefined;

  const buttonContent = (
    <>
      <span
        className={[
          "grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1",
          item.iconClass,
        ].join(" ")}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span
        className={[
          "min-w-0 flex-1 truncate text-left",
          isCollapsed ? "md:hidden" : "",
        ].join(" ")}
      >
        {item.label}
      </span>
    </>
  );

  const sharedClass = [
    "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition duration-200 hover:bg-secondary hover:text-slate-950",
    item.active ? "bg-card text-slate-950 shadow-sm ring-1 ring-border" : "",
    isCollapsed ? "md:justify-center md:px-0" : "",
  ].join(" ");

  return (
    <div className="group relative">
      {href ? (
        <Link
          href={href}
          aria-current={item.active ? "page" : undefined}
          className={sharedClass}
          onClick={onSelect}
        >
          {buttonContent}
        </Link>
      ) : (
        <button
          aria-current={item.active ? "page" : undefined}
          className={sharedClass}
          onClick={onSelect}
          type="button"
        >
          {buttonContent}
        </button>
      )}
      {isCollapsed ? (
        <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition md:group-hover:block md:group-hover:opacity-100">
          {item.label}
        </span>
      ) : null}
    </div>
  );
}

function SidebarFooter({ isCollapsed }: { isCollapsed: boolean }) {
  return (
    <footer className="border-t border-border p-3">
      <div
        className={[
          "group relative flex items-center gap-3 rounded-lg bg-card p-2.5 shadow-sm ring-1 ring-border",
          isCollapsed ? "md:justify-center" : "",
        ].join(" ")}
      >
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 text-sm font-semibold text-white">
          AR
        </div>
        <div className={isCollapsed ? "min-w-0 md:hidden" : "min-w-0"}>
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-950">
              Ava Reed
            </p>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
              Free
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            Northstar Workspace
          </p>
        </div>
        {isCollapsed ? (
          <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg md:group-hover:block">
            Ava Reed - Free plan
          </span>
        ) : null}
      </div>

      <button
        className={[
          "mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800",
          isCollapsed ? "md:hidden" : "",
        ].join(" ")}
        type="button"
      >
        Upgrade
        <ArrowUpRight className="h-4 w-4" />
      </button>
    </footer>
  );
}

function LogoMark() {
  return (
    <div
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 grid-cols-2 gap-1 rounded-lg bg-slate-950 p-2 shadow-sm"
    >
      <span className="rounded-[3px] bg-cyan-300" />
      <span className="rounded-[3px] bg-violet-400" />
      <span className="rounded-[3px] bg-amber-300" />
      <span className="rounded-[3px] bg-rose-400" />
    </div>
  );
}

function DashboardHeader() {
  return (
    <header className="hidden items-center justify-between gap-4 md:flex">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">
          Good morning, Ava
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950">
          Plan, write, and brainstorm in one calm place.
        </h1>
      </div>

      <div className="flex min-w-[360px] items-center gap-3">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground shadow-sm">
          <Search className="h-4 w-4 shrink-0" />
          <span className="sr-only">Search workspace</span>
          <input
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-muted-foreground"
            placeholder="Search workspace"
            type="search"
          />
        </label>
        <button
          aria-label="Notifications"
          className="grid h-11 w-11 place-items-center rounded-lg border border-border bg-card text-slate-700 shadow-sm transition hover:bg-secondary"
          type="button"
        >
          <Bell className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

function WelcomeBanner() {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-[linear-gradient(135deg,#ffffff_0%,#f4f7fb_50%,#eef8f6_100%)] shadow-[var(--shadow-soft)]">
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-border">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            AI workspace ready
          </span>
          <h2 className="mt-5 max-w-2xl text-3xl font-semibold leading-tight text-slate-950">
            Capture the idea, shape the plan, and keep the team moving.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            Your notes, tasks, boards, and AI drafts are organized into one
            focused command center for the week ahead.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
              type="button"
            >
              <Plus className="h-4 w-4" />
              Create workspace item
            </button>
            <button
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-secondary"
              type="button"
            >
              <Bot className="h-4 w-4 text-violet-600" />
              Generate with AI
            </button>
          </div>
        </div>

        <div className="min-h-[220px] rounded-lg border border-white/80 bg-white/70 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-950">
                Strategy whiteboard
              </p>
              <p className="text-xs text-muted-foreground">Live brainstorm</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
              4 online
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-amber-100 p-3 text-xs font-medium text-amber-900 shadow-sm">
              Clarify launch goals
            </div>
            <div className="rounded-lg bg-cyan-100 p-3 text-xs font-medium text-cyan-900 shadow-sm">
              Map user journeys
            </div>
            <div className="rounded-lg bg-rose-100 p-3 text-xs font-medium text-rose-900 shadow-sm">
              Reduce onboarding steps
            </div>
            <div className="rounded-lg bg-violet-100 p-3 text-xs font-medium text-violet-900 shadow-sm">
              AI summary draft
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-white/80 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Clock className="h-3.5 w-3.5" />
              Next focus block
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div className="h-2 w-2/3 rounded-full bg-slate-950" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OverviewCard({ card }: { card: OverviewCard }) {
  const Icon = card.icon;

  return (
    <article className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">
            {card.title}
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">
            {card.value}
          </p>
        </div>
        <span
          className={[
            "grid h-10 w-10 shrink-0 place-items-center rounded-lg",
            card.iconClass,
          ].join(" ")}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">{card.detail}</p>
      <div className="mt-5 h-2 rounded-full bg-secondary">
        <div
          className={["h-2 rounded-full", card.progressClass].join(" ")}
          style={{ width: `${card.progress}%` }}
        />
      </div>
    </article>
  );
}

function NotesOverview() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Notes overview
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">
            Knowledge garden
          </h2>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-rose-100 text-rose-600">
          <FileText className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {["Launch positioning", "Customer interviews", "Meeting notes"].map(
          (note, index) => (
            <div
              className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
              key={note}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {note}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Updated {index + 1}h ago
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
            </div>
          ),
        )}
      </div>
    </section>
  );
}

function WhiteboardsOverview() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Whiteboards overview
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">
            Visual spaces
          </h2>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-orange-100 text-orange-700">
          <PenTool className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="h-24 rounded-lg bg-[linear-gradient(135deg,#fed7aa,#fef3c7)] p-2">
          <span className="block h-3 w-10 rounded-full bg-white/70" />
          <span className="mt-8 block h-2 w-16 rounded-full bg-orange-300" />
        </div>
        <div className="h-24 rounded-lg bg-[linear-gradient(135deg,#bae6fd,#ddd6fe)] p-2">
          <span className="ml-auto block h-3 w-10 rounded-full bg-white/70" />
          <span className="mt-10 block h-2 w-14 rounded-full bg-sky-300" />
        </div>
        <div className="h-24 rounded-lg bg-[linear-gradient(135deg,#fecdd3,#cffafe)] p-2">
          <span className="block h-3 w-8 rounded-full bg-white/70" />
          <span className="mt-7 block h-2 w-12 rounded-full bg-rose-300" />
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        Three boards have new clusters ready for review and synthesis.
      </p>
    </section>
  );
}

function AiSuggestions() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-violet-100 text-violet-600">
          <Lightbulb className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            AI suggestions
          </p>
          <h2 className="text-lg font-semibold text-slate-950">
            Recommended next moves
          </h2>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {aiSuggestions.map((suggestion) => (
          <button
            className="flex w-full items-start gap-3 rounded-lg border border-border bg-secondary/60 p-3 text-left text-sm text-slate-700 transition hover:-translate-y-0.5 hover:bg-secondary"
            key={suggestion}
            type="button"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
            <span>{suggestion}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function RecentActivity() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Recent activity
          </p>
          <h2 className="text-lg font-semibold text-slate-950">
            Team momentum
          </h2>
        </div>
        <Clock className="h-5 w-5 text-slate-400" />
      </div>

      <div className="mt-5 space-y-4">
        {activityItems.map((activity) => {
          const Icon = activity.icon;

          return (
            <div className="flex gap-3" key={activity.title}>
              <span
                className={[
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                  activity.iconClass,
                ].join(" ")}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800">
                  {activity.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {activity.meta}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function QuickActions() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Quick actions
          </p>
          <h2 className="text-lg font-semibold text-slate-950">
            Start something new
          </h2>
        </div>
        <Plus className="h-5 w-5 text-slate-400" />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              className={[
                "flex min-h-24 flex-col justify-between rounded-lg p-3 text-left text-sm font-semibold shadow-sm transition hover:-translate-y-0.5",
                action.className,
              ].join(" ")}
              key={action.label}
              type="button"
            >
              <Icon className="h-5 w-5" />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
