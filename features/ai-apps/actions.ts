"use server";

import { reserve, UsageError } from "@/features/usage";
import { generationError, generationModels, withModelFallback } from "@/features/gemini";
import { GoogleGenerativeAI, SchemaType, type Schema } from "@google/generative-ai";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { currentActor, type Actor } from "@/db/access";
import { generatedApps as apps, users, userSettings } from "@/db/schema";
import { appIdSchema, blueprint, colors, configSchema, emptyApp, icons, kinds, promptSchema, readConfig } from "./config";

const options = (values: readonly string[]): Schema => ({type:SchemaType.STRING, format:"enum", enum:[...values]});
const text = {type:SchemaType.STRING} as const;
const responseSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    appName:text, description:text, icon:options(icons), color:options(colors),
    sections: {type:SchemaType.ARRAY, minItems:1, maxItems:8, items:{
      type:SchemaType.OBJECT, properties:{
        type:options(kinds), title:text,
        columns:{type:SchemaType.ARRAY, minItems:1, maxItems:6, items:text},
      }, required:["type","title","columns"],
    }},
  },
  required:["appName","description","icon","color","sections"],
};

const failure = (error:string) => ({success:false as const, error});
const missing = () => failure("This app is unavailable in the current workspace.");
const invalid = () => failure("Check the app details and try again.");
async function run<T>(operation:(actor: Actor) => Promise<T>) {
  try {
    const actor = await currentActor();
    if (!actor) return failure("Sign in to access your apps.");
    return await operation(actor);
  } catch {
    return failure("Could not reach your app library. Please retry.");
  }
}

// Legacy apps have no workspace marker and belong to Personal. Only the server sets this marker.
function scope(actor:Actor, id?:number) {
  const workspace = sql`${apps.jsonConfig}->>'workspaceId'`;
  return and(actor.workspaceId === null ? eq(apps.userId,actor.id) : undefined, id === undefined ? undefined : eq(apps.id,id),
    actor.workspaceId === null ? sql`${workspace} is null` : sql`${workspace} = ${String(actor.workspaceId)}`);
}

function refresh(id:number) {
  revalidatePath("/ai-template-builder");
  revalidatePath("/ai-apps/" + id);
}

export async function generateAppConfig(prompt:string) {
  return run(async actor => {
    const input = promptSchema.safeParse(prompt);
    if (!input.success) return failure("Enter a description of 1 to 500 characters.");
    if (/\bcalculator\b/i.test(input.data) && !/\b(track(?:er|ing)?|log|history|inventory)\b/i.test(input.data)) {
      return failure("This builder creates trackers and cannot run calculations. Try a calculation log with columns for the expression and result.");
    }
    const [preference] = await db.select({enabled:userSettings.aiFeaturesEnabled}).from(userSettings)
      .where(eq(userSettings.userId,actor.id)).limit(1);
    if (preference?.enabled === false) return failure("AI is turned off in Settings. Choose a starter or enable AI to generate a design.");
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GEN_AI_API_KEY;
    if (!key) return failure("Gemini is not configured. You can still use a starter app.");
    const denial = await reserve("gemini");
    if (denial) return failure(denial.message);
    try {
      const client = new GoogleGenerativeAI(key);
      const result = await withModelFallback(generationModels(process.env), model => client.getGenerativeModel({
        model,
        generationConfig: {maxOutputTokens:4096,responseMimeType:"application/json",responseSchema},
        systemInstruction: `Design a practical productivity tracker. Return an app name of up to 80 characters,
a description of up to 300 characters, and 1-8 useful sections with short titles.
Each section has 1-6 unique column names, each at most 40 characters. The first field is the required entry title.
Use ["Notes"] for notes. Calendar includes its own date and kanban includes its own status.
Completion stats are automatic. Omit sample data, executable code, integrations, and promises of automation.`,
      }).generateContent(input.data, {timeout:25000}), () => reserve("gemini"));
      const plan = blueprint.safeParse(JSON.parse(result.response.text()));
      if (plan.success) return {success:true as const, plan:plan.data};
    } catch (error) {
      if (error instanceof UsageError) return failure(error.message);
      if (!(error instanceof SyntaxError)) return failure(generationError(error, "builder"));
    }
    return failure("Gemini returned an invalid design. Try a shorter description.");
  });
}

