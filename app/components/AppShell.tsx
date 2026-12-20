"use client";

import { useState, useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Menu,
  PenTool,
  Plus,
  Settings,
  Settings2,
  Sparkles,
  Star,
} from "lucide-react";
import { AppIcon } from "@/features/ai-apps/components/AppIcon";
import type { AppSummary } from "@/features/ai-apps/config";
import { getGeneratedApps } from "@/features/ai-apps/actions";
import { getDynamicSidebarData } from "./sidebar-actions";
import Inbox from "./Inbox";
import UserProfileSidebar from "./UserProfileSidebar";
import CreateWorkspaceModal from "./CreateWorkspaceModal";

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
    iconClass: "text-muted-foreground",
    href: "/",
  },
  {
    label: "AI Assistant",
    icon: Bot,
    iconClass: "text-violet-500",
    href: "/ai-assistant",
  },
  {
    label: "Calendar",
    icon: CalendarDays,
    iconClass: "text-amber-500",
    href: "/calendar",
  },
  {
    label: "Tasks / Kanban",
    icon: ClipboardList,
    iconClass: "text-emerald-500",
    href: "/tasks",
  },
  {
    label: "Notes",
    icon: FileText,
    iconClass: "text-rose-500",
    href: "/notes",
  },
  {
    label: "Whiteboard",
    icon: PenTool,
    iconClass: "text-orange-500",
    href: "/whiteboard",
  },
  {
    label: "Page Spaces",
    icon: FolderOpen,
    iconClass: "text-cyan-500",
    href: "/pages-spaces",
  },
  {
    label: "AI App Builder",
    icon: Sparkles,
    iconClass: "text-fuchsia-500",
    href: "/ai-template-builder",
  },
  {
    label: "Settings",
    icon: Settings,
    iconClass: "text-muted-foreground",
    href: "/settings",
  },
];

// ─── Workspace Items ──────────────────────────────────────────────────────────

const workspaceItems = [
  { label: "Workspace Settings", icon: Settings2, href: "/workspace-settings" },
];

