const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {DatabaseSync} = require("node:sqlite");
const {drizzle} = require("drizzle-orm/pg-proxy");
const {eq,and} = require("drizzle-orm");
const ts = require("typescript");

function compile(path) {
  return ts.transpileModule(readFileSync(path,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
  }).outputText;
}
require.extensions[".ts"] = (mod,path)=>mod._compile(compile(path),path);
const schema = require("../db/schema/index.ts");
const prefs = require("../app/settings/preferences.ts");

function fixture(t) {
  const memory = new DatabaseSync(":memory:");
  t.after(()=>memory.close());
  memory.exec(`
    create table user_settings(id integer primary key,user_id integer unique,active_workspace_id integer,
      subscription_plan text,subscription_status text,subscription_renewal_date text, ai_model text,
      ai_behavior text,ai_tone text,ai_features_enabled integer,theme text,notification_settings text,
      default_calendar_view text,default_task_priority text,auto_save integer,privacy_settings text,
      created_at text, updated_at text);
    create table task_categories(id integer primary key,user_id integer,name text,slug text,color text,
      icon text,module_type text,created_at text);
    create table tasks(id integer primary key,user_id integer, workspace_id integer, title text,
      category_slug text,reminder_date text,reminder_time text,status text);
    create table workspaces(id integer primary key,name text);
    create table workspace_invites(id integer primary key,workspace_id integer,email text,token text,
      role text,status text,expires_at text,created_at text);
    insert into workspaces values(1,'Team');
    insert into workspace_invites values
      (1,1,'Me@example.org','mine','member','pending','2999-01-01',null),
      (2,1,'other@example.org','other','member','pending','2999-01-01',null),
      (3,1,'me@example.org','expired','member','pending','2000-01-01',null),
      (4,1,'me@example.org','used','member','accepted','2999-01-01',null);
    insert into tasks values
      (1,1,10,'Due','work','2000-01-01',null,'scheduled'),
      (2,1,10,'Future','work','2999-01-01',null,'scheduled'),
      (3,2,10,'Private','work','2000-01-01',null,'scheduled'),
      (4,1,20,'Elsewhere','work','2000-01-01',null,'scheduled'),
      (5,1,10,'Done','work','2000-01-01',null,'completed');
  `);
  const db = drizzle(async (query,params,method)=>{
    // SQLite equivalents of PostgreSQL defaults and the atomic JSONB merge.
    const sql = query.replace(/\$\d+/g,"?").replace(/\bdefault\b/g,"null")
      .replace(/\(case when jsonb_typeof[\s\S]*?excluded.notification_settings/i,
        "json_patch(coalesce(notification_settings,'{}'),excluded.notification_settings)");
    const statement = memory.prepare(sql);
    statement.setReturnArrays(method!=="execute");
    const rows = statement.all(...params.map(v=>typeof v==="boolean"?Number(v):v));
    if (query.startsWith('select "ai_features_enabled"')) rows.forEach(r=>r[0]=!!r[0]);
    return {rows};
  },{schema});
  const state = {actor:{id:1,workspaceId:10,email:"me@example.org"},verified:true};
  const mocks = {
    "@/db": {db,...schema},
    "@/db/access": {currentActor:async()=>state.actor,actorFor:async()=>state.actor,
      personalTasks:a=>and(eq(schema.tasks.userId,a.id),eq(schema.tasks.workspaceId,a.workspaceId))},
    "@clerk/nextjs/server":{currentUser:async()=>({emailAddresses:[{
      emailAddress:"me@example.org",verification:{status:state.verified?"verified":"unverified"},
    }]})},
    "next/cache":{revalidatePath(){}},
    "./preferences":prefs, "@/app/settings/preferences":prefs,
  };
  function load(path) {
    const handlers={};
    new Function("require","exports",compile(path))(id=>mocks[id]??require(id),handlers);
    return handlers;
  }
  const inbox=load("app/api/settings/notifications/route.ts");
  const get=async()=> (await inbox.GET({url:"http://localhost/?timeZone=Asia%2FKolkata"})).json();
  const patch=data=>inbox.PATCH({json:async()=>data});
  return {state,memory,inbox,get,patch,actions:load("app/settings/actions.ts"),
    billing:load("app/api/billing/route.ts"),ai:load("features/user/ai.ts")};
}

test("settings allowlist protects ownership, workspace and subscription, including first save",async t=>{
  const {actions,ai}=fixture(t);
  for (const data of [{},{userId:2},{activeWorkspaceId:123},{subscriptionPlan:"pro"},
    {aiFeaturesEnabled:"false"},{aiTone:"arbitrary"},{defaultCalendarView:"day"}]) {
    await assert.rejects(actions.updateUserSettings(data));
  }
  await actions.updateUserSettings({theme:"dark",aiFeaturesEnabled:false});
  await actions.updateUserSettings({defaultCalendarView:"week",defaultTaskPriority:"urgent"});
  const row=await actions.getUserSettings();
  assert.equal(row.theme,"dark");
  assert.equal(row.defaultCalendarView,"week");
  assert.equal(row.defaultTaskPriority,"urgent");
  assert.equal(await ai.aiAllowed("me"),false);
});

test("notification patches preserve omitted values and reject coercion",async t=>{
  const {patch,get}=fixture(t);
  for (const data of [null,{}, {taskReminders:"false"},{userId:2},{emailNotifications:true}]) {
    assert.equal((await patch(data)).status,400);
  }
  assert.equal((await patch({taskReminders:false})).status,200);
  const row=await (await patch({workspaceNotifications:false})).json();
  assert.deepEqual(row.notificationSettings,{taskReminders:false,workspaceNotifications:false});
  assert.deepEqual(await get(),{theme:"system",reminders:[],invites:[]});
});

test("inbox shows only due open reminders and verified pending invitations",async t=>{
  const {get,state,inbox}=fixture(t);
  const row=await get();
  assert.deepEqual(row.reminders.map(r=>r.id),[1]);
  assert.deepEqual(row.invites.map(i=>i.token),["mine"]);
  state.verified=false;
  assert.deepEqual((await get()).invites,[]);
  assert.equal((await inbox.GET({url:"http://localhost/?timeZone=invalid"})).status,400);
});

test("category renames preserve links, enforce ownership and protect assigned categories",async t=>{
  const {actions,state,memory}=fixture(t);
  const data={name:"Practice",color:"#aabbcc"};
  await assert.rejects(actions.createSettingsCategory({...data,userId:2}));
  const row=await actions.createSettingsCategory(data);
  state.actor.id=2;
  await assert.rejects(actions.updateSettingsCategory(row.id,data));
  assert.equal((await actions.deleteSettingsCategory(row.id)).success,false);
  state.actor.id=1;
  const updated=await actions.updateSettingsCategory(row.id,{...data,name:"DSA"});
  assert.equal(updated.slug,row.slug);
  memory.prepare("update tasks set category_slug=? where id=1").run(row.slug);
  assert.equal((await actions.deleteSettingsCategory(row.id)).success,false);
  memory.exec("update tasks set category_slug='work' where id=1");
  assert.equal((await actions.deleteSettingsCategory(row.id)).success,true);
});

test("billing is read-only and anonymous requests cannot access settings",async t=>{
  const {billing,actions,state,inbox}=fixture(t);
  assert.equal((await billing.POST()).status,405);
  assert.equal((await (await billing.GET()).json()).plan,"free");
  state.actor=null;
  for (const fn of [billing.GET,billing.POST,inbox.GET,inbox.PATCH]) assert.equal((await fn()).status,401);
  await assert.rejects(actions.getUserSettings());
});
