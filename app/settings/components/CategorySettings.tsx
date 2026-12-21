"use client";

import { InlineActivity } from "@/app/components/Loading";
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
    <h2 className="workspace-heading">Calendar categories</h2>
    <p className="my-2 text-sm text-muted-foreground">Custom categories appear alongside the built-in options in the calendar task editor and draft filters.</p>
    <fieldset className="min-w-0" disabled={busy}>
      <form className="my-5 flex flex-wrap items-center gap-2 text-sm" onSubmit={e=>{e.preventDefault();void commit();}}>
        <input className="account-color" aria-label="Category color" type="color" value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/>
        <input aria-label="Category name" required maxLength={48} placeholder="Category name" value={draft.name}
          className="account-field min-w-0 flex-[1_1_9rem]"
          onChange={e=>setDraft({...draft,name:e.target.value})}/>
        <button disabled={!draft.name.trim()} className="account-primary">{editing ? "Save" : "Add"}</button>
        {editing && <button type="button" className="account-secondary" onClick={reset}>Cancel</button>}
      </form>
      <p role="status" className="text-sm">{busy ? <InlineActivity label="Saving" /> : message}</p>
      {categories.map(c=><div key={c.id} className="flex flex-wrap items-center gap-2 border-b border-border py-3 text-sm">
        <span className="size-3 rounded-full" style={{backgroundColor:c.color}}/>
        <span className="min-w-0 flex-1 break-words">{c.name}</span>
        <button className="account-secondary" onClick={()=>{setMessage("");setEditing(c.id);setDraft({name:c.name,color:c.color});}}>Edit</button>
        <button className="account-danger" onClick={()=>void commit(c)}>Delete</button>
      </div>)}
    </fieldset>
  </section>;
}
