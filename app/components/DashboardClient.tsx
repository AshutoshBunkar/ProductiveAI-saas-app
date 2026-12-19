"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  ArrowUpRight, Bot, CalendarDays, CheckCircle2, ChevronRight, Columns3,
  FileText, FolderOpen, PenTool, Plus, Search, StickyNote,
} from "lucide-react";
import { useNotesSync } from "@/features/notes/hooks/useNotesSync";
import { useNotesStore } from "@/features/notes/store";
import { useWhiteboardStore } from "@/features/whiteboard/store";
import {
  localItems, localKey, recentItems, taskHref, taskSummary,
  type DashboardData, type RecentItem,
} from "./dashboardData";

const icons = { Note: StickyNote, Whiteboard: PenTool, Page: FileText, Space: FolderOpen, Board: Columns3, Task: CheckCircle2 };
const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm";
const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50";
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
          <h2 className="text-lg font-semibold tracking-tight">My tasks</h2>
          <p className="mt-1 text-sm text-slate-500">{stats.completed} of {stats.total} completed · {stats.open.length} open</p>
          <button onClick={() => { setTab("Overdue"); setLimit(6); }} className={`mt-2 text-sm font-semibold hover:underline ${stats.overdue.length ? "text-rose-700" : "text-slate-500"}`}>
            {stats.overdue.length} overdue
          </button>
        </div>
        <div className="relative grid size-20 place-items-center" aria-label="Task completion">
          <svg aria-hidden="true" viewBox="0 0 80 80" className="absolute inset-0 -rotate-90 fill-none stroke-[7]">
            <circle cx="40" cy="40" r="35" className="stroke-indigo-50" />
            {stats.progress > 0 && <circle cx="40" cy="40" r="35" pathLength="100" strokeDasharray={`${stats.progress} 100`} strokeLinecap="round" className="stroke-indigo-600" />}
          </svg>
          <span className="font-semibold tabular-nums">{stats.total ? stats.progress + "%" : "—"}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 sm:px-5">
        {tabs.map(label => (
          <button key={label} aria-pressed={tab === label} onClick={() => { setTab(label); setLimit(6); }}
            className="border-b-2 border-transparent px-2 py-3 text-sm font-medium text-slate-500 hover:text-slate-900 aria-pressed:border-indigo-600 aria-pressed:text-indigo-700">
            {label}{label === "Today" && ` (${stats.today.length})`}
          </button>
        ))}
      </div>
      {!entries.length && (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          <CalendarDays className="mx-auto mb-3 size-7 text-indigo-400" />
          {tab === "Overdue" ? "No overdue tasks." : tab === "Today" ? "Nothing planned for today." :
            tab === "All open" ? "No open tasks." : "No upcoming dates or reminders."}
          {tab === "Upcoming" && !!stats.open.length && <button onClick={() => setTab("All open")} className="ml-2 font-medium text-indigo-700 hover:underline">View open tasks</button>}
        </div>
      )}
      {entries.slice(0, limit).map(({ task, day, labels }) => (
        <Link key={task.id + "-" + day} href={taskHref(task)}
          className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 hover:bg-slate-50 sm:px-6">
          <span className={`w-14 shrink-0 text-sm font-semibold tabular-nums ${day && day < today ? "text-rose-700" : "text-slate-700"}`}>
            {!day ? "—" : day === today ? "Today" : format(parseISO(day), day.slice(0,4) === today.slice(0,4) ? "d MMM" : "d MMM yy")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{task.title}</p>
            <p className="mt-1 text-xs text-slate-500">{labels.join(" · ")} · {task.boardId ? "Kanban" : "Calendar"}</p>
          </div>
          <span className={`rounded-md px-2 py-1 text-xs font-medium capitalize ${task.priority === "urgent" ? "bg-rose-50 text-rose-700" : task.priority === "high" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{task.priority}</span>
          <ChevronRight className="hidden size-4 text-slate-400 sm:block" />
        </Link>
      ))}
      <footer className="flex items-center justify-between p-5 text-sm font-medium text-indigo-700">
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [local, setLocal] = useState<{ boards: RecentItem[] | null }>();
  const { userId, workspaceId } = data;
  const notesSync = useNotesSync(userId, workspaceId);
  const notes = useNotesStore(state => state.notes);
  const available = notesSync.ready && !["Workspace changed", "Storage unavailable"].includes(notesSync.status);
  const noteItems: RecentItem[] | undefined = available ? notes.filter(n => !n.isDeleted).map(n => ({
    id: n.id, type: "Note", title: n.title || "Untitled",
    href: "/notes?item=" + encodeURIComponent(n.id), timestamp: Date.parse(n.updatedAt),
  })) : undefined;

  useEffect(() => {
    const read = (area: "whiteboard") => {
      try { return localItems(area, localStorage.getItem(localKey(area, userId, workspaceId))); }
      catch { return null; }
    };
    const sync = () => {
      setNow(new Date());
      setLocal({ boards: read("whiteboard") });
    };
    const refresh = () => { setBusy(false); sync(); router.refresh(); };
    const timer = window.setInterval(() => setNow(new Date()), 30000);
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
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store" });
      if (!response.ok || (await response.json()).activeWorkspaceId !== workspaceId) {
        router.refresh();
        throw new Error();
      }
      if (area === "whiteboard") {
        const { persist } = useWhiteboardStore;
        persist.setOptions({ name: localKey(area, userId, workspaceId) });
        await persist.rehydrate();
        if (!persist.hasHydrated()) throw new Error();
      } else if (useNotesStore.persist.getOptions().name !== localKey(area, userId, workspaceId)) {
        throw new Error();
      }
      const id = area === "notes" ? useNotesStore.getState().createNote() : useWhiteboardStore.getState().createWhiteboard();
      router.push(`/${area}?item=${encodeURIComponent(id)}`);
    } catch {
      setError("Could not create the item. Check the selected workspace and browser storage, then retry.");
      setBusy(false);
    }
  }

  const items = recentItems(data, [...(noteItems ?? []), ...(local?.boards ?? [])]);
  const results = items.filter(item => (kind === "All" || item.type === kind) &&
    item.title.toLowerCase().includes(query.trim().toLowerCase()));
  const metrics = [
    { name: "Boards", count: data.boards.length, href: "/tasks", icon: Columns3, color: "bg-emerald-50 text-emerald-700" },
    { name: "Notes", count: noteItems?.length, href: "/notes", icon: StickyNote, color: "bg-rose-50 text-rose-700" },
    { name: "Whiteboards", count: local?.boards?.length, href: "/whiteboard", icon: PenTool, color: "bg-orange-50 text-orange-700" },
    { name: "Spaces", count: data.spaces.length, href: "/pages-spaces", icon: FolderOpen, color: "bg-sky-50 text-sky-700" },
    { name: "Saved chats", count: data.chatCount, href: "/ai-assistant", icon: Bot, color: "bg-violet-50 text-violet-700" },
  ];
  return (
    <main className="min-h-0 flex-1 overflow-y-auto text-slate-950">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-7 lg:p-9">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-indigo-700">{data.workspaceName} / Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{now ? now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening" : "Welcome"}{data.firstName && ", " + data.firstName}</h1>
            <p className="mt-1 text-sm text-slate-500">{now && format(now, "EEEE, d MMMM yyyy")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/calendar?new=task" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"><Plus className="size-4"/>New task</Link>
            <button className={action} disabled={busy || !available} onClick={() => createLocal("notes")}><StickyNote className="size-4"/>New note</button>
            <button className={action} disabled={busy} onClick={() => createLocal("whiteboard")}><PenTool className="size-4"/>New whiteboard</button>
            <Link href="/ai-assistant" className={action}><Bot className="size-4"/>Ask AI</Link>
          </div>
        </header>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div>
          <nav aria-label="Workspace overview" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {metrics.map(({ name, count, href, icon: Icon, color }) => (
              <Link key={name} href={href} className={panel + " flex items-center gap-3 p-4 transition hover:border-indigo-300"}>
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="size-5" /></span>
                <div><p className="text-xl font-semibold tabular-nums">{count ?? "—"}</p><p className="text-xs text-slate-500">{name}</p></div>
              </Link>
            ))}
          </nav>
          <p className="mt-2 text-xs text-slate-500">Notes · {notesSync.status} {notesSync.status === "Local only" && <button className="underline" onClick={notesSync.retry}>Retry</button>} · Whiteboards are saved in this browser. {local && !local.boards && "Whiteboards could not be read."}</p>
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          {now ? <Agenda data={data} now={now} /> : <div className={panel + " p-6"}>Loading tasks…</div>}
          <section className={panel + " p-5 sm:p-6"}>
            <h2 className="text-lg font-semibold tracking-tight">Recently updated</h2>
            <div className="my-4 flex flex-wrap gap-2">
              <label className="flex min-w-32 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3">
                <Search className="size-4 text-slate-400" />
                <input type="search" aria-label="Search items by title" placeholder="Search by title" className="h-10 w-full min-w-0 text-sm" value={query} onChange={e => { setQuery(e.target.value); setLimit(6); }} />
              </label>
              <select aria-label="Filter by type" className="rounded-lg border border-slate-200 px-2 py-2 text-sm" value={kind} onChange={e => { setKind(e.target.value); setLimit(6); }}>
                {["All", ...Object.keys(icons)].map(type => <option key={type}>{type}</option>)}
              </select>
            </div>
            {!results.length && <p className="py-8 text-center text-sm text-slate-500">{query || kind !== "All" ? "No matching items." : "Your recent work will appear here."}</p>}
            {results.slice(0, limit).map(item => {
              const Icon = icons[item.type];
              return <Link key={item.type + item.id} href={item.href} className="flex items-center gap-3 rounded-lg py-3 hover:bg-slate-50">
                <Icon className="size-5 shrink-0 text-slate-500" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="text-xs text-slate-500">{item.type}</p></div>
                <time className="text-xs text-slate-500" dateTime={new Date(item.timestamp).toISOString()}>{now && format(item.timestamp, "d MMM, HH:mm")}</time>
              </Link>;
            })}
            {results.length > limit && <button className="mt-3 text-sm font-medium text-indigo-700" onClick={() => setLimit(limit + 6)}>Show more</button>}
          </section>
        </div>
      </div>
    </main>
  );
}
