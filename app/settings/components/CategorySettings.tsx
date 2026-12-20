"use client";

import { useState } from "react";
import { createSettingsCategory, updateSettingsCategory, deleteSettingsCategory } from "../actions";
import { TASK_CATEGORIES } from "@/features/calendar/constants/categories";

type Category = Awaited<ReturnType<typeof createSettingsCategory>>;
const empty = {name:"",color:"#4f46e5"};

export default function CategorySettings({categories,setCategories}: {
  categories: Category[]; setCategories: (rows: Category[])=>void;
}) {
  const [draft,setDraft] = useState(empty);
  const [editing,setEditing] = useState<number>();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  function reset() {
    setEditing(undefined);
    setDraft(empty);
  }
  async function commit(remove?: Category) {
    if (busy) return;
    if (remove && !confirm("Delete " + remove.name + "?")) return;
    if (!remove && [...TASK_CATEGORIES,...categories.filter(c=>c.id!==editing)]
      .some(c=>c.name.toLowerCase()===draft.name.trim().toLowerCase())) {
      setMessage("Choose a different category name.");
      return;
    }
    setBusy(true);
    try {
      if (remove) {
        if (!(await deleteSettingsCategory(remove.id)).success) {
          setMessage("Category unavailable or still in use. Reassign its tasks before deleting.");
          return;
        }
        setCategories(categories.filter(c=>c.id!==remove.id));
        if (editing===remove.id) reset();
      } else {
        const row = editing ? await updateSettingsCategory(editing,draft) : await createSettingsCategory(draft);
        setCategories(editing ? categories.map(c=>c.id===editing ? row : c) : [...categories,row]);
        reset();
      }
      setMessage(remove ? "Category deleted." : "Category saved.");
    } catch {
      setMessage("Could not save changes. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return <section>
    <h2 className="text-xl font-semibold">Calendar categories</h2>
    <p className="my-2 text-sm text-muted-foreground">Custom categories appear alongside the built-in options in the calendar task editor and draft filters.</p>
    <fieldset disabled={busy}>
      <form className="my-5 flex flex-wrap items-center gap-2 text-sm" onSubmit={e=>{e.preventDefault();void commit();}}>
        <input aria-label="Category color" type="color" value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/>
        <input aria-label="Category name" required maxLength={48} placeholder="Category name" value={draft.name}
          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2"
          onChange={e=>setDraft({...draft,name:e.target.value})}/>
        <button disabled={!draft.name.trim()} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{editing ? "Save" : "Add"}</button>
        {editing && <button type="button" onClick={reset}>Cancel</button>}
      </form>
      <p role="status" className="text-sm">{busy ? "Saving…" : message}</p>
      {categories.map(c=><div key={c.id} className="flex items-center gap-3 border-b border-border py-4 text-sm">
        <span className="size-3 rounded-full" style={{backgroundColor:c.color}}/>
        <span className="min-w-0 flex-1 break-words">{c.name}</span>
        <button onClick={()=>{setMessage("");setEditing(c.id);setDraft({name:c.name,color:c.color});}}>Edit</button>
        <button className="text-red-600 dark:text-red-400" onClick={()=>void commit(c)}>Delete</button>
      </div>)}
    </fieldset>
  </section>;
}