// ─── AppShell ─────────────────────────────────────────────────────────────────

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [pinnedApps, setPinnedApps] = useState<AppSummary[]>([]);
  const [workspaces, setWorkspaces] = useState<{id:number; name:string; role:string}[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [dynamicSidebarData, setDynamicSidebarData] = useState<NonNullable<Awaited<ReturnType<typeof getDynamicSidebarData>>["data"]>>({ recentPages: [], favoritePages: [], recentSpaces: [] });
  const pathname = usePathname();
  
  const [isWorkspaceDropdownOpen, setIsWorkspaceDropdownOpen] = useState(false);
  const workspaceDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function refreshApps() {
      const result = await getGeneratedApps(true).catch(() => null);
      if (active && result) setPinnedApps(result.success ? result.apps : []);
    }
    async function fetchData() {
      const [resSidebar, resWorkspaces] = await Promise.all([
        getDynamicSidebarData(),
        fetch("/api/workspaces").then(res => res.json()).catch(() => [])
      ]);
      
      if (!active) return;
      
      if (resSidebar.success && resSidebar.data) {
        setDynamicSidebarData(resSidebar.data);
      }
      
      if (resWorkspaces && Array.isArray(resWorkspaces.workspaces)) {
        setWorkspaces(resWorkspaces.workspaces);
        setActiveWorkspaceId(resWorkspaces.activeWorkspaceId);
      }
    }
    void refreshApps();
    void fetchData();
    window.addEventListener("app-library-change", refreshApps);
    return () => {active = false; window.removeEventListener("app-library-change", refreshApps);};
  }, [pathname]);

  const handleSwitchWorkspace = async (workspaceId: number | null) => {
    if (workspaceId === activeWorkspaceId) {
      setIsWorkspaceDropdownOpen(false);
      return;
    }
    
    try {
      const res = await fetch("/api/workspaces/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId }),
      });
      if (res.ok) {
        window.location.assign(pathname.startsWith("/ai-apps/") ? "/ai-template-builder" : /^\/(pages-spaces|ai-assistant)\//.test(pathname) ? "/" : window.location.href);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Close workspace dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (workspaceDropdownRef.current && !workspaceDropdownRef.current.contains(event.target as Node)) {
        setIsWorkspaceDropdownOpen(false);
      }
    }
    if (isWorkspaceDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isWorkspaceDropdownOpen]);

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
            "fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-border bg-[#F9FAFB] dark:bg-card shadow-[var(--shadow-panel)] transition-all duration-300 ease-out md:sticky md:top-0 md:z-20 md:h-screen md:translate-x-0",
            isCollapsed ? "md:w-[72px]" : "md:w-[260px]",
            isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          ].join(" ")}
        >
          {/* Collapse toggle */}
          <button
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute -right-3 top-6 hidden h-6 w-6 place-items-center rounded-md border border-border bg-card text-slate-400 shadow-sm transition hover:text-foreground md:grid z-10"
            onClick={() => setIsCollapsed((v) => !v)}
            type="button"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronLeft className="h-3 w-3" />
            )}
          </button>

          {/* Workspace Switcher Top Section */}
          <div className="relative p-3" ref={workspaceDropdownRef}>
            <button
              onClick={() => setIsWorkspaceDropdownOpen(!isWorkspaceDropdownOpen)}
              className={[
                "flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-secondary",
                isCollapsed ? "justify-center" : "justify-between",
              ].join(" ")}
            >
              <div className="flex min-w-0 items-center gap-3">
                <LogoMark />
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {workspaces.find(w => w.id === activeWorkspaceId)?.name || "Personal"}
                    </p>
                    <p className="truncate text-xs font-medium text-muted-foreground">
                      {workspaces.find(w => w.id === activeWorkspaceId)?.role ?? "Private"}
                    </p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>

            {/* Workspace Dropdown */}
            {!isCollapsed && isWorkspaceDropdownOpen && (
              <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-50 rounded-xl border border-border bg-card p-1 shadow-lg animate-in fade-in zoom-in-95 duration-200">
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Workspaces
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {[{ id: null, name: "Personal" }, ...workspaces].map((ws) => {
                    const isActive = ws.id === activeWorkspaceId;
                    return (
                      <button 
                        key={ws.id ?? "personal"}
                        onClick={() => handleSwitchWorkspace(ws.id)}
                        className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-sm font-medium ${isActive ? "text-foreground bg-secondary/50" : "text-muted-foreground transition hover:bg-secondary hover:text-foreground"}`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="grid h-5 w-5 place-items-center rounded bg-slate-900 text-[10px] text-white font-bold">{ws.name.charAt(0).toUpperCase()}</div>
                          {ws.name}
                        </div>
                        {isActive && <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                      </button>
                    );
                  })}
                </div>
                
                <div className="mt-1 border-t border-border p-1">
                  <button 
                    onClick={() => {
                      setIsWorkspaceDropdownOpen(false);
                      setIsCreateModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  >
                    <Plus className="h-4 w-4" />
                    Create new workspace
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2 custom-scrollbar">
            
            {/* Core Navigation */}
            <div className="space-y-0.5">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.href ? pathname === item.href : false;

                const sharedClass = [
                  "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                  isActive 
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  isCollapsed ? "md:justify-center md:px-0" : "",
                ].join(" ");

                const content = (
                  <>
                    <Icon className={["h-[18px] w-[18px] shrink-0", isActive ? "text-foreground" : item.iconClass].join(" ")} />
                    <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                      {item.label}
                    </span>
                  </>
                );

                return (
                  <div key={item.label} className="relative">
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
                      <span className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded border border-border bg-card px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:block group-hover:opacity-100">
                        {item.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Productivity Section */}
            {(dynamicSidebarData.favoritePages.length > 0 || dynamicSidebarData.recentPages.length > 0 || dynamicSidebarData.recentSpaces.length > 0) && (
              <div className="space-y-4 pt-2">
                
                {dynamicSidebarData.favoritePages.length > 0 && (
                  <div className="space-y-0.5">
                    {!isCollapsed && (
                      <div className="px-2 mb-1.5 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        <span>Favorites</span>
                      </div>
                    )}
                    {dynamicSidebarData.favoritePages.map((item) => {
                      const isActive = pathname === `/pages-spaces/${item.spaceId}/pages/${item.id}`;
                      const sharedClass = [
                        "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                        isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link key={`fav-${item.id}`} href={`/pages-spaces/${item.spaceId}/pages/${item.id}`} className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                          <Star className="h-[18px] w-[18px] shrink-0 text-amber-400 fill-amber-400" />
                          <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                            {item.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {dynamicSidebarData.recentPages.length > 0 && (
                  <div className="space-y-0.5">
                    {!isCollapsed && (
                      <div className="px-2 mb-1.5 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        <span>Recent Pages</span>
                      </div>
                    )}
                    {dynamicSidebarData.recentPages.map((item) => {
                      const isActive = pathname === `/pages-spaces/${item.spaceId}/pages/${item.id}`;
                      const sharedClass = [
                        "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                        isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link key={`rec-${item.id}`} href={`/pages-spaces/${item.spaceId}/pages/${item.id}`} className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                          <FileText className="h-[18px] w-[18px] shrink-0 text-slate-400" />
                          <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                            {item.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {dynamicSidebarData.recentSpaces.length > 0 && (
                  <div className="space-y-0.5">
                    {!isCollapsed && (
                      <div className="px-2 mb-1.5 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        <span>Recent Spaces</span>
                      </div>
                    )}
                    {dynamicSidebarData.recentSpaces.map((item) => {
                      const isActive = pathname === `/pages-spaces/${item.id}`;
                      const sharedClass = [
                        "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                        isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link key={`spc-${item.id}`} href={`/pages-spaces/${item.id}`} className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                          <FolderOpen className="h-[18px] w-[18px] shrink-0" style={{ color: item.color }} />
                          <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                            {item.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* Workspace Section */}
            <div className="space-y-0.5">
              {!isCollapsed && (
                <div className="px-2 mb-1.5 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <span>Workspace</span>
                </div>
              )}
              {workspaceItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                const sharedClass = [
                  "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                  isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  isCollapsed ? "md:justify-center md:px-0" : "",
                ].join(" ");
                return (
                  <Link key={item.label} href={item.href} className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                    <Icon className="h-[18px] w-[18px] shrink-0 text-slate-400" />
                    <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                      {item.label}
                    </span>
                    {isCollapsed && (
                      <span className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded border border-border bg-card px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:block group-hover:opacity-100">
                        {item.label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Pinned Apps Section */}
            {pinnedApps.length > 0 && (
              <div className="space-y-0.5">
                {!isCollapsed && (
                  <div className="px-2 mb-1.5 flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <span>Pinned Apps</span>
                  </div>
                )}
                {pinnedApps.map((app) => {
                  const isActive = pathname === `/ai-apps/${app.id}`;
                  const sharedClass = [
                    "group relative flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
                    isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    isCollapsed ? "md:justify-center md:px-0" : "",
                  ].join(" ");

                  return (
                    <Link key={app.id} href={`/ai-apps/${app.id}`} className={sharedClass} onClick={() => setIsMobileOpen(false)}>
                      <AppIcon {...app} />
                      <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                        {app.appName}
                      </span>
                      {isCollapsed && (
                        <span className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded border border-border bg-card px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:block group-hover:opacity-100">
                          {app.appName}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
            
            {/* Added spacing at the bottom so it doesn't collide with the user profile */}
            <div className="h-4" />
          </nav>

          <Inbox collapsed={isCollapsed}/>
          <UserProfileSidebar isCollapsed={isCollapsed} />
        </aside>

        {/* Main content */}
        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Mobile header */}
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:hidden">
            <div className="flex items-center justify-between gap-3">
              <button
                aria-label="Open sidebar"
                className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-foreground shadow-sm transition hover:bg-secondary"
                onClick={() => setIsMobileOpen(true)}
                type="button"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 text-center">
                <p className="truncate text-sm font-semibold text-foreground">ZSpace</p>
              </div>
              <Link href="/calendar" aria-label="Open calendar" className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card text-foreground shadow-sm transition hover:bg-secondary">
                <CalendarDays className="h-5 w-5" />
              </Link>
            </div>
          </header>

          {children}
        </section>
      </div>

      {isCreateModalOpen && (
        <CreateWorkspaceModal 
          onClose={() => setIsCreateModalOpen(false)} 
          onSuccess={() => window.location.assign("/")}
        />
      )}
    </div>
  );
}

function LogoMark() {
  return (
    <div aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded bg-slate-900 text-white shadow-sm">
      <span className="text-xs font-bold">Z</span>
    </div>
  );
}
