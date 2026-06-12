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
  AlertCircle
} from "lucide-react";

export type DashboardData = {
  user: {
    name: string | null;
    email: string;
    imageUrl: string | null;
    plan: string;
    workspaceName: string;
  };
  tasks: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    progress: number;
  };
  notes: {
    total: number;
    recent: { id: number; title: string; updatedAt: Date }[];
  };
  spaces: {
    total: number;
  };
  aiUsage: {
    used: number;
    max: number;
  };
  whiteboards: {
    total: number;
    activeSessions: number;
    recent: { id: number; title: string; updatedAt: Date }[];
  };
  upcomingCalendar: {
    id: number;
    title: string;
    date: Date;
    type: "task" | "reminder";
    color: string;
  }[];
  recentActivity: {
    id: string;
    title: string;
    meta: string;
    iconType: "task" | "note" | "whiteboard" | "ai" | "reminder";
    date: Date;
  }[];
  aiInsights: string[];
};

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  iconClass: string;
  active?: boolean;
};

const navigationItems: NavigationItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, iconClass: "bg-sky-100 text-sky-600 ring-sky-200/80", active: true },
  { label: "AI Assistant", icon: Bot, iconClass: "bg-violet-100 text-violet-600 ring-violet-200/80" },
  { label: "Calendar", icon: CalendarDays, iconClass: "bg-amber-100 text-amber-700 ring-amber-200/80" },
  { label: "Tasks / Kanban", icon: ClipboardList, iconClass: "bg-emerald-100 text-emerald-700 ring-emerald-200/80" },
  { label: "Notes", icon: FileText, iconClass: "bg-rose-100 text-rose-600 ring-rose-200/80" },
  { label: "Whiteboard", icon: PenTool, iconClass: "bg-orange-100 text-orange-700 ring-orange-200/80" },
  { label: "Page Spaces", icon: FolderOpen, iconClass: "bg-cyan-100 text-cyan-700 ring-cyan-200/80" },
  { label: "AI Template Builder", icon: Sparkles, iconClass: "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200/80" },
  { label: "Settings", icon: Settings, iconClass: "bg-slate-100 text-slate-600 ring-slate-200/80" },
];

const quickActions = [
  { label: "New Task", href: "/tasks", icon: ClipboardList, className: "bg-emerald-600 text-white" },
  { label: "New Note", href: "/notes", icon: FileText, className: "bg-rose-500 text-white" },
  { label: "Ask AI", href: "/ai-assistant", icon: Sparkles, className: "bg-violet-600 text-white" },
  { label: "New Whiteboard", href: "/whiteboard", icon: PenTool, className: "bg-orange-500 text-white" },
];

export function DashboardClient({ data }: { data: DashboardData }) {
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
          user={data.user}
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
                  ZSpace Dashboard
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {data.user.workspaceName}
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
            <DashboardHeader userName={data.user.name || "There"} />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-5">
                <WelcomeBanner />

                <section className="grid gap-4 lg:grid-cols-5">
                  <OverviewCard
                    title="Tasks overview"
                    value={data.tasks.total.toString()}
                    detail={`${data.tasks.pending} pending, ${data.tasks.overdue} overdue`}
                    icon={ClipboardList}
                    iconClass="bg-emerald-100 text-emerald-700"
                    progress={data.tasks.progress}
                    progressClass="bg-emerald-500"
                  />
                  <OverviewCard
                    title="Notes overview"
                    value={data.notes.total.toString()}
                    detail={`${data.notes.recent.length} updated recently`}
                    icon={FileText}
                    iconClass="bg-rose-100 text-rose-600"
                    progress={data.notes.total > 0 ? 100 : 0}
                    progressClass="bg-rose-500"
                  />
                  <OverviewCard
                    title="Whiteboards"
                    value={data.whiteboards.total.toString()}
                    detail={`${data.whiteboards.activeSessions} active sessions`}
                    icon={PenTool}
                    iconClass="bg-orange-100 text-orange-700"
                    progress={data.whiteboards.total > 0 ? 100 : 0}
                    progressClass="bg-orange-500"
                  />
                  <OverviewCard
                    title="Spaces"
                    value={data.spaces.total.toString()}
                    detail={`Organized content`}
                    icon={FolderOpen}
                    iconClass="bg-cyan-100 text-cyan-700"
                    progress={data.spaces.total > 0 ? 100 : 0}
                    progressClass="bg-cyan-500"
                  />
                  <OverviewCard
                    title="AI Usage"
                    value={`${data.aiUsage.used}`}
                    detail={`of ${data.aiUsage.max} monthly credits`}
                    icon={Bot}
                    iconClass="bg-violet-100 text-violet-700"
                    progress={data.aiUsage.max > 0 ? Math.round((data.aiUsage.used / data.aiUsage.max) * 100) : 0}
                    progressClass="bg-violet-500"
                  />
                </section>

                <section className="grid gap-5 lg:grid-cols-2">
                  <UpcomingCalendar items={data.upcomingCalendar} />
                  <NotesOverview notes={data.notes.recent} />
                </section>
              </div>

              <aside className="space-y-5">
                <AiInsights insights={data.aiInsights} />
                <RecentActivity activities={data.recentActivity} />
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
  user,
}: {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  user: DashboardData["user"];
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
        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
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
            <p className="truncate text-sm font-semibold text-slate-950">ZSpace</p>
            <p className="truncate text-xs text-muted-foreground">{user.workspaceName}</p>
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
          <SidebarItem isCollapsed={isCollapsed} item={item} key={item.label} onSelect={onCloseMobile} />
        ))}
      </nav>

      <SidebarFooter isCollapsed={isCollapsed} user={user} />
    </aside>
  );
}

