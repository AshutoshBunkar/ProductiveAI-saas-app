import { z } from "zod";

export const kinds = ["table", "checklist", "form", "notes", "card-grid", "kanban", "calendar"] as const;
export const icons = ["BookOpen", "ListChecks", "Briefcase", "Wallet", "Target", "Layers"] as const;
export const colors = ["#4f46e5", "#0f766e", "#be185d", "#b45309", "#0369a1", "#7c3aed"] as const;
export const kindNames = {
  table: "Table", checklist: "Checklist", form: "Entry form", notes: "Notes",
  "card-grid": "Cards", kanban: "Board", calendar: "Calendar",
};
export const appIdSchema = z.number().int().positive().max(2147483647);
export const promptSchema = z.string().trim().min(1).max(500);
const name = z.string().trim().min(1).max(80);
const columns = z.array(z.string().trim().min(1).max(40)).min(1).max(6)
  .refine(values => new Set(values.map(v => v.toLowerCase())).size === values.length);
const section = z.object({ type:z.enum(kinds), title:name, columns }).strict();
const metadata = {
  appName: name, description: z.string().trim().max(300),
  icon: z.enum(icons), color: z.string().regex(/^#[0-9a-f]{6}$/i),
};
export const blueprint = z.object({
  ...metadata, sections: z.array(section).min(1).max(8),
}).strict();
const entry = z.object({
  values: z.array(z.string().max(500)).min(1).max(6),
  status: z.enum(["Todo","In progress","Done"]),
  date: z.union([z.literal(""), z.iso.date()]),
}).strict();
const block = section.extend({
  rows: z.array(entry).max(500), text: z.string().max(20000),
}).superRefine((s, ctx) => {
  if ((s.type === "notes" && s.rows.length) || (s.type !== "notes" && s.text)) {
    ctx.addIssue({code:"custom", message:"Invalid section data"});
  }
  for (const row of s.rows) {
    if (row.values.length !== s.columns.length || !row.values[0]?.trim() ||
        (s.type === "calendar" && !row.date)) {
      ctx.addIssue({code:"custom", message:"Invalid entry"});
    }
  }
});
export const configSchema = z.object({
  ...metadata, sections:z.array(block).min(1).max(8),
}).strict().refine(value => new TextEncoder().encode(JSON.stringify(value)).length <= 400000);
export type Blueprint = z.infer<typeof blueprint>;
export type Config = z.infer<typeof configSchema>;
export type Block = Config["sections"][number];
export type Entry = Block["rows"][number];
export type AppSummary = Pick<Config,"appName"> & {
  id:number; description:string|null; icon:string|null; color:string|null; isPinned:boolean;
};

export function emptyApp(plan: Blueprint): Config {
  return {...plan, sections: plan.sections.map(s => ({...s, text:"", rows:[]}))};
}

export function progress(sections: Block[]) {
  const rows = sections.flatMap(s => s.rows);
  const done = rows.filter(row => row.status === "Done").length;
  return {total:rows.length, done, percent:rows.length ? Math.round(100*done/rows.length) : 0};
}

export const starters: Blueprint[] = [
  {appName:"Placement tracker", description:"Track applications and interviews in one place.", icon:"Briefcase", color:colors[0],
    sections:[{type:"kanban", title:"Applications", columns:["Company","Role","Next step"]},
      {type:"calendar", title:"Interviews", columns:["Company","Round","Time"]},
      {type:"notes", title:"Interview notes", columns:["Notes"]}]},
  {appName:"DSA practice", description:"Plan problems and keep a revision log.", icon:"BookOpen", color:colors[1],
    sections:[{type:"checklist", title:"Problem list", columns:["Problem","Topic","Difficulty"]},
      {type:"table", title:"Revision log", columns:["Problem","Approach","Complexity"]}]},
  {appName:"Project planner", description:"Collect ideas and turn them into milestones.", icon:"Layers", color:colors[4],
    sections:[{type:"card-grid", title:"Ideas", columns:["Idea","Details"]},
      {type:"form", title:"Milestones", columns:["Deliverable","Owner","Deadline"]}]},
];

// Older apps stored arbitrary sample data. Only import rows that can be represented
// without losing fields. The original JSON remains available in Personal.
const legacySection = z.object({
  title:name, type:z.string(), columns:columns.optional(),
  rows:z.array(z.record(z.string(), z.union([z.string(),z.number(),z.boolean(),z.null()]))).optional(),
});
const legacy = z.object({sections:z.array(legacySection).min(1).max(12)});
export function readConfig(raw: unknown, app: AppSummary) {
  const saved = z.object({version:z.literal(2), revision:z.number().int().nonnegative(), config:configSchema}).safeParse(raw);
  if (saved.success) return saved.data;
  if (!raw || typeof raw !== "object" || "version" in raw) return null;
  const old = legacy.safeParse(raw);
  if (!old.success) return null;
  const sections: Block[] = [];
  for (const s of old.data.sections) {
    if (s.type === "stats" || s.type === "charts-placeholder") continue;
    const kind = z.enum(kinds).safeParse(s.type.replace(/-placeholder$/, ""));
    if (!kind.success) return null;
    const fields = s.columns?.length ? s.columns : ["Item"];
    const rows: Entry[] = [];
    for (const row of s.rows ?? []) {
      if (Object.keys(row).some(key => !fields.includes(key))) return null;
      const values = fields.map(field => Object.hasOwn(row,field) ? String(row[field] ?? "") : "");
      rows.push({values, date:"", status:"Todo"});
    }
    sections.push({title:s.title, type:kind.data, columns:fields, rows, text:""});
  }
  if (!sections.length) sections.push({type:"checklist",title:"Entries",columns:["Item"],rows:[],text:""});
  const config = configSchema.safeParse({
    appName:app.appName, description:app.description ?? "", icon:z.enum(icons).catch("Layers").parse(app.icon),
    color:metadata.color.catch(colors[0]).parse(app.color), sections,
  });
  return config.success ? {version:1, revision:0, config:config.data} : null;
}
