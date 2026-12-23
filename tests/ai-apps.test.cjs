const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {DatabaseSync} = require("node:sqlite");
const {drizzle} = require("drizzle-orm/pg-proxy");
const ts = require("typescript");

function compile(path) {
  return ts.transpileModule(readFileSync(path,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},
  }).outputText;
}
require.extensions[".ts"] = (mod,path)=>mod._compile(compile(path),path);
const schema = require("../db/schema/index.ts");
const config = require("../features/ai-apps/config.ts");
const {createSaveQueue} = require("../features/ai-apps/saveQueue.ts");
const plan = config.starters[0];

function fixture(t) {
  const memory = new DatabaseSync(":memory:");
  t.after(()=>memory.close());
  memory.exec(`
    CREATE TABLE users(id INTEGER PRIMARY KEY);
    INSERT INTO users VALUES(1),(2);
    CREATE TABLE user_settings(user_id INTEGER,ai_features_enabled INTEGER);
    INSERT INTO user_settings VALUES(1,1);
    CREATE TABLE generated_apps(id INTEGER PRIMARY KEY,user_id INTEGER,app_name TEXT,description TEXT,
      icon TEXT,color TEXT,json_config TEXT,is_pinned INTEGER DEFAULT 0,created_at TEXT,updated_at TEXT);
  `);
  // Adapt PostgreSQL defaults, JSONB merge and row locking for the single-connection SQLite fixture.
  const db = drizzle(async (query,params,method)=>{
    const sql = query.replace(/\$\d+/g,"?").replace(/ for update$/i,"")
      .replace(/default/g,"null").replace(/\?::jsonb \|\| case[\s\S]*?end,/, "?,")
      .replace(/([\w".]+->>'(?:workspaceId|revision)')/g,"cast($1 as text)");
    const statement = memory.prepare(sql);
    statement.setReturnArrays(method!=="execute");
    const rows = statement.all(...params.map(v=>typeof v==="boolean"?Number(v):v));
    if (query.includes("ai_features_enabled")) rows.forEach(row=>{row[0]=Boolean(row[0]);});
    return {rows};
  },{schema});
  db.batch = async statements => {
    const results=[];
    for (const statement of statements) results.push(await statement);
    return results;
  };
  const state = {actor:{id:1,workspaceId:10},response:JSON.stringify(plan),calls:0};
  class Gemini {
    getGenerativeModel() {
      return {generateContent:async()=>{
        state.calls++;
        if (state.response instanceof Error) throw state.response;
        return {response:{text:()=>state.response}};
      }};
    }
  }
  const mocks = {
    "@/features/usage": { reserve: async () => null, UsageError: class extends Error {} },
    "@/features/gemini": require("../features/gemini.ts"),
    "@/db":{db},"@/db/schema":schema,"@/db/access":{currentActor:async()=>state.actor},
    "next/cache":{revalidatePath(){}}, "./config":config,
    "@google/generative-ai":{...require("@google/generative-ai"),GoogleGenerativeAI:Gemini},
  };
  const actions={};
  new Function("require","exports","process",compile("features/ai-apps/actions.ts"))(
    id=>mocks[id]??require(id),actions,{env:{GEMINI_API_KEY:"test"}});
  return {state,actions,memory};
}

test("Gemini previews are validated and never create apps without confirmation",async t=>{
  const {state,actions,memory}=fixture(t);
  for(const input of [" ","a".repeat(501),{},null]) assert.equal((await actions.generateAppConfig(input)).success,false);
  assert.equal(state.calls,0);
  assert.deepEqual((await actions.generateAppConfig("Placement tracker")).plan,plan);
  assert.equal((await actions.getGeneratedApps()).apps.length,0);
  for(const response of ["oops","{}",JSON.stringify({...plan,sections:[{type:"html",title:"X",columns:["Name"]}]}),
    JSON.stringify({...plan,userId:2}),new Error("provider-secret")]) {
    state.response=response;
    const result=await actions.generateAppConfig("Tracker");
    assert.equal(result.success,false);
    assert.doesNotMatch(result.error,/provider-secret/);
  }
  memory.exec("update user_settings set ai_features_enabled=0");
  const before=state.calls;
  assert.equal((await actions.generateAppConfig("Tracker")).success,false);
  assert.equal(state.calls,before);
  state.actor=null;
  assert.equal((await actions.createGeneratedApp(plan)).success,false);
  assert.equal((await actions.getGeneratedApps()).success,false);
});

test("workspace apps allow teammate edits and reject other workspaces and Personal",async t=>{
  const {state,actions}=fixture(t);
  const created=await actions.createGeneratedApp(plan);
  assert.equal(created.success,true);
  const id=created.id;
  state.actor={id:2,workspaceId:10};
  assert.equal((await actions.getGeneratedApp(id)).success,true);
  assert.equal((await actions.updateGeneratedApp(id,1,config.emptyApp(plan))).success,true);
  for(const actor of [{id:2,workspaceId:null},{id:1,workspaceId:20},{id:1,workspaceId:null}]) {
    state.actor=actor;
    assert.deepEqual((await actions.getGeneratedApps()).apps,[]);
    assert.equal((await actions.getGeneratedApp(id)).success,false);
    assert.equal((await actions.updateGeneratedApp(id,1,config.emptyApp(plan))).success,false);
    assert.equal((await actions.togglePinGeneratedApp(id,true)).success,false);
    assert.equal((await actions.deleteGeneratedApp(id)).success,false);
  }
  state.actor={id:1,workspaceId:10};
  assert.equal((await actions.getGeneratedApp(id)).saved.config.appName,plan.appName);
  assert.equal((await actions.deleteGeneratedApp(id)).success,true);
  assert.equal((await actions.deleteGeneratedApp(id)).success,false);
});

test("edits persist, stale saves fail, and client metadata cannot override ownership",async t=>{
  const {actions}=fixture(t);
  const {id}=await actions.createGeneratedApp(plan);
  const draft=config.emptyApp(plan);
  draft.sections[0].rows.push({values:["A","Dev","Interview"],date:"",status:"Done"});
  draft.sections[2].text="Revision";
  draft.appName="My tracker";
  for(const field of ["userId","isPinned","workspaceId","jsonConfig"]) {
    assert.equal((await actions.updateGeneratedApp(id,1,{...draft,[field]:1})).success,false);
  }
  assert.deepEqual(await actions.updateGeneratedApp(id,1,draft),{success:true,revision:2});
  assert.equal((await actions.updateGeneratedApp(id,1,config.emptyApp(plan))).success,false);
  assert.deepEqual((await actions.getGeneratedApp(id)).saved.config,draft);
  assert.deepEqual(config.progress(draft.sections),{total:1,done:1,percent:100});
});

test("sidebar pin limit applies independently per workspace",async t=>{
  const {state,actions}=fixture(t);
  for(let i=0;i<4;i++) {
    const {id}=await actions.createGeneratedApp(plan);
    assert.equal((await actions.togglePinGeneratedApp(id,true)).success,i<3);
  }
  assert.equal((await actions.getGeneratedApps(true)).apps.length,3);
  assert.equal((await actions.togglePinGeneratedApp(1,false)).success,true);
  assert.equal((await actions.togglePinGeneratedApp(4,true)).success,true);
  state.actor.workspaceId=20;
  const {id}=await actions.createGeneratedApp(plan);
  assert.equal((await actions.togglePinGeneratedApp(id,true)).success,true);
});

test("all starter blocks validate and legacy rows survive conversion",()=>{
  const kinds=new Set();
  for(const starter of config.starters) {
    const draft=config.configSchema.parse(config.emptyApp(config.blueprint.parse(starter)));
    draft.sections.forEach(section=>kinds.add(section.type));
  }
  assert.equal(kinds.size,7);
  const legacy={sections:[{title:"Tasks",type:"table",columns:["Item","Score"],rows:[{Item:"DP",Score:7}]}]};
  assert.deepEqual(config.readConfig(legacy,plan).config.sections[0].rows[0].values,["DP","7"]);
  legacy.sections[0].rows[0].other="unmapped";
  assert.equal(config.readConfig(legacy,plan),null);
  const draft=config.emptyApp(plan);
  draft.sections[1].rows.push({values:["A","B","C"],status:"Todo",date:"2027-02-30"});
  assert.equal(config.configSchema.safeParse(draft).success,false);
});

test("rapid edits are serialized and a failed latest save can be retried",async()=>{
  const calls=[],status=[];
  let release;
  const queue=createSaveQueue(1,async(revision,config)=>{
    calls.push([revision,config]);
    if(calls.length===1) await new Promise(resolve=>{release=resolve;});
    if(calls.length===2) return {success:false,error:"offline"};
    return {success:true,revision:revision+1};
  },value=>status.push(value));
  queue.enqueue("first");
  const writing=queue.flush();
  queue.enqueue("second");
  queue.enqueue("last");
  release();
  await writing;
  assert.equal(queue.dirty(),true);
  assert.equal(status.at(-1),"failed");
  await queue.flush();
  assert.deepEqual(calls,[[1,"first"],[2,"last"],[2,"last"]]);
  assert.equal(queue.dirty(),false);
});

test("calculator prompts explain the tracker limit without spending a request", async t => {
  const {state, actions} = fixture(t);
  const result = await actions.generateAppConfig("build a simple calculator");
  assert.match(result.error, /cannot run calculations/);
  assert.equal(state.calls, 0);
  assert.equal((await actions.generateAppConfig("Calculator inventory tracker")).success, true);
});

test("Gemini retries unavailable models once and respects explicit overrides", async () => {
  const {generationModels, withModelFallback, generationError} = require("../features/gemini.ts");
  const models = generationModels({});
  assert.notEqual(models.primary, models.fallback);
  assert.equal(generationModels({GEMINI_MODEL:"custom"}).fallback, "");
  assert.equal(generationModels({GEMINI_MODEL:"a", GEMINI_FALLBACK_MODEL:"a"}).fallback, "");
  for (const error of [{statusCode:503}, {status:503}, {status:404}]) {
    const calls = [];
    const result = await withModelFallback(models, async name => {
      calls.push(name);
      if (name === models.primary) throw error;
      return "ok";
    });
    assert.deepEqual(calls, [models.primary, models.fallback]);
    assert.equal(result, "ok");
  }
  for (const status of [400, 403, 429, 503]) {
    let calls = 0;
    await assert.rejects(withModelFallback(models, async () => {
      calls++;
      throw Object.assign(new Error("provider-secret"), {status});
    }));
    assert.equal(calls, status === 503 ? 2 : 1);
  }
  assert.match(generationError({lastError:{statusCode:429}}, "assistant"), /quota/);
  assert.match(generationError({status:503}, "builder"), /temporarily unavailable/);
});