export async function createGeneratedApp(input:unknown) {
  return run(async actor => {
    const plan = blueprint.safeParse(input);
    if (!plan.success) return invalid();
    const config = emptyApp(plan.data);
    const {appName,description,color,icon} = config;
    const [app] = await db.insert(apps).values({
      userId:actor.id, appName,description,color,icon,
      jsonConfig:{version:2,workspaceId:actor.workspaceId,revision:1,config},
    }).returning({id:apps.id});
    refresh(app.id);
    return {success:true as const, id:app.id};
  });
}

export async function getGeneratedApps(pinnedOnly = false) {
  return run(async actor => {
    const rows = await db.select({
      id:apps.id,appName:apps.appName,description:apps.description,icon:apps.icon,
      color:apps.color,isPinned:apps.isPinned,
    }).from(apps).where(and(scope(actor),pinnedOnly ? eq(apps.isPinned,true) : undefined))
      .orderBy(desc(apps.isPinned),desc(apps.createdAt),desc(apps.id));
    return {success:true as const, apps:rows};
  });
}

export async function getGeneratedApp(id:number) {
  return run(async actor => {
    if (!appIdSchema.safeParse(id).success) return missing();
    const [app] = await db.select().from(apps).where(scope(actor,id)).limit(1);
    if (!app) return missing();
    const saved = readConfig(app.jsonConfig,app);
    const backup = app.jsonConfig && typeof app.jsonConfig === "object" && "legacy" in app.jsonConfig
      ? app.jsonConfig.legacy : null;
    return {success:true as const, saved, original: !saved || saved.version === 1 ? app.jsonConfig : backup};
  });
}

export async function updateGeneratedApp(id:number, revision:number, input:unknown) {
  return run(async actor => {
    const parsed = configSchema.safeParse(input);
    if (!appIdSchema.safeParse(id).success || !Number.isSafeInteger(revision) || revision < 0 || !parsed.success) return invalid();
    const config = parsed.data;
    const {appName,description,color,icon} = config;
    const next = {version:2,workspaceId:actor.workspaceId,revision:revision+1,config};
    // Preserve the original legacy document, without accepting metadata from the client.
    const [updated] = await db.update(apps).set({
      appName,description,color,icon,updatedAt:new Date(),
      jsonConfig:sql`${JSON.stringify(next)}::jsonb || case
        when ${apps.jsonConfig}->>'version' is null then jsonb_build_object('legacy', ${apps.jsonConfig})
        when ${apps.jsonConfig}->'legacy' is not null then jsonb_build_object('legacy', ${apps.jsonConfig}->'legacy')
        else '{}'::jsonb end`,
    }).where(and(scope(actor,id), sql`coalesce(${apps.jsonConfig}->>'revision','0') = ${String(revision)}`))
      .returning({id:apps.id});
    if (!updated) return failure("This app changed elsewhere or is unavailable. Download your draft before reloading.");
    refresh(id);
    return {success:true as const,revision:revision+1};
  });
}

export async function togglePinGeneratedApp(id:number, isPinned:boolean) {
  return run(async actor => {
    if (!appIdSchema.safeParse(id).success || typeof isPinned !== "boolean") return invalid();
    // Serialize requests per account so two tabs cannot take the last slot together.
    const [, changed] = await db.batch([
      db.select({id:users.id}).from(users).where(eq(users.id,actor.id)).for("update"),
      db.update(apps).set({isPinned}).where(and(scope(actor,id), isPinned
        ? sql`(select count(*) from generated_apps where ${scope(actor)} and is_pinned and id <> ${id}) < 3`
        : undefined)).returning({id:apps.id}),
    ]);
    if (!changed.length) return isPinned ? failure("Could not pin. Check app access and the three-pin limit.") : missing();
    refresh(id);
    return {success:true as const};
  });
}

export async function deleteGeneratedApp(id:number) {
  return run(async actor => {
    if (!appIdSchema.safeParse(id).success) return invalid();
    const [removed] = await db.delete(apps).where(scope(actor,id)).returning({id:apps.id});
    if (!removed) return missing();
    refresh(id);
    return {success:true as const};
  });
}
