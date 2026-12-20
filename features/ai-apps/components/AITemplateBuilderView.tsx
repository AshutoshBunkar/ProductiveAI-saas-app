"use client";

import { useState } from "react";
import { ArrowUpRight, Pin, PinOff, Search, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createGeneratedApp, generateAppConfig, togglePinGeneratedApp, deleteGeneratedApp } from "../actions";
import { colors, kindNames, starters, type Blueprint, type AppSummary } from "../config";
import { AppIcon } from "./AppIcon";

const primary = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
export default function AITemplateBuilderView({initialApps,loadError}:{initialApps:AppSummary[]; loadError:string}) {
  const [prompt,setPrompt] = useState("");
  const [plan,setPlan] = useState<Blueprint>();
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");
  const router = useRouter();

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
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl space-y-8 p-4 md:p-8">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">AI App Builder</h1>
          <p className="mt-2 text-sm text-muted-foreground">Describe a tracker or pick a starter. Your apps are private to you in this workspace.</p>
        </header>
        <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
          {!plan ? <>
            <label htmlFor="prompt" className="font-semibold">What do you want to track?</label>
            <textarea id="prompt" value={prompt} disabled={!!busy} onChange={e=>setPrompt(e.target.value)}
              maxLength={500} className="mt-3 block min-h-28 w-full rounded-xl border bg-background p-4 text-sm"
              placeholder="Build a study planner with a revision checklist, an exam calendar and space for notes." />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{prompt.length} / 500</span>
              <button className={primary+" flex items-center gap-2"} disabled={!!busy || !prompt.trim()} onClick={generate}>
                <Sparkles size={16}/>{busy==="generate" ? "Designing…" : "Preview with Gemini"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <span className="mr-1 text-sm text-muted-foreground">Start without AI</span>
              {starters.map(s=><button key={s.appName} disabled={!!busy} onClick={()=>{setPlan(s);setError("");}}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-secondary">
                <AppIcon {...s}/>{s.appName}
              </button>)}
            </div>
          </> : <>
            <div className="flex items-center gap-3">
              <AppIcon {...plan}/>
              <input aria-label="App name" className="min-w-0 flex-1 rounded-lg border p-2 text-lg font-semibold"
                maxLength={80} value={plan.appName} onChange={e=>setPlan({...plan,appName:e.target.value})}/>
            </div>
            <p className="text-sm text-muted-foreground">{plan.description}</p>
            <div className="flex gap-2">{colors.map(color=><button key={color} aria-label={"Choose "+color}
              aria-pressed={plan.color===color} onClick={()=>setPlan({...plan,color})}
              style={{backgroundColor:color}} className="size-6 rounded-full aria-pressed:ring-2 aria-pressed:ring-offset-2"/>)}</div>
            <ul className="divide-y rounded-xl border">
              {plan.sections.map((s,i)=><li key={i} className="p-3 text-sm">
                <span className="mr-2 font-semibold">{s.title}</span><span className="text-muted-foreground">{kindNames[s.type]}</span>
                {s.type!=="notes" && <p className="mt-1 text-xs text-muted-foreground">{s.columns.join(" · ")}</p>}
              </li>)}
            </ul>
            <div className="flex justify-end gap-4">
              <button className="text-sm" disabled={!!busy} onClick={()=>{setPlan(undefined);setError("");}}>Back</button>
              <button className={primary} disabled={!!busy || !plan.appName.trim()} onClick={create}>
                {busy==="create" ? "Creating…" : "Create app"}
              </button>
            </div>
          </>}
        </section>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Your apps <span className="text-sm font-normal text-muted-foreground"> · {initialApps.filter(a=>a.isPinned).length}/3 pinned</span></h2>
            <label className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
              <Search size={15}/><input type="search" aria-label="Search apps" placeholder="Search apps" className="min-w-0 text-sm outline-none"
                value={search} onChange={e=>setSearch(e.target.value)}/>
            </label>
          </div>
          {loadError ? <p role="alert">{loadError} <button onClick={()=>router.refresh()} className="underline">Retry</button></p>
            : !filtered.length && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{query?"No matching apps.":"Your first app will appear here."}</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(app=><article key={app.id} className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <AppIcon {...app}/>
                <button className="ml-auto p-1 text-sm hover:text-primary" aria-label={(app.isPinned?"Unpin ":"Pin ")+app.appName}
                  disabled={!!busy} onClick={()=>manage(app)}>{app.isPinned?<PinOff size={17}/>:<Pin size={17}/>}</button>
                <button className="p-1 hover:text-red-600" aria-label={"Delete "+app.appName} disabled={!!busy}
                  onClick={()=>manage(app,true)}><Trash2 size={17}/></button>
              </div>
              <Link className="mt-4 flex items-center justify-between gap-2 break-words font-semibold hover:underline" href={"/ai-apps/"+app.id}>
                <span className="min-w-0">{app.appName}</span><ArrowUpRight size={17} className="shrink-0"/>
              </Link>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{app.description}</p>
              {app.isPinned && <span className="mt-3 text-xs font-medium text-primary">Pinned to sidebar</span>}
            </article>)}
          </div>
        </section>
      </div>
    </main>
  );
}