function SidebarItem({ item, isCollapsed, onSelect }: { item: NavigationItem; isCollapsed: boolean; onSelect: () => void }) {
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
      : item.label === "AI Template Builder"
      ? "/ai-template-builder"
      : item.label === "AI Assistant"
      ? "/ai-assistant"
      : undefined;

  const buttonContent = (
    <>
      <span className={["grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1", item.iconClass].join(" ")}>
        <Icon className="h-4 w-4" />
      </span>
      <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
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
        <Link href={href} aria-current={item.active ? "page" : undefined} className={sharedClass} onClick={onSelect}>
          {buttonContent}
        </Link>
      ) : (
        <button aria-current={item.active ? "page" : undefined} className={sharedClass} onClick={onSelect} type="button">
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

function SidebarFooter({ isCollapsed, user }: { isCollapsed: boolean; user: DashboardData["user"] }) {
  const initials = user.name ? user.name.substring(0, 2).toUpperCase() : "US";
  return (
    <footer className="border-t border-border p-3">
      <div
        className={[
          "group relative flex items-center gap-3 rounded-lg bg-card p-2.5 shadow-sm ring-1 ring-border",
          isCollapsed ? "md:justify-center" : "",
        ].join(" ")}
      >
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 text-sm font-semibold text-white">
          {initials}
        </div>
        <div className={isCollapsed ? "min-w-0 md:hidden" : "min-w-0"}>
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-950">{user.name}</p>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100 capitalize">
              {user.plan}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">{user.workspaceName}</p>
        </div>
        {isCollapsed ? (
          <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg md:group-hover:block">
            {user.name} - {user.plan}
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
    <div aria-hidden="true" className="grid h-10 w-10 shrink-0 grid-cols-2 gap-1 rounded-lg bg-slate-950 p-2 shadow-sm">
      <span className="rounded-[3px] bg-cyan-300" />
      <span className="rounded-[3px] bg-violet-400" />
      <span className="rounded-[3px] bg-amber-300" />
      <span className="rounded-[3px] bg-rose-400" />
    </div>
  );
}

function DashboardHeader({ userName }: { userName: string }) {
  return (
    <header className="hidden items-center justify-between gap-4 md:flex">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">Good morning, {userName}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950">Plan, write, and brainstorm in one calm place.</h1>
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
            Your notes, tasks, boards, and AI drafts are organized into one focused command center for the week ahead.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/tasks"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Create workspace item
            </Link>
            <Link
              href="/ai-template-builder"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-secondary"
            >
              <Bot className="h-4 w-4 text-violet-600" />
              Generate with AI
            </Link>
          </div>
        </div>

        <div className="min-h-[220px] rounded-lg border border-white/80 bg-white/70 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-950">Strategy whiteboard</p>
              <p className="text-xs text-muted-foreground">Live brainstorm</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
              Active
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-amber-100 p-3 text-xs font-medium text-amber-900 shadow-sm">Clarify launch goals</div>
            <div className="rounded-lg bg-cyan-100 p-3 text-xs font-medium text-cyan-900 shadow-sm">Map user journeys</div>
            <div className="rounded-lg bg-rose-100 p-3 text-xs font-medium text-rose-900 shadow-sm">Reduce onboarding steps</div>
            <div className="rounded-lg bg-violet-100 p-3 text-xs font-medium text-violet-900 shadow-sm">AI summary draft</div>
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

function OverviewCard({
  title,
  value,
  detail,
  icon: Icon,
  iconClass,
  progress,
  progressClass,
}: {
  title: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  iconClass: string;
  progress: number;
  progressClass: string;
}) {
  return (
    <article className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className={["grid h-10 w-10 shrink-0 place-items-center rounded-lg", iconClass].join(" ")}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">{detail}</p>
      <div className="mt-5 h-2 rounded-full bg-secondary">
        <div className={["h-2 rounded-full", progressClass].join(" ")} style={{ width: `${progress}%` }} />
      </div>
    </article>
  );
}

function UpcomingCalendar({ items }: { items: DashboardData["upcomingCalendar"] }) {
  if (items.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Calendar & Reminders</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-950">Upcoming</h2>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-100 text-amber-700">
            <CalendarDays className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-5 text-sm text-slate-500">No upcoming items.</div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Calendar & Reminders</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">Upcoming</h2>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-100 text-amber-700">
          <CalendarDays className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {items.map((item) => (
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0" key={item.id}>
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color || "#eab308" }}></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.date).toLocaleDateString()} at {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
            {item.type === "reminder" ? <Bell className="h-4 w-4 shrink-0 text-slate-400" /> : <ClipboardList className="h-4 w-4 shrink-0 text-slate-400" />}
          </div>
        ))}
      </div>
    </section>
  );
}

function NotesOverview({ notes }: { notes: DashboardData["notes"]["recent"] }) {
  if (notes.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Notes overview</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-950">Recent pages</h2>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-rose-100 text-rose-600">
            <FileText className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-5 text-sm text-slate-500">No recent notes.</div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Notes overview</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">Recent pages</h2>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-rose-100 text-rose-600">
          <FileText className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {notes.slice(0, 3).map((note) => (
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0" key={note.id}>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{note.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Updated {new Date(note.updatedAt).toLocaleDateString()}
              </p>
            </div>
            <Link href="/notes" aria-label="Go to notes">
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 hover:text-slate-700" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

function AiInsights({ insights }: { insights: string[] }) {
  if (!insights || insights.length === 0) {
    return null;
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-violet-100 text-violet-600">
          <Lightbulb className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium text-muted-foreground">AI Insights</p>
          <h2 className="text-lg font-semibold text-slate-950">Activity summary</h2>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {insights.map((insight, idx) => (
          <div
            className="flex w-full items-start gap-3 rounded-lg border border-border bg-secondary/60 p-3 text-left text-sm text-slate-700"
            key={idx}
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
            <span>{insight}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecentActivity({ activities }: { activities: DashboardData["recentActivity"] }) {
  if (activities.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Recent activity</p>
            <h2 className="text-lg font-semibold text-slate-950">Team momentum</h2>
          </div>
          <Clock className="h-5 w-5 text-slate-400" />
        </div>
        <div className="mt-5 text-sm text-slate-500">No activity recorded yet.</div>
      </section>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "task": return { icon: CircleCheck, class: "bg-emerald-100 text-emerald-700" };
      case "note": return { icon: FileText, class: "bg-rose-100 text-rose-600" };
      case "whiteboard": return { icon: PenTool, class: "bg-orange-100 text-orange-700" };
      case "ai": return { icon: Bot, class: "bg-violet-100 text-violet-600" };
      case "reminder": return { icon: Bell, class: "bg-amber-100 text-amber-700" };
      default: return { icon: Clock, class: "bg-slate-100 text-slate-600" };
    }
  };

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Recent activity</p>
          <h2 className="text-lg font-semibold text-slate-950">Team momentum</h2>
        </div>
        <Clock className="h-5 w-5 text-slate-400" />
      </div>

      <div className="mt-5 space-y-4">
        {activities.slice(0, 5).map((activity) => {
          const { icon: Icon, class: iconClass } = getIcon(activity.iconType);

          return (
            <div className="flex gap-3" key={activity.id}>
              <span className={["grid h-9 w-9 shrink-0 place-items-center rounded-lg", iconClass].join(" ")}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800">{activity.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{activity.meta}</p>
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
          <p className="text-sm font-medium text-muted-foreground">Quick actions</p>
          <h2 className="text-lg font-semibold text-slate-950">Start something new</h2>
        </div>
        <Plus className="h-5 w-5 text-slate-400" />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              href={action.href}
              className={["flex min-h-24 flex-col justify-between rounded-lg p-3 text-left text-sm font-semibold shadow-sm transition hover:-translate-y-0.5", action.className].join(" ")}
              key={action.label}
            >
              <Icon className="h-5 w-5" />
              <span>{action.label}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
