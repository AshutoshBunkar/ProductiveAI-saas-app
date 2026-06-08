"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Menu,
  PenTool,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  LayoutTemplate,
} from "lucide-react";
import { getGeneratedApps } from "@/features/ai-apps/actions";
import { useEffect } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  iconClass: string;
  href?: string;
};

// ─── Navigation Config ────────────────────────────────────────────────────────

const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    iconClass: "bg-sky-100 text-sky-600 ring-sky-200/80",
    href: "/",
  },
  {
    label: "AI Assistant",
    icon: Bot,
    iconClass: "bg-violet-100 text-violet-600 ring-violet-200/80",
    href: "/ai-assistant",
  },
  {
    label: "Calendar",
    icon: CalendarDays,
    iconClass: "bg-amber-100 text-amber-700 ring-amber-200/80",
    href: "/calendar",
  },
  {
    label: "Tasks / Kanban",
    icon: ClipboardList,
    iconClass: "bg-emerald-100 text-emerald-700 ring-emerald-200/80",
    href: "/tasks",
  },
  {
    label: "Notes",
    icon: FileText,
    iconClass: "bg-rose-100 text-rose-600 ring-rose-200/80",
    href: "/notes",
  },
  {
    label: "Whiteboard",
    icon: PenTool,
    iconClass: "bg-orange-100 text-orange-700 ring-orange-200/80",
    href: "/whiteboard",
  },
  {
    label: "Page Spaces",
    icon: FolderOpen,
    iconClass: "bg-cyan-100 text-cyan-700 ring-cyan-200/80",
    href: "/pages-spaces",
  },
  {
    label: "AI Template Builder",
    icon: Sparkles,
    iconClass: "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200/80",
    href: "/ai-template-builder",
  },
  {
    label: "Settings",
    icon: Settings,
    iconClass: "bg-slate-100 text-slate-600 ring-slate-200/80",
    href: "/settings",
  },
];

// ─── AppShell ─────────────────────────────────────────────────────────────────

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [pinnedApps, setPinnedApps] = useState<any[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    async function fetchPinnedApps() {
      const res = await getGeneratedApps();
      if (res.success && res.apps) {
        setPinnedApps(res.apps.filter(app => app.isPinned));
      }
    }
    fetchPinnedApps();
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {isMobileOpen && (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
          type="button"
        />
      )}

      <div className="flex flex-1 md:h-screen md:overflow-hidden">
        {/* Sidebar */}
        <aside
          className={[
            "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-border bg-[hsl(var(--sidebar))] shadow-[var(--shadow-panel)] transition-all duration-300 ease-out md:sticky md:top-0 md:z-20 md:h-screen md:translate-x-0",
            isCollapsed ? "md:w-20" : "md:w-[280px]",
            isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          ].join(" ")}
        >
          {/* Collapse toggle */}
          <button
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute -right-3 top-7 hidden h-7 w-7 place-items-center rounded-full border border-border bg-card text-slate-600 shadow-md transition hover:-translate-y-0.5 hover:text-slate-950 md:grid"
            onClick={() => setIsCollapsed((v) => !v)}
            type="button"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          {/* Logo */}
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
                  Antigravity
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  AI Workspace
                </p>
              </div>
            </div>
            <button
              aria-label="Close sidebar"
              className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-secondary hover:text-slate-950 md:hidden"
              onClick={() => setIsMobileOpen(false)}
              type="button"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href ? pathname === item.href : false;

              const sharedClass = [
                "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition duration-200 hover:bg-secondary hover:text-slate-950",
                isActive ? "bg-card text-slate-950 shadow-sm ring-1 ring-border" : "",
                isCollapsed ? "md:justify-center md:px-0" : "",
              ].join(" ");

              const content = (
                <>
                  <span className={["grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1", item.iconClass].join(" ")}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                    {item.label}
                  </span>
                </>
              );

              return (
                <div key={item.label} className="group relative">
                  {item.href ? (
                    <Link href={item.href} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                      {content}
                    </Link>
                  ) : (
                    <button type="button" className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                      {content}
                    </button>
                  )}
                  {isCollapsed && (
                    <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition md:group-hover:block md:group-hover:opacity-100">
                      {item.label}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Pinned Apps Section */}
            {pinnedApps.length > 0 && (
              <div className="pt-4 mt-4 border-t border-border">
                {!isCollapsed && (
                  <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Pinned Apps
                  </p>
                )}
                <div className="space-y-1">
                  {pinnedApps.map((app) => {
                    const isActive = pathname === `/ai-apps/${app.id}`;
                    const sharedClass = [
                      "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition duration-200 hover:bg-secondary hover:text-slate-950",
                      isActive ? "bg-card text-slate-950 shadow-sm ring-1 ring-border" : "",
                      isCollapsed ? "md:justify-center md:px-0" : "",
                    ].join(" ");

                    const content = (
                      <>
                        <span 
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 shadow-sm"
                          style={{ backgroundColor: `${app.color}20`, color: app.color, "--tw-ring-color": `${app.color}40` } as React.CSSProperties}
                        >
                          <LayoutTemplate className="h-4 w-4" />
                        </span>
                        <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                          {app.appName}
                        </span>
                      </>
                    );

                    return (
                      <div key={app.id} className="group relative">
                        <Link href={`/ai-apps/${app.id}`} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                          {content}
                        </Link>
                        {isCollapsed && (
                          <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition md:group-hover:block md:group-hover:opacity-100">
                            {app.appName}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>

          {/* Footer */}
          <footer className="border-t border-border p-3">
            <div className={["group relative flex items-center gap-3 rounded-lg bg-card p-2.5 shadow-sm ring-1 ring-border", isCollapsed ? "md:justify-center" : ""].join(" ")}>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-950 text-sm font-semibold text-white">
                AR
              </div>
              <div className={isCollapsed ? "min-w-0 md:hidden" : "min-w-0"}>
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-950">Ava Reed</p>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">Free</span>
                </div>
                <p className="truncate text-xs text-muted-foreground">Northstar Workspace</p>
              </div>
            </div>
            <button className={["mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800", isCollapsed ? "md:hidden" : ""].join(" ")} type="button">
              Upgrade
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </footer>
        </aside>

        {/* Main content */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Mobile header */}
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
                <p className="truncate text-sm font-semibold text-slate-950">Antigravity</p>
                <p className="truncate text-xs text-muted-foreground">AI Workspace</p>
              </div>
              <button aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-slate-700 shadow-sm transition hover:bg-secondary" type="button">
                <Bell className="h-5 w-5" />
              </button>
            </div>
          </header>

          {children}
        </section>
      </div>
    </div>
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
