"use client";

import { useState, type ReactNode } from "react";
import { updateUserSettings } from "../actions";
import { notificationSchema, type Preferences, type Notifications } from "../preferences";

type Settings = Preferences & {notificationSettings: Notifications};
type Props = {tab: string; settings: Settings; onSave: (data: Partial<Settings>) => void};

function Field({label, children}: {label: string; children: ReactNode}) {
  return <label className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 text-sm font-medium">
    {label}{children}
  </label>;
}

export default function PreferenceForm({tab, settings, onSave}: Props) {
  const [draft,setDraft] = useState(settings);
  const [state,setState] = useState<"idle"|"saving"|"saved"|"error">("idle");
  const saving = state === "saving";
  const alerts = tab === "notifications";
  const ai = tab === "ai";
  const changes = Object.fromEntries(Object.entries(draft).filter(([key,v]) =>
    key !== "notificationSettings" && v !== settings[key as keyof Preferences]));
  const toggles = Object.fromEntries(Object.entries(draft.notificationSettings).filter(([key,v]) =>
    v !== settings.notificationSettings[key as keyof Notifications]));
  const dirty = Object.keys(alerts ? toggles : changes).length > 0;

  async function save() {
    setState("saving");
    try {
      if (alerts) {
        const res = await fetch("/api/settings/notifications", {
          method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify(toggles),
        });
        if (!res.ok) throw new Error();
        const notificationSettings = notificationSchema.parse((await res.json()).notificationSettings);
        setDraft({...draft,notificationSettings});
        onSave({notificationSettings});
      } else {
        const updated = await updateUserSettings(changes);
        setDraft({...draft,...updated});
        onSave(updated);
        window.dispatchEvent(new CustomEvent("zspace-theme",{detail: updated.theme}));
      }
      window.dispatchEvent(new Event("preferences-changed"));
      setState("saved");
    } catch {
      setState("error");
    }
  }

  function select(key: Exclude<keyof Preferences,"aiFeaturesEnabled">, label: string, values: string[]) {
    return <Field label={label}>
      <select value={draft[key]} disabled={ai && !draft.aiFeaturesEnabled}
        className="rounded-lg border border-border bg-background px-3 py-2 capitalize disabled:opacity-50"
        onChange={e=>setDraft({...draft,[key]:e.target.value})}>
        {values.map(value=><option key={value} value={value}>{value}</option>)}
      </select>
    </Field>;
  }

  function toggle(key: keyof Notifications, label: string) {
    return <Field label={label}>
      <input type="checkbox" className="size-5 accent-indigo-600" checked={draft.notificationSettings[key]}
        onChange={e=>setDraft({...draft,notificationSettings:{...draft.notificationSettings,[key]:e.target.checked}})}/>
    </Field>;
  }

  return <form onSubmit={e=>{e.preventDefault(); if (dirty && !saving) void save();}}>
    <h2 className="text-xl font-semibold">{alerts ? "Notifications" : ai ? "AI preferences" : "Appearance and calendar"}</h2>
    <p className="mt-2 text-sm text-muted-foreground">{alerts
      ? "The sidebar inbox checks every minute while ZSpace is open. Times follow this device. Email and push delivery are unavailable."
      : ai ? "ZSpace uses Gemini for text and diagrams. Tone and role apply to new Assistant replies."
      : "Choose a theme, the opening calendar view and the priority for new calendar and Assistant tasks."}</p>
    <fieldset disabled={saving} onChange={()=>setState("idle")} className="mt-4">
      {alerts ? <>
        {toggle("taskReminders","Due task reminders in this workspace")}
        {toggle("workspaceNotifications","Pending workspace invitations")}
      </> : ai ? <>
        <Field label="Enable AI generation and voice tools">
          <input type="checkbox" className="size-5 accent-indigo-600" checked={draft.aiFeaturesEnabled}
            onChange={e=>setDraft({...draft,aiFeaturesEnabled:e.target.checked})}/>
        </Field>
        {select("aiTone","Response tone",["professional","friendly","creative","academic"])}
        {select("aiBehavior","Assistant role",["helpful","editor","coach","brainstorm"])}
      </> : <>
        {select("theme","Theme",["system","light","dark"])}
        {select("defaultCalendarView","Calendar view",["month","week"])}
        {select("defaultTaskPriority","Task priority",["low","medium","high","urgent"])}
      </>}
    </fieldset>
    <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <button disabled={saving || !dirty} className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50">
        {saving ? "Saving…" : "Save changes"}
      </button>
      <span role="status">{state==="saved" ? "Changes saved." : state==="error" ? "Could not save. Try again." : dirty ? "Unsaved changes" : ""}</span>
    </div>
  </form>;
}
