"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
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
  X,
} from "lucide-react";
import { AppIcon } from "@/features/ai-apps/components/AppIcon";
import type { AppSummary } from "@/features/ai-apps/config";
import { getGeneratedApps } from "@/features/ai-apps/actions";
import { getDynamicSidebarData } from "./sidebar-actions";
import { Glass } from "./Glass";
import BackButton from "./BackButton";
import { tabTitles } from "./routeTitles";
import Inbox from "./Inbox";
import UserProfileSidebar from "./UserProfileSidebar";
import CreateWorkspaceModal from "./CreateWorkspaceModal";

// Keep Clerk's account menu client-only without fetching a separate JS chunk.
const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

// ─── Types ────────────────────────────────────────────────────────────────────

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
};

// ─── Navigation Config ────────────────────────────────────────────────────────

const navigationItems: NavigationItem[] = [
  {
    label: tabTitles["/"], icon: LayoutDashboard, href: "/",
  },
  {
    label: tabTitles["/ai-assistant"], icon: Bot, href: "/ai-assistant",
  },
  {
    label: tabTitles["/calendar"], icon: CalendarDays, href: "/calendar",
  },
  {
    label: tabTitles["/tasks"], icon: ClipboardList, href: "/tasks",
  },
  {
    label: tabTitles["/notes"], icon: FileText, href: "/notes",
  },
  {
    label: tabTitles["/whiteboard"], icon: PenTool, href: "/whiteboard",
  },
  {
    label: tabTitles["/pages-spaces"], icon: FolderOpen, href: "/pages-spaces",
  },
  {
    label: tabTitles["/ai-template-builder"], icon: Sparkles, href: "/ai-template-builder",
  },
  {
    label: tabTitles["/settings"], icon: Settings, href: "/settings",
  },
];

// ─── Workspace Items ──────────────────────────────────────────────────────────

const workspaceItems = [
  { label: tabTitles["/workspace-settings"], icon: Settings2, href: "/workspace-settings" },
];

// ─── AppShell ─────────────────────────────────────────────────────────────────

