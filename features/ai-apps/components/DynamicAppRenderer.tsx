"use client";

import { InlineActivity } from "@/app/components/Loading";
import { Glass } from "@/app/components/Glass";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";
import { updateGeneratedApp } from "../actions";
import { createSaveQueue } from "../saveQueue";
import { progress, type Config } from "../config";
import Section from "./BlockRenderers";
import { AppIcon } from "./AppIcon";

function download(value:unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}));
  const link = document.createElement("a");
  link.href=url;
  link.download="zspace-app.json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function DynamicAppRenderer({id,initial,original}:{
  id:number; initial:{revision:number;config:Config}|null; original:unknown;
}) {
  const [config,setConfig]=useState(initial?.config);
  const [status,setStatus]=useState<"saving"|"saved"|"failed">("saved");
  const [error,setError]=useState("");
  const [queue]=useState(()=>{
    let lastName = initial?.config.appName;
    return createSaveQueue(initial?.revision??0,
    async (revision,draft)=>{
      const response=await updateGeneratedApp(id,revision,draft);
      if (response.success && draft.appName!==lastName) {
        lastName=draft.appName;
        window.dispatchEvent(new Event("app-library-change"));
      }
      return response;
    },
    (next,message)=>{
      setStatus(next);
      setError(message??"");
    });
  });

  useEffect(()=>{
    function warn(event:BeforeUnloadEvent) {
      if (queue.dirty()) {event.preventDefault();event.returnValue=true;}
    }
    function leave(event:MouseEvent) {
      if (!queue.dirty() || !(event.target instanceof Element) || !event.target.closest("a[href]")) return;
      if (!confirm("Changes are not saved yet. Leave this app?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload",warn);
    document.addEventListener("click",leave,true);
    return ()=>{
      window.removeEventListener("beforeunload",warn);
      document.removeEventListener("click",leave,true);
      void queue.flush();
    };
  },[queue]);

  function change(next:Config) {
    setConfig(next);
    queue.enqueue(next);
  }

  const stats=progress(config?.sections??[]);
  return <main className="ai-view min-h-0 flex-1 overflow-y-auto">
    <div className="ai-library mx-auto max-w-(--workspace-width) space-y-5">
      <nav className="glass-host ai-app-nav sticky top-2 z-10 flex flex-wrap items-center justify-between gap-1 rounded-[28px] p-1.5 text-sm">
        <Glass />
        <Link href="/ai-template-builder" className="ai-nav-button"><ArrowLeft size={16}/>App library</Link>
        {config && <div className="ml-auto flex flex-wrap items-center gap-2">
          <span role="status" className="text-muted-foreground">{status==="saved"?"Saved":status==="saving"?<InlineActivity label="Saving" />:"Unsaved"}</span>
          {status==="failed" && <button className="font-semibold underline" onClick={()=>void queue.flush()}>Retry</button>}
          <button className="ai-nav-button" onClick={()=>download(config)}><Download size={16}/>Export JSON</button>
        </div>}
      </nav>
      {error && <p role="alert" className="ai-error">{error}</p>}
      {original!=null && <div className="ai-panel text-sm">
        {config?"This older app has been adapted to editable sections.":"This older format cannot be opened safely."}
        <button className="ml-2 underline" onClick={()=>download(original)}>Download original JSON</button>
      </div>}
      {config && <>
        <header className="editor-banner workspace-banner">
          <div className="flex items-center gap-3"><span className="ai-app-icon"><AppIcon {...config}/></span>
            <h1 className="min-w-0 wrap-anywhere workspace-title">{config.appName}</h1>
            <button className="ai-secondary ml-auto shrink-0" onClick={()=>{
              const name=prompt("Rename this app",config.appName)?.trim();
              if (name && name.length<=80 && name!==config.appName) change({...config,appName:name});
              else if (name && name.length>80) alert("Use at most 80 characters.");
            }}>Rename</button>
          </div>
          <p className="mt-3 max-w-2xl wrap-anywhere text-sm text-foreground">{config.description}</p>
        </header>
        {config.sections.some(s=>s.type!=="notes") && <section className="ai-panel space-y-3">
          <div className="flex justify-between text-sm font-medium">
            <span>{stats.done} of {stats.total} entries completed</span><span>{stats.percent}%</span>
          </div>
          <div role="progressbar" aria-label="Entry completion" aria-valuenow={stats.percent} className="h-2 overflow-hidden rounded-full bg-secondary">
            <div style={{backgroundColor:config.color,width:stats.percent+"%"}} className="h-full rounded-full transition-all"/>
          </div>
        </section>}
        {config.sections.map((section,index)=><Section key={index} block={section} change={next=>{
          const sections=config.sections.slice();
          sections[index]=next;
          change({...config,sections});
        }}/>)}
      </>}
    </div>
  </main>;
}
