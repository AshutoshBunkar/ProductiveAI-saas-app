"use client";

import { ActivityDots, LoadingSkeleton } from "@/app/components/Loading";
import { useEffect, useState } from "react";
import { Glass } from "./Glass";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  ArrowUpRight, Bot, CalendarDays, CheckCircle2, ChevronRight, Columns3,
  FileText, FolderOpen, PenTool, Plus, Search, StickyNote,
} from "lucide-react";
import { useNotesSync } from "@/features/notes/hooks/useNotesSync";
import { useNotesStore } from "@/features/notes/store";
import { useBoardDocuments } from "@/features/whiteboard/useBoardDocuments";
import { useWhiteboardStore } from "@/features/whiteboard/store";
import {
  localKey, recentItems, taskHref, taskSummary,
  type DashboardData, type RecentItem,
} from "./dashboardData";

const icons = { Note: StickyNote, Whiteboard: PenTool, Page: FileText, Space: FolderOpen, Board: Columns3, Task: CheckCircle2 };
const panel = "min-w-0 dashboard-panel border border-border bg-card";
const action = "glass-host liquid-action";
const tabs = ["Upcoming", "Today", "Overdue", "All open"] as const;
type Tab = typeof tabs[number];

function Agenda({ data, now }: { data: DashboardData; now: Date }) {
  const [tab, setTab] = useState<Tab>("Upcoming");
  const [limit, setLimit] = useState(6);
  const stats = taskSummary(data.tasks, now);
  const today = format(now, "yyyy-MM-dd");
  const entries = tab === "Upcoming" ? stats.agenda : tab === "Today" ? stats.today :
    (tab === "Overdue" ? stats.overdue : stats.open).map(task => ({
      task, day: task.dueDate ?? task.scheduledDate,
      labels: [task.dueDate ? "Due" : task.scheduledDate ? "Scheduled" : "Undated"],
    }));

  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <h2 className="workspace-heading">{data.workspaceId ? "Team tasks" : "My tasks"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{stats.completed} of {stats.total} completed · {stats.open.length} open</p>
          <button onClick={() => { setTab("Overdue"); setLimit(6); }} className={`mt-2 text-sm font-semibold hover:underline ${stats.overdue.length ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground"}`}>
            {stats.overdue.length} overdue
          </button>
        </div>
        <div className="relative grid size-20 place-items-center" aria-label="Task completion">
          <svg aria-hidden="true" viewBox="0 0 80 80" className="absolute inset-0 -rotate-90 fill-none stroke-[7]">
            <circle cx="40" cy="40" r="35" className="stroke-secondary" />
            {stats.progress > 0 && <circle cx="40" cy="40" r="35" pathLength="100" strokeDasharray={`${stats.progress} 100`} strokeLinecap="round" className="stroke-primary" />}
          </svg>
          <span className="font-semibold tabular-nums">{stats.total ? stats.progress + "%" : "—"}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-border px-3 pb-3 sm:px-5">
        {tabs.map(label => (
          <button key={label} aria-pressed={tab === label} onClick={() => { setTab(label); setLimit(6); }}
            className="min-h-11 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-secondary aria-pressed:bg-accent aria-pressed:text-accent-foreground">
            {label}{label === "Today" && ` (${stats.today.length})`}
          </button>
        ))}
      </div>
      {!entries.length && (
        <div className="px-6 py-10 text-center text-sm text-muted-foreground">
          <CalendarDays className="mx-auto mb-3 size-7 text-primary" />
          {tab === "Overdue" ? "No overdue tasks." : tab === "Today" ? "Nothing planned for today." :
            tab === "All open" ? "No open tasks." : "No upcoming dates or reminders."}
          {tab === "Upcoming" && !!stats.open.length && <button onClick={() => setTab("All open")} className="ml-2 font-medium text-primary hover:underline">View open tasks</button>}
        </div>
      )}
      {entries.slice(0, limit).map(({ task, day, labels }) => (
        <Link key={task.id + "-" + day} href={taskHref(task)}
          className="flex items-center gap-3 border-b border-border px-5 py-3.5 hover:bg-secondary sm:px-6">
          <span className={`w-14 shrink-0 text-sm font-semibold tabular-nums ${day && day < today ? "text-rose-700 dark:text-rose-300" : "text-foreground"}`}>
            {!day ? "—" : day === today ? "Today" : format(parseISO(day), day.slice(0,4) === today.slice(0,4) ? "d MMM" : "d MMM yy")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{task.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{labels.join(" · ")} · {task.boardId ? "Kanban" : "Calendar"}</p>
          </div>
          <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${task.priority === "urgent" ? "bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300" : task.priority === "high" ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200" : "bg-secondary text-secondary-foreground"}`}>{task.priority}</span>
          <ChevronRight className="hidden size-4 text-muted-foreground sm:block" />
        </Link>
      ))}
      <footer className="flex items-center justify-between p-5 text-sm font-medium text-primary">
        <Link href="/calendar" className="inline-flex items-center gap-2 hover:underline">Open calendar <ArrowUpRight className="size-4" /></Link>
        {entries.length > limit && <button onClick={() => setLimit(limit + 6)}>Show more</button>}
      </footer>
    </section>
  );
}

export function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [now, setNow] = useState<Date>();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [limit, setLimit] = useState(6);
  const [creating, setCreating] = useState<"notes" | "whiteboard" | null>(null);
  const busy = creating !== null;
  const [error, setError] = useState("");
  const { userId, workspaceId } = data;
  const boardSync = useBoardDocuments(userId, workspaceId);
  const boards = useWhiteboardStore(state => state.whiteboards);
  const boardItems: RecentItem[] | undefined = boardSync.ready && boardSync.status !== "Workspace changed" ? boards.map(b => ({
    id: b.id, type: "Whiteboard", title: b.name, timestamp: Date.parse(b.updatedAt),
    href: "/whiteboard?item=" + encodeURIComponent(b.id),
  })) : undefined;
  const notesSync = useNotesSync(userId, workspaceId);
  const notes = useNotesStore(state => state.notes);
  const available = notesSync.ready && !["Workspace changed", "Storage unavailable"].includes(notesSync.status);
  const noteItems: RecentItem[] | undefined = available ? notes.filter(n => !n.isDeleted).map(n => ({
    id: n.id, type: "Note", title: n.title || "Untitled",
    href: "/notes?item=" + encodeURIComponent(n.id), timestamp: Date.parse(n.updatedAt),
  })) : undefined;

  useEffect(() => {
    const sync = () => setNow(new Date());
    const refresh = () => { setCreating(null); sync(); router.refresh(); };
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setNow(new Date());
      if (workspaceId) router.refresh();
    }, 30000);
    sync();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", sync);
    };
  }, [router, userId, workspaceId]);

  async function createLocal(area: "notes" | "whiteboard") {
    setCreating(area);
    setError("");
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store" });
      if (!response.ok || (await response.json()).activeWorkspaceId !== workspaceId) {
        router.refresh();
        throw new Error();
      }
      if (area === "whiteboard") {
        if (useWhiteboardStore.persist.getOptions().name !== localKey(area, userId, workspaceId)) throw new Error();
      } else if (useNotesStore.persist.getOptions().name !== localKey(area, userId, workspaceId)) {
        throw new Error();
      }
      const id = area === "notes" ? useNotesStore.getState().createNote() : useWhiteboardStore.getState().createWhiteboard();
      router.push(`/${area}?item=${encodeURIComponent(id)}`);
    } catch {
      setError("Could not create the item. Check the selected workspace and browser storage, then retry.");
      setCreating(null);
    }
  }

  const items = recentItems(data, [...(noteItems ?? []), ...(boardItems ?? [])]);
  const results = items.filter(item => (kind === "All" || item.type === kind) &&
    item.title.toLowerCase().includes(query.trim().toLowerCase()));
  const metrics = [
    { name: "Boards", count: data.boards.length, href: "/tasks", icon: Columns3 },
    { name: "Notes", count: noteItems?.length, href: "/notes", icon: StickyNote },
    { name: "Whiteboards", count: boardItems?.length, href: "/whiteboard", icon: PenTool },
    { name: "Spaces", count: data.spaces.length, href: "/pages-spaces", icon: FolderOpen },
    { name: "Saved chats", count: data.chatCount, href: "/ai-assistant", icon: Bot },
  ];
  return (
    <main className="min-h-0 flex-1 dashboard overflow-y-auto text-foreground">
      <div className="dashboard-content mx-auto max-w-(--workspace-width) space-y-5 pb-8 md:pt-4">
        <header className="dashboard-scene relative isolate overflow-hidden rounded-(--radius-dock) p-5 text-white sm:p-8">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-white">
              <span className="max-w-[45%] truncate">{data.workspaceName}</span>
              <span aria-hidden="true">/</span>
              <span>Dashboard</span>
              {now && <span className="hidden sm:inline">· {format(now, "EEEE, d MMMM yyyy")}</span>}
            </p>
            <h1 className="mt-2 workspace-hero wrap-anywhere">{now ? now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening" : "Welcome"}{data.firstName && ", " + data.firstName}</h1>
            <p className="mt-1 text-xs sm:hidden">{now && format(now, "EEEE, d MMMM yyyy")}</p>
            <p className="workspace-caption max-w-[45ch] text-white">
              Check upcoming tasks, capture ideas in notes or whiteboards, and pick up where you left off.
            </p>
          </div>
          <div className="liquid-actions mt-5 flex flex-wrap gap-2">
            <Link href="/calendar?new=task" className="liquid-action liquid-primary"><Plus className="size-4"/>New task</Link>
            <button className={action} disabled={busy || !available} aria-busy={creating === "notes"} onClick={() => createLocal("notes")}><Glass />{creating === "notes" ? <ActivityDots /> : <StickyNote className="size-4"/>}New note</button>
            <button className={action} disabled={busy || !boardItems} aria-busy={creating === "whiteboard"} onClick={() => createLocal("whiteboard")}><Glass />{creating === "whiteboard" ? <ActivityDots /> : <PenTool className="size-4"/>}New whiteboard</button>
            <Link href="/ai-assistant" className={action}><Glass /><Bot className="size-4"/>Ask AI</Link>
          </div>
        </header>
        {error && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
        <div>
          <nav aria-label="Workspace overview" className="dashboard-metrics grid gap-3">
            {metrics.map(({ name, count, href, icon: Icon }) => (
              <Link key={name} href={href} className={panel + " flex items-center gap-3 p-4 transition hover:border-ring"}>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary"><Icon className="size-5" /></span>
                <div><p className="text-xl font-semibold tabular-nums">{count ?? "—"}</p><p className="text-xs text-muted-foreground">{name}</p></div>
              </Link>
            ))}
          </nav>
          <p className="mt-2 text-xs text-muted-foreground">Notes · {notesSync.status} {notesSync.status === "Local only" && <button className="underline" onClick={notesSync.retry}>Retry</button>} · Whiteboards · {boardSync.status}</p>
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          {now ? <Agenda data={data} now={now} /> : <div className={panel + " p-6"}><LoadingSkeleton kind="agenda" /></div>}
          <section className={panel + " p-5 sm:p-6"}>
            <h2 className="workspace-heading">Recently updated</h2>
            <div className="my-4 flex flex-wrap gap-2">
              <label className="glass-host liquid-search relative flex min-w-32 flex-1 items-center gap-2 rounded-full border border-border px-3">
                <Glass />
                <Search className="size-4 text-muted-foreground" />
                <input type="search" aria-label="Search items by title" placeholder="Search by title" className="h-11 w-full min-w-0 text-sm placeholder:text-muted-foreground focus:outline-none" value={query} onChange={e => { setQuery(e.target.value); setLimit(6); }} />
              </label>
              <select aria-label="Filter by type" className="min-h-11 rounded-full border border-border bg-card px-3 text-sm" value={kind} onChange={e => { setKind(e.target.value); setLimit(6); }}>
                {["All", ...Object.keys(icons)].map(type => <option key={type}>{type}</option>)}
              </select>
            </div>
            {!results.length && <p className="py-8 text-center text-sm text-muted-foreground">{query || kind !== "All" ? "No matching items." : "Your recent work will appear here."}</p>}
            {results.slice(0, limit).map(item => {
              const Icon = icons[item.type];
              return <Link key={item.type + item.id} href={item.href} className="flex items-center gap-3 rounded-2xl px-2 py-3 hover:bg-secondary">
                <Icon className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.type}</p></div>
                <time className="text-xs text-muted-foreground" dateTime={new Date(item.timestamp).toISOString()}>{now && format(item.timestamp, "d MMM, HH:mm")}</time>
              </Link>;
            })}
            {results.length > limit && <button className="mt-3 text-sm font-medium text-primary" onClick={() => setLimit(limit + 6)}>Show more</button>}
          </section>
        </div>
      </div>
    </main>
  );
}