function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? <span className="nav-progress" aria-hidden="true" /> : null;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const workspaceTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isMobileOpen) return;
    workspaceTrigger.current?.focus();
    const trigger = drawerTrigger.current;
    return () => trigger?.focus();
  }, [isMobileOpen]);

  const [isCollapsed, setIsCollapsed] = useState(false);
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    function resetDrawer() {
      if (mobile.matches) setIsCollapsed(false);
      else setIsMobileOpen(false);
    }
    mobile.addEventListener("change", resetDrawer);
    return () => mobile.removeEventListener("change", resetDrawer);
  }, []);
  const [pinnedApps, setPinnedApps] = useState<AppSummary[]>([]);
  const [workspaces, setWorkspaces] = useState<{id:number; name:string; role:string; description?:string | null}[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [dynamicSidebarData, setDynamicSidebarData] = useState<NonNullable<Awaited<ReturnType<typeof getDynamicSidebarData>>["data"]>>({ recentPages: [], favoritePages: [], recentSpaces: [] });
  const pathname = usePathname();
  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId);
  const mobileTitle = navigationItems.find(item => item.href === pathname)?.label
    ?? workspaceItems.find(item => item.href === pathname)?.label
    ?? (pathname.startsWith("/ai-apps/") ? pinnedApps.find(app => pathname === `/ai-apps/${app.id}`)?.appName ?? "AI app"
      : pathname.includes("/pages/") ? "Page"
      : pathname.startsWith("/pages-spaces/") ? "Space"
      : pathname === "/workspaces/create" ? "Create workspace" : "ZSpace");
  
  const [isWorkspaceDropdownOpen, setIsWorkspaceDropdownOpen] = useState(false);
  const workspaceDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function refreshApps() {
      const result = await getGeneratedApps(true).catch(() => null);
      if (active && result) setPinnedApps(result.success ? result.apps : []);
    }
    async function refreshPages() {
      // A disconnected server action rejects before it can return a result.
      const resSidebar = await getDynamicSidebarData().catch(() => null);
      if (active && resSidebar?.success && resSidebar.data) {
        setDynamicSidebarData(resSidebar.data);
      }
    }
    async function refreshWorkspaces() {
      const resWorkspaces = await fetch("/api/workspaces")
        .then(res => res.ok ? res.json() : null).catch(() => null);
      if (active && Array.isArray(resWorkspaces?.workspaces)) {
        setWorkspaces(resWorkspaces.workspaces);
        setActiveWorkspaceId(resWorkspaces.activeWorkspaceId);
      }
    }
    function refreshSidebar() {
      void refreshApps();
      void refreshPages();
      void refreshWorkspaces();
    }
    refreshSidebar();
    window.addEventListener("online", refreshSidebar);
    window.addEventListener("app-library-change", refreshApps);
    return () => {
      active = false;
      window.removeEventListener("online", refreshSidebar);
      window.removeEventListener("app-library-change", refreshApps);
    };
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
    <div data-scene={pathname.split("/")[1] || "dashboard"} className="liquid-shell flex min-h-dvh flex-col bg-background text-foreground">
      {isMobileOpen && (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
          type="button"
        />
      )}

      <div className="flex h-dvh overflow-hidden">
        {/* Sidebar */}
        <aside
          id="workspace-sidebar"
          aria-label="Workspace"
          onKeyDown={event => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            if (isWorkspaceDropdownOpen) {
              setIsWorkspaceDropdownOpen(false);
              workspaceTrigger.current?.focus();
            } else if (isMobileOpen && !event.currentTarget.querySelector("dialog[open], [role=dialog]")) {
              setIsMobileOpen(false);
            }
          }}
          className={[
            "glass-host liquid-sidebar fixed inset-y-3 left-3 z-50 flex w-[min(260px,85vw)] flex-col transition-opacity duration-150 ease-out md:transition-[width] md:relative md:inset-auto md:z-20 md:m-4 md:mr-0",
            isCollapsed ? "sidebar-compact md:w-[72px]" : "md:w-[260px]",
            isMobileOpen ? "opacity-100" : "invisible opacity-0 md:visible md:opacity-100",
          ].join(" ")}
        >
          <Glass />
          {/* Collapse toggle */}
          <button
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute -right-3 top-6 hidden size-7 place-items-center rounded-full before:absolute before:-inset-2 border border-border bg-card text-muted-foreground shadow-sm transition hover:text-foreground md:grid z-10"
            onClick={() => { setIsWorkspaceDropdownOpen(false); setIsCollapsed(v => !v); }}
            type="button"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronLeft className="h-3 w-3" />
            )}
          </button>

          <button type="button" aria-label="Close navigation" onClick={() => setIsMobileOpen(false)}
            className="absolute right-2 top-3 z-10 grid size-11 place-items-center rounded-full hover:bg-secondary md:hidden">
            <X size={18} />
          </button>
          {/* Workspace Switcher Top Section */}
          <div className="relative p-3 pr-12 md:pr-3" ref={workspaceDropdownRef}>
            <button
              ref={workspaceTrigger}
              aria-label="Workspace menu" title={activeWorkspace?.name ?? "Workspace menu"} aria-expanded={isWorkspaceDropdownOpen}
              onClick={() => {
                setIsCollapsed(false);
                setIsWorkspaceDropdownOpen(!isWorkspaceDropdownOpen);
              }}
              className={[
                "flex w-full items-center gap-3 rounded-full min-h-11 p-2 text-left transition hover:bg-secondary",
                isCollapsed ? "justify-center" : "justify-between",
              ].join(" ")}
            >
              <div className="flex min-w-0 items-center gap-3">
                <LogoMark />
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activeWorkspace?.name ?? (activeWorkspaceId === null ? "Personal" : "Workspace")}
                    </p>
                    <p className="truncate text-xs font-medium text-muted-foreground">
                      {activeWorkspace?.role ?? (activeWorkspaceId === null ? "Private" : "Switch workspace")}
                    </p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
            </button>

            {/* Workspace Dropdown */}
            {!isCollapsed && isWorkspaceDropdownOpen && (
              <div className="glass-host glass-menu absolute max-h-[calc(100dvh-120px)] overflow-y-auto left-3 right-3 top-[calc(100%-4px)] z-50 p-2 animate-in fade-in zoom-in-95 duration-200">
                <Glass />
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Workspaces
                </div>
                <div className="max-h-48 overflow-y-auto">
                  {[{ id: null, name: "Personal", description: "Your private workspace" }, ...workspaces].map((ws) => {
                    const isActive = ws.id === activeWorkspaceId;
                    return (
                      <button 
                        key={ws.id ?? "personal"}
                        aria-current={isActive ? "true" : undefined}
                        onClick={() => handleSwitchWorkspace(ws.id)}
                        className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-sm font-medium ${isActive ? "text-foreground bg-secondary/50" : "text-muted-foreground transition hover:bg-secondary hover:text-foreground"}`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <div aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground">{ws.name.charAt(0).toUpperCase()}</div>
                          <span className="min-w-0 text-left">
                            <span className="block truncate text-foreground">{ws.name}</span>
                            <span className="line-clamp-2 wrap-anywhere text-xs font-normal leading-4 text-muted-foreground">
                              {ws.description?.trim() || "Tasks, notes and project pages"}
                            </span>
                          </span>
                        </div>
                        {isActive && <div className="ml-1 size-2 shrink-0 rounded-full bg-primary" />}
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

          {pathname !== "/" && (
            <div className="hidden px-3 pb-1 md:block">
              <BackButton label={!isCollapsed} />
            </div>
          )}

          {/* Nav */}
          <nav aria-label="Workspace navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-2 custom-scrollbar">
            
            {/* Core Navigation */}
            <div className="space-y-0.5">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.href ? pathname === item.href || pathname.startsWith(item.href + "/") : false;

                const sharedClass = [
                  "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive 
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  isCollapsed ? "md:justify-center md:px-0" : "",
                ].join(" ");

                const content = (
                  <>
                    <Icon className="size-[18px] shrink-0" />
                    <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                      {item.label}
                    </span>
                  </>
                );

                return (
                  <div key={item.label} className="relative">
                    {item.href ? (
                      <Link href={item.href} title={isCollapsed ? item.label : undefined} aria-label={item.label} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                        <NavigationProgress />
                        {content}
                      </Link>
                    ) : (
                      <button type="button" className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                        {content}
                      </button>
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
                        "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link title={isCollapsed ? item.title : undefined} aria-label={item.title} key={`fav-${item.id}`} href={`/pages-spaces/${item.spaceId}/pages/${item.id}`} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                          <NavigationProgress />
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
                        "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link title={isCollapsed ? item.title : undefined} aria-label={item.title} key={`rec-${item.id}`} href={`/pages-spaces/${item.spaceId}/pages/${item.id}`} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                          <NavigationProgress />
                          <FileText className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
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
                        "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        isCollapsed ? "md:justify-center md:px-0" : "",
                      ].join(" ");
                      return (
                        <Link title={isCollapsed ? item.name : undefined} aria-label={item.name} key={`spc-${item.id}`} href={`/pages-spaces/${item.id}`} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                          <NavigationProgress />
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
                  "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  isCollapsed ? "md:justify-center md:px-0" : "",
                ].join(" ");
                return (
                  <Link key={item.label} href={item.href} title={isCollapsed ? item.label : undefined} aria-label={item.label} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                    <NavigationProgress />
                    <Icon className="h-[18px] w-[18px] shrink-0 text-current" />
                    <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                      {item.label}
                    </span>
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
                    "liquid-nav group relative flex h-11 w-full items-center gap-3 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    isCollapsed ? "md:justify-center md:px-0" : "",
                  ].join(" ");

                  return (
                    <Link key={app.id} title={isCollapsed ? app.appName : undefined} aria-label={app.appName} href={`/ai-apps/${app.id}`} className={sharedClass} aria-current={isActive ? "page" : undefined} onClick={() => setIsMobileOpen(false)}>
                      <NavigationProgress />
                      <AppIcon {...app} />
                      <span className={["min-w-0 flex-1 truncate text-left", isCollapsed ? "md:hidden" : ""].join(" ")}>
                        {app.appName}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
            
            {/* Added spacing at the bottom so it doesn't collide with the user profile */}
            <div className="h-4" />
          </nav>

          <Inbox collapsed={isCollapsed}/>
          {hydrated && <UserProfileSidebar isCollapsed={isCollapsed} />}
        </aside>

        {/* Main content */}
        <section inert={isMobileOpen} className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Mobile header */}
          <header className="glass-host liquid-mobile shrink-0 sticky top-0 z-30 mx-3 my-2 rounded-full p-2 md:hidden">
            <Glass />
            <div className="flex items-center justify-between gap-2">
              <button
                ref={drawerTrigger}
                aria-expanded={isMobileOpen}
                aria-controls="workspace-sidebar"
                aria-label="Open sidebar"
                className="grid size-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition hover:bg-secondary"
                onClick={() => setIsMobileOpen(true)}
                type="button"
              >
                <Menu className="h-5 w-5" />
              </button>
              {pathname !== "/" && <BackButton />}
              <div className="min-w-0 flex-1 text-center">
                <p className="line-clamp-2 wrap-anywhere text-[15px] leading-5 font-semibold text-foreground">{mobileTitle}</p>
              </div>
              <Link href="/calendar" aria-label="Open calendar" title="Open calendar" className="grid size-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition hover:bg-secondary">
                <CalendarDays className="h-5 w-5" />
                <NavigationProgress />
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
    <div aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
      <span className="text-xs font-bold">Z</span>
    </div>
  );
}
