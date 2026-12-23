const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");

function load(file, mocks = {}) {
  const {outputText} = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
  });
  const exports = {};
  new Function("require", "exports", "process", outputText)(
    name => mocks[name] ?? require(name), exports, {env:{GEMINI_API_KEY:"stub"}});
  return exports;
}

const diagram = load("features/whiteboard/diagram.ts");
const {createSceneSaver} = load("features/whiteboard/sceneSaver.ts");
const nodes = ["start","check","extra","end","next"].map(id => ({
  id, label:id, type:"rectangle", color:"#bfdbfe",
}));
const edges = [["start","check"],["check","end"],["check","extra"],["extra","end"],["end","next"]]
  .map(([from,to]) => ({from,to}));
const data = {title:"Example", nodes, edges};

test("layout places merges below all their predecessors and keeps loop arrows bound", () => {
  const graph = {...data,edges:[...edges,{from:"next",to:"check",label:"Retry"}]};
  const elements = diagram.layoutDiagram(diagram.diagramSchema.parse(graph),"flowchart",800,0);
  const shapes = new Map(elements.filter(e=>e.id).map(e=>[e.id,e]));
  assert.ok([...shapes.values()].every(s => s.x >= 800));
  for (const edge of edges) assert.ok(shapes.get(edge.from).y < shapes.get(edge.to).y);
  const back = elements.at(-1);
  assert.equal(back.start.id,"next");
  assert.equal(back.end.id,"check");
  assert.equal(back.label.text,"Retry");
  assert.equal(back.points.length,4);
  const process = diagram.layoutDiagram(data,"process",0,0);
  assert.ok(process[4].x > process[3].x);
  assert.equal(diagram.layoutDiagram(data,"mindmap",0,0).at(-1).endArrowhead,null);
});

test("malformed or oversized diagrams never reach the canvas", () => {
  for (const bad of [
    {nodes:[]}, {nodes:[...nodes,nodes[0]]}, {edges:edges.slice(1)},
    {edges:[...edges,{from:"check",to:"missing"}]},
    {edges:[...edges,{from:"start",to:"start"}]},
    {nodes:[{...nodes[0],color:"invalid"},...nodes.slice(1)]},
    {nodes:Array.from({length:16},(_,i)=>({...nodes[0],id:String(i)}))},
  ]) assert.equal(diagram.diagramSchema.safeParse({...data,...bad}).success,false);
});

test("diagram endpoint validates before Gemini and returns safe, actionable errors", async () => {
  let result, calls = 0;
  class GoogleGenerativeAI {
    getGenerativeModel() {
      return {generateContent: async () => {
        calls++;
        if (result instanceof Error) throw result;
        return {response:{text:()=>result}};
      }};
    }
  }
  const {POST} = load("app/api/whiteboard/generate-diagram/route.ts", {
    "@/features/usage": { reserve: async () => null, UsageError: class extends Error {} },
    "@/features/gemini":load("features/gemini.ts"),
    "@/features/user/ai":{aiAllowed:async()=>true},
    "@clerk/nextjs/server":{auth:async()=>({userId:"demo"})},
    "next/server":{NextResponse:Response},
    "@google/generative-ai":{GoogleGenerativeAI},
    "@/features/whiteboard/diagram":diagram,
  });
  const send = (body={prompt:"Diagram this"}) => POST({json:async()=>body});
  for (const body of [null,{prompt:" "},{prompt:"x".repeat(2001)},{prompt:"x",diagramType:"fake"}]) {
    assert.equal((await send(body)).status,400);
  }
  assert.equal(calls,0);
  for (result of ["not JSON","{}",JSON.stringify({...data,edges:[]})]) assert.equal((await send()).status,502);
  result = Object.assign(new Error("sensitive provider message"),{status:429});
  const limited = await send();
  assert.equal(limited.status,429);
  assert.doesNotMatch(await limited.text(),/sensitive/);
  result = JSON.stringify(data);
  assert.deepEqual(await (await send()).json(),data);
});

test("switching boards flushes only the last drawing and attached images, ignoring pointer changes", () => {
  const saved = [];
  const initial = {elements:[],files:{},appState:{}};
  const saver = createSceneSaver(initial, scene => saved.push(scene), () => {});
  saver.change([], {cursor:"crosshair"}, {});
  saver.flush();
  assert.equal(saved.length,0);
  const image = {id:"a",type:"image",fileId:"img",version:1};
  saver.change([image], {}, {});
  saver.change([image,{id:"deleted",isDeleted:true}], {scrollX:12}, {img:{dataURL:"ok"},unused:{}});
  saver.flush();
  image.version = 2;
  saver.flush();
  assert.equal(saved.length,1);
  assert.equal(saved[0].elements[0].version,1);
  assert.deepEqual(saved[0].files,{img:{dataURL:"ok"}});
  assert.equal(saved[0].appState.scrollX,12);
});

test("workspace storage stays separate and a failed write can be retried", async t => {
  const memory = new Map();
  let full = false;
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:key=>memory.get(key) ?? null,
    setItem(key,value){ if(full) throw Error("full"); memory.set(key,value); },
  }});
  t.after(()=>{if(old) Object.defineProperty(globalThis,"localStorage",old); else delete globalThis.localStorage;});
  const {useWhiteboardStore:store,useStorageError} = load("features/whiteboard/store.ts");
  async function open(name) {
    store.persist.setOptions({name});
    await store.persist.rehydrate();
  }
  await open("one");
  const id = store.getState().createWhiteboard("Draft");
  full=true;
  store.getState().renameWhiteboard(id,"Revised");
  assert.equal(useStorageError.getState(),true);
  full=false;
  store.setState({});
  assert.equal(useStorageError.getState(),false);
  await open("two");
  assert.deepEqual(store.getState().whiteboards,[]);
  await open("one");
  assert.equal(store.getState().whiteboards[0].name,"Revised");
  store.getState().deleteWhiteboard(id);
  store.getState().updateWhiteboardContent(id,{elements:[]});
  assert.deepEqual(store.getState().whiteboards,[]);
});

test("a concurrent whiteboard edit preserves a recovered copy and avoids stale replacement", () => {
  const {mergeBoards} = load("features/whiteboard/useBoardDocuments.ts", {
    "@/app/components/dashboardData": {}, "./store": {generateId: () => "board_copy"},
  });
  const local = { id:"board_a", name:"Sketch", updatedAt:"local" };
  const state = {whiteboards:[local], activeWhiteboardId:local.id, revisions:{board_a:1}, pending:{board_a:true}};
  const remote = {id:local.id,revision:2,document:{...local,updatedAt:"remote"}};
  const merged = mergeBoards(state,[remote]);
  assert.equal(merged.conflict,true);
  assert.equal(merged.snapshot.activeWhiteboardId,"board_copy");
  assert.deepEqual(merged.snapshot.pending,{board_copy:true});
  assert.equal(merged.snapshot.whiteboards[0].updatedAt,"remote");
  assert.equal(merged.snapshot.whiteboards[1].updatedAt,"local");
  assert.equal(mergeBoards(merged.snapshot,[remote]).snapshot.whiteboards.length,2);
});

test("shared canvas panning and zoom alone do not create workspace edits", () => {
  const save = createSceneSaver({elements:[],files:{},appState:{}},()=>assert.fail("unexpected change"),()=>{},true);
  save.change([], {scrollX:30,scrollY:22,zoom:{value:1.4}}, {});
  save.flush();
});
