"use client";

import { InlineActivity } from "@/app/components/Loading";
import { Glass } from "@/app/components/Glass";

import { useEffect, useState } from "react";
import { ArrowUpRight, Pin, PinOff, Search, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createGeneratedApp, generateAppConfig, togglePinGeneratedApp, deleteGeneratedApp } from "../actions";
import { colors, kindNames, starters, type Blueprint, type AppSummary } from "../config";
import { AppIcon } from "./AppIcon";

export default function AITemplateBuilderView({initialApps,loadError}:{initialApps:AppSummary[]; loadError:string}) {
  const [prompt,setPrompt] = useState("");
  const [plan,setPlan] = useState<Blueprint>();
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !document.querySelector('[role="dialog"], dialog[open]')) router.refresh();
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [router]);

  async function run(action:string, job:()=>Promise<void>) {
    if (busy) return;
    setBusy(action);
    setError("");
    try { await job(); }
    catch { setError("Connection interrupted. Refresh the library before retrying."); }
    finally { setBusy(""); }
  }

  function generate() {
    void run("generate",async()=>{
      const response = await generateAppConfig(prompt);
      if (!response.success) return setError(response.error);
      setPlan(response.plan);
    });
  }

  function create() {
    if (!plan) return;
    void run("create",async()=>{
      const result = await createGeneratedApp(plan);
      if (!result.success) return setError(result.error);
      router.push("/ai-apps/"+result.id);
    });
  }

  function manage(app:AppSummary, remove=false) {
    if (remove && !confirm('Permanently delete "' + app.appName + '" and all its entries?')) return;
    void run(String(app.id),async()=>{
      const result = remove ? await deleteGeneratedApp(app.id) : await togglePinGeneratedApp(app.id,!app.isPinned);
      if (!result.success) return setError(result.error);
      window.dispatchEvent(new Event("app-library-change"));
      router.refresh();
    });
  }

  const query = search.trim().toLowerCase();
  const filtered = initialApps.filter(a=>(a.appName+" "+(a.description??"")).toLowerCase().includes(query));
  return (
    <main className="ai-view min-h-0 flex-1 overflow-y-auto">
      <div className="ai-library mx-auto max-w-(--workspace-width) space-y-6">
        <header className="editor-banner workspace-banner">
          <h1 className="workspace-title">AI App Builder</h1>
          <p className="workspace-caption max-w-lg">Build a tracker with tables, checklists, calendars or boards. Team workspace apps are shared with all members.</p>
        </header>
        <section className="ai-panel space-y-4">
          {!plan ? <>
            <label htmlFor="prompt" className="text-xl font-medium tracking-tight">What do you want to track?</label>
            <textarea id="prompt" value={prompt} disabled={!!busy} onChange={e=>setPrompt(e.target.value)}
              maxLength={500} className="ai-field mt-3 block min-h-28 w-full resize-y p-4 text-base leading-relaxed"
              placeholder="Build a study planner with a revision checklist, an exam calendar and space for notes." />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{prompt.length} / 500</span>
              <button className="ai-primary" disabled={!!busy || !prompt.trim()} onClick={generate}>
                {busy==="generate" ? <InlineActivity label="Designing app" /> : <><Sparkles size={16}/>Preview with Gemini</>}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="mr-1 text-sm text-muted-foreground">Start without AI</span>
              {starters.map(s=><button key={s.appName} disabled={!!busy} onClick={()=>{setPlan(s);setError("");}}
                className="ai-secondary">
                <AppIcon {...s}/>{s.appName}
              </button>)}
            </div>
          </> : <>
            <div className="flex items-center gap-3">
              <AppIcon {...plan}/>
              <input aria-label="App name" className="ai-field min-w-0 flex-1 p-3 text-lg font-medium"
                maxLength={80} value={plan.appName} onChange={e=>setPlan({...plan,appName:e.target.value})}/>
            </div>
            <p className="text-sm text-muted-foreground">{plan.description}</p>
            <div className="flex flex-wrap gap-3">{colors.map(color=><button key={color} aria-label={"Choose "+color}
              aria-pressed={plan.color===color} onClick={()=>setPlan({...plan,color})}
              style={{backgroundColor:color}} className="size-11 rounded-full ring-offset-card aria-pressed:ring-2 aria-pressed:ring-ring aria-pressed:ring-offset-2"/>)}</div>
            <ul className="divide-y divide-border rounded-2xl border border-border">
              {plan.sections.map((s,i)=><li key={i} className="wrap-anywhere p-4 text-sm">
                <span className="mr-2 font-semibold">{s.title}</span><span className="text-muted-foreground">{kindNames[s.type]}</span>
                {s.type!=="notes" && <p className="mt-1 text-xs text-muted-foreground">{s.columns.join(" · ")}</p>}
              </li>)}
            </ul>
            <div className="flex justify-end gap-4">
              <button className="ai-secondary" disabled={!!busy} onClick={()=>{setPlan(undefined);setError("");}}>Back</button>
              <button className="ai-primary" disabled={!!busy || !plan.appName.trim()} onClick={create}>
                {busy==="create" ? <InlineActivity label="Creating app" /> : "Create app"}
              </button>
            </div>
          </>}
        </section>
        {error && <p role="alert" className="ai-error">{error}</p>}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="workspace-heading">Your apps <span className="text-sm font-normal text-muted-foreground"> · {initialApps.filter(a=>a.isPinned).length}/3 pinned</span></h2>
            <label className="glass-host liquid-search relative flex h-11 max-w-full items-center gap-2 rounded-full border border-border px-4">
              <Glass />
              <Search size={15}/><input type="search" aria-label="Search apps" placeholder="Search apps" className="min-w-0 text-sm outline-none"
                value={search} onChange={e=>setSearch(e.target.value)}/>
            </label>
          </div>
          {loadError ? <p role="alert" className="ai-error">{loadError} <button onClick={()=>router.refresh()} className="underline">Retry</button></p>
            : !filtered.length && <p className="rounded-[24px] border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{query?"No matching apps.":"Your first app will appear here."}</p>}
          <div className="ai-app-grid grid gap-4">
            {filtered.map(app=><article key={app.id} className="ai-panel flex min-w-0 flex-col transition-colors hover:border-ring">
              <div className="flex items-center gap-3">
                <span className="ai-app-icon"><AppIcon {...app}/></span>
                <button className="ai-icon ml-auto" aria-label={(app.isPinned?"Unpin ":"Pin ")+app.appName}
                  disabled={!!busy} onClick={()=>manage(app)}>{app.isPinned?<PinOff size={17}/>:<Pin size={17}/>}</button>
                <button className="ai-icon ai-delete" aria-label={"Delete "+app.appName} disabled={!!busy}
                  onClick={()=>manage(app,true)}><Trash2 size={17}/></button>
              </div>
              <Link className="mt-4 flex items-center justify-between gap-2 wrap-anywhere text-lg font-medium hover:underline" href={"/ai-apps/"+app.id}>
                <span className="min-w-0">{app.appName}</span><ArrowUpRight size={17} className="shrink-0"/>
              </Link>
              <p className="mt-2 wrap-anywhere line-clamp-3 text-sm text-muted-foreground">{app.description}</p>
              {app.isPinned && <span className="mt-3 self-start rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">Pinned to sidebar</span>}
            </article>)}
          </div>
        </section>
      </div>
    </main>
  );
}
