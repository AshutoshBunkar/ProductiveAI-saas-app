"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import Link from "next/link";
import type { Preferences } from "@/app/settings/preferences";

type InboxData = {
  theme: Preferences["theme"];
  reminders: {id:number; title:string; date:string; time:string|null}[];
  invites: {id:number; name:string; token:string}[];
};

export default function Inbox({collapsed}: {collapsed: boolean}) {
  const [data,setData] = useState<InboxData>();
  const [failed,setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    let request: AbortController | undefined;
    const media = matchMedia("(prefers-color-scheme: dark)");
    let theme: Preferences["theme"] = "system";
    function apply() {
      document.documentElement.dataset.theme = theme==="system" ? (media.matches ? "dark" : "light") : theme;
    }
    function change(e: Event) {
      theme = (e as CustomEvent).detail;
      apply();
    }
    async function refresh() {
      if (document.hidden) return;
      request?.abort();
      const {signal} = request = new AbortController();
      try {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const res = await fetch("/api/settings/notifications?timeZone="+encodeURIComponent(zone),{signal,cache:"no-store"});
        if (!res.ok) throw new Error();
        const inbox: InboxData = await res.json();
        if (signal.aborted) return;
        theme = inbox.theme;
        apply();
        setData(inbox);
        setFailed(false);
      } catch {
        if (!signal.aborted) { setFailed(true); setData(undefined); }
      }
    }
    void refresh();
    const timer = window.setInterval(refresh,60000);
    media.addEventListener("change",apply);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("preferences-changed",refresh);
    window.addEventListener("zspace-theme",change);
    return ()=>{
      request?.abort();
      clearInterval(timer);
      media.removeEventListener("change",apply);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("preferences-changed",refresh);
      window.removeEventListener("zspace-theme",change);
      delete document.documentElement.dataset.theme;
    };
  },[]);
  const count = data ? data.invites.length + data.reminders.length : 0;
  return <div className="mt-auto px-3">
    <button className="relative flex w-full items-center gap-3 min-h-11 rounded-full p-3 text-sm hover:bg-secondary"
      aria-label={"Notifications, "+count+" pending"} onClick={()=>{
        dialog.current?.showModal();
        window.dispatchEvent(new Event("preferences-changed"));
      }}>
      <Bell size={18}/>{!collapsed && "Notifications"}
      {!!count && <span className={(collapsed ? "absolute right-0 top-0" : "ml-auto")+" rounded-full bg-primary px-1.5 text-xs text-primary-foreground"}>{count}</span>}
    </button>
    <dialog ref={dialog} aria-label="Notifications" className="m-auto max-h-[80dvh] w-[min(92vw,28rem)] rounded-[28px] border border-border bg-card p-5 text-foreground shadow-xl backdrop:bg-black/40">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Notifications</h2>
        <button aria-label="Close notifications" onClick={()=>dialog.current?.close()}><X size={20}/></button>
      </header>
      <div className="space-y-3 text-sm">
        {failed ? <button onClick={()=>window.dispatchEvent(new Event("preferences-changed"))}>Could not load notifications. Retry</button>
          : !data ? "Loading…" : !count ? "No pending alerts." : null}
        {data?.invites.map(i=><div key={i.id} className="rounded-lg border border-border p-3">
          <p className="break-words">Invitation to {i.name}</p>
          <a className="font-medium text-primary" href={"/workspaces/invite/"+encodeURIComponent(i.token)}>Accept invitation and switch workspace</a>
        </div>)}
        {data?.reminders.map(r=><Link key={r.id} className="block rounded-lg border border-border p-3 hover:bg-secondary"
          href="/calendar" onClick={()=>dialog.current?.close()}>
          <p className="break-words font-medium">{r.title}</p>
          <p className="text-xs text-muted-foreground">Reminder · {r.date} {r.time}</p>
        </Link>)}
        {data && (data.reminders.length===20 || data.invites.length===20) && <p>Showing up to 20 per section.</p>}
        <Link className="block pt-2 text-primary" href="/settings?tab=notifications" onClick={()=>dialog.current?.close()}>Notification preferences</Link>
      </div>
    </dialog>
  </div>;
}
