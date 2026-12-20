"use client";

import { useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import type { Block, Entry } from "../config";

const stages = ["Todo","In progress","Done"] as const;
const field = "ai-field mt-1 block min-h-11 w-full px-3 py-2 text-sm";
const action = "ai-secondary";

export default function Section({block,change}:{block:Block;change:(next:Block)=>void}) {
  const {columns,rows,type} = block;
  const [edit,setEdit] = useState<number|null>(null);
  const [month,setMonth] = useState(()=>startOfMonth(new Date()));
  const [date,setDate] = useState("");
  const calendar = type==="calendar";
  const selected = edit !== null ? rows[edit] : undefined;
  const formOpen = edit!==null || type==="form";
  const full = rows.length >= 500;

  function put(index:number, entry:Entry) {
    const updated = rows.slice();
    updated[index] = entry;
    change({...block,rows:updated});
  }

  function submit(form:HTMLFormElement) {
    const data = new FormData(form);
    const values = columns.map((_,i)=>String(data.get("value"+i)??"").trim());
    if (!values[0] || (!selected && full)) return;
    const day = String(data.get("day")??"");
    put(edit ?? rows.length,{values,date:day,status:selected?.status??"Todo"});
    if (calendar) setMonth(startOfMonth(new Date(day+"T12:00:00")));
    form.reset();
    setEdit(null);
    setDate("");
  }

  function controls(row:Entry,i:number) {
    const title = row.values[0];
    return <div className="flex flex-wrap items-center gap-1">
      {type==="kanban" ? <select aria-label={"Status of "+title} className="min-h-11 max-w-28 rounded-full border border-border bg-background px-2 text-xs"
        value={row.status} onChange={e=>put(i,{...row,status:e.target.value as Entry["status"]})}>
        {stages.map(stage=><option key={stage}>{stage}</option>)}
      </select> : <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs">
        <input type="checkbox" className="size-4 accent-primary" checked={row.status==="Done"} aria-label={"Complete "+title}
          onChange={e=>put(i,{...row,status:e.target.checked?"Done":"Todo"})}/>Done
      </label>}
      <button aria-label={"Edit "+title} className="ai-icon ml-auto" disabled={edit!==null}
        onClick={()=>{setEdit(i);setDate(row.date);}}><Pencil size={15}/></button>
      <button aria-label={"Delete "+title} disabled={edit!==null} className="ai-icon ai-delete"
        onClick={()=>{if(confirm('Remove "' + title + '"?')) change({...block,rows:rows.filter((_,index)=>index!==i)});}}>
        <Trash2 size={15}/>
      </button>
    </div>;
  }

  function card(row:Entry,i:number) {
    return <article key={i} className="min-w-0 space-y-2 wrap-anywhere rounded-[18px] border border-border bg-card p-3">
      <h4 className={row.status==="Done"?"line-through text-muted-foreground":"font-medium"}>{row.values[0]}</h4>
      {row.date && <time className="text-xs text-muted-foreground">{row.date}</time>}
      {row.values.slice(1).map((value,j)=>value && <p key={j} className="text-sm">
        <span className="text-muted-foreground">{columns[j+1]} · </span>{value}
      </p>)}
      {controls(row,i)}
    </article>;
  }

  return <section className="ai-panel min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="min-w-0 wrap-anywhere text-xl font-medium tracking-tight">{block.title}</h2>
      {type!=="notes" && !formOpen && <button disabled={full} className={action+" shrink-0"}
        onClick={()=>{setEdit(rows.length);setDate(format(new Date(),"yyyy-MM-dd"));}}>
        <Plus size={15}/>Add entry
      </button>}
    </div>
    {type==="notes" ? <textarea className={field+" min-h-36"} value={block.text} maxLength={20000}
      aria-label={block.title} placeholder="Write your notes…" onChange={e=>change({...block,text:e.target.value})}/> :
    <>
      {full && <p className="text-sm">This section has reached its 500-entry limit.</p>}
      {formOpen && <form key={edit ?? "new"} className="flex flex-wrap items-end gap-3 rounded-[20px] bg-secondary/50 p-4"
        onSubmit={e=>{e.preventDefault();submit(e.currentTarget);}}>
        {calendar && <label className="text-sm">Date<input name="day" type="date" required className={field}
          min="0001-01-01" max="9999-12-31" defaultValue={date}/></label>}
        {columns.map((label,i)=><label key={i} className="min-w-0 flex-[1_1_10rem] break-words text-sm">
          {label}{!i && " *"}<input name={"value"+i} className={field} maxLength={500}
            defaultValue={selected?.values[i]} required={!i} pattern={i ? undefined : ".*\\S.*"} autoFocus={edit!==null && i===0}/>
        </label>)}
        <button className="ai-primary"
          disabled={!selected && full}>{selected?"Update entry":"Add entry"}</button>
        {edit!==null && <button type="button" className={action} onClick={()=>setEdit(null)}>Cancel</button>}
      </form>}
      {calendar && <div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary p-1">
          <button className="ai-icon" aria-label="Previous month" onClick={()=>setMonth(addMonths(month,-1))}><ChevronLeft size={18}/></button>
          <strong className="text-sm">{format(month,"MMMM yyyy")}</strong>
          <button className="ai-icon" aria-label="Next month" onClick={()=>setMonth(addMonths(month,1))}><ChevronRight size={18}/></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day=><span key={day}>{day}</span>)}
          {eachDayOfInterval({start:month,end:endOfMonth(month)}).map((day,index)=>{
            const key = format(day,"yyyy-MM-dd");
            const items = rows.filter(row=>row.date===key);
            return <button key={key} style={{gridColumnStart:index===0?month.getDay()+1:undefined}}
              disabled={full || edit!==null} aria-label={"Add entry on "+key} onClick={()=>{setDate(key);setEdit(rows.length);}}
              className="min-h-12 min-w-0 rounded-xl border border-border p-1 hover:bg-secondary">
              {day.getDate()}
              {items.length>0 && <span className="block truncate rounded bg-primary/10 p-1 text-primary">
                {items.length===1?items[0].values[0]:items.length+" entries"}</span>}
            </button>;
          })}
        </div>
      </div>}
      {type==="kanban" ? <div className="ai-entry-grid grid gap-3">
        {stages.map(stage=><div key={stage} className="min-w-0 space-y-2 rounded-[20px] bg-secondary/60 p-3">
          <h3 className="text-sm font-semibold">{stage} · {rows.filter(r=>r.status===stage).length}</h3>
          {rows.map((row,i)=>row.status===stage && card(row,i))}
        </div>)}
      </div> : !rows.length ? <p className="text-sm text-muted-foreground">No entries yet.</p>
      : type==="table" || type==="form" ? <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-xs text-muted-foreground"><tr>{[...columns,"Actions"].map((col,i)=><th key={i} className="max-w-xs wrap-anywhere p-3 font-medium">{col}</th>)}</tr></thead>
          <tbody>{rows.map((row,i)=><tr key={i} className="border-t border-border">
            {row.values.map((value,j)=><td key={j} className="min-w-28 max-w-xs wrap-anywhere p-3">{value}</td>)}
            <td className="min-w-44 p-2">{controls(row,i)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <div className={type==="checklist"?"space-y-2":"ai-entry-grid grid gap-3"}>
        {rows.map((row,i)=>({row,i})).filter(({row})=>!calendar || row.date.startsWith(format(month,"yyyy-MM")+"-"))
          .sort((a,b)=>a.row.date.localeCompare(b.row.date)).map(({row,i})=>card(row,i))}
      </div>}
    </>}
  </section>;
}
