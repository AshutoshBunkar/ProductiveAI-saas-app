const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const ts = require("typescript");

// Exercise the route handlers without a Clerk session or live provider credentials.
function loadRoute(path, userId, fetch, Gemini = class {}, reserve = async () => null) {
  const source = readFileSync(require.resolve("../app/api/" + path + "/route.ts"), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const handlers = {};
  runInNewContext(outputText, {
    exports: handlers,
    process: { env: { ASSEMBLYAI_API_KEY: "test", GEMINI_API_KEY: "test" } },
    fetch,
    require(name) {
      if (name === "@/features/usage") return {reserve, UsageError: class extends Error {}};
      if (name === "@/features/gemini") return generation;
      if (name === "@/features/user/ai") return { aiAllowed: async () => userId !== "disabled" };
      if (name === "@/features/whiteboard/diagram") return {};
      if (name === "@clerk/nextjs/server") return { auth: async () => ({ userId }) };
      if (name === "next/server") return { NextResponse: Response };
      if (name === "@google/generative-ai") return { GoogleGenerativeAI: Gemini };
      throw new Error("Unexpected import " + name);
    },
  });
  return handlers;
}

const generation = {};
new Function("exports", ts.transpileModule(readFileSync("features/gemini.ts","utf8"), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText)(generation);

const voiceRoutes = ["assemblyai/token", "assemblyai/agent-token"];
for (const path of [...voiceRoutes, "ai-refine", "whiteboard/generate-diagram"]) {
  test(path + " honors disabled AI before using providers", async t=>{
    const fetch = t.mock.fn();
    const { GET, POST } = loadRoute(path, "disabled", fetch);
    assert.equal((await (GET ?? POST)({})).status,403);
    assert.equal(fetch.mock.callCount(),0);
  });
  test(path + " rejects signed-out requests before reading input or contacting providers", async (t) => {
    const fetch = t.mock.fn();
    const json = t.mock.fn();
    const { GET, POST } = loadRoute(path, null, fetch);
    const response = await (GET ?? POST)({ json });
    assert.equal(response.status, 401);
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(json.mock.callCount(), 0);
  });
}

for (const path of voiceRoutes) {
  test(path + " validates upstream tokens and prevents caching", async () => {
    const { GET } = loadRoute(path, "user", async () => Response.json({ token: "temporary" }));
    const response = await GET();
    assert.deepEqual(await response.json(), { token: "temporary" });
    assert.match(response.headers.get("cache-control"), /no-store/);
    const bad = loadRoute(path, "user", async () => Response.json({ token: " " }));
    assert.equal((await bad.GET()).status, 502);
  });
}

function microphone() {
  const source = readFileSync("features/ai-assistant/lib/useDictation.ts", "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const state = { sent: [], stopped: false, closed: false, exports: {} };
  class AudioContext {
    sampleRate = 16000;
    audioWorklet = { addModule: async () => {} };
    async resume() {}
    async close() { state.closed = true; }
    createMediaStreamSource() { return {connect() {}}; }
  }
  class WebSocket {
    static OPEN = 1;
    readyState = 1;
    constructor(url) { state.url = url; state.ws = this; }
    send(raw) { state.sent.push(JSON.parse(raw).type); }
    close() { this.readyState = 3; }
  }
  const track = {stop() {state.stopped = true;}};
  const mediaDevices = {getUserMedia: async () => ({ getTracks: () => [track], getAudioTracks: () => [track] })};
  runInNewContext(outputText, {
    exports: state.exports, navigator: {mediaDevices}, window: {AudioContext}, AudioContext,
    AudioWorkletNode: class {port = {}; connect() {} disconnect() {}},
    WebSocket, AbortController, URLSearchParams, DOMException, setTimeout, clearTimeout,
    fetch: async () => Response.json({ token: "temporary" }),
    require: () => ({
      useState: value => [value, () => {}], useRef: current => ({current}),
      useCallback: fn => fn, useEffect: fn => {state.cleanup = fn();},
    }),
  });
  state.emit = data => state.ws.onmessage({data:JSON.stringify(data)});
  return Object.assign(state, state.exports.useDictation());
}

test("dictation keeps final words, ignores duplicates and releases the microphone before ending", async () => {
  const mic = microphone();
  const words = [];
  await mic.startRecording(text => words.push(text));
  assert.match(mic.url, /streaming.assemblyai.com\/v3\/ws\?sample_rate=16000/);
  mic.emit({type:"Begin"});
  const first = {type:"Turn",turn_order:1,transcript:"Plan",end_of_turn:true};
  mic.emit(first);
  mic.emit(first);
  mic.emit({type:"Turn",turn_order:2,transcript:"tom",end_of_turn:false});
  assert.deepEqual(words, ["Plan"]);
  mic.stopRecording();
  assert.ok(mic.stopped && mic.closed);
  mic.emit({type:"Turn",turn_order:2,transcript:"tomorrow",end_of_turn:true});
  assert.deepEqual(words, ["Plan","tomorrow"]);
  assert.deepEqual(mic.sent, ["ForceEndpoint","Terminate"]);
  assert.equal(mic.ws.readyState,3);
});

test("navigation during microphone permission releases the late stream without opening a socket", async () => {
  const mic = microphone();
  const pending = mic.startRecording(() => assert.fail());
  mic.cleanup();
  await pending;
  assert.ok(mic.stopped && mic.closed);
  assert.equal(mic.ws, undefined);
});

test("notes reject unusable input and safely recover from a model outage", async () => {
  const models = [];
  let result = "Refined text";
  class Gemini {
    getGenerativeModel({model}) {
      models.push(model);
      return {generateContent:async()=>{
        if (models.length===1) throw Object.assign(Error("private"), {status:503});
        if (result instanceof Error) throw result;
        return {response:{text:()=>result}};
      }};
    }
  }
  const {POST} = loadRoute("ai-refine","demo",undefined,Gemini);
  const send = (body={text:"draft",action:"simplify"}) => POST({json:async()=>body});
  for (const body of [null,{text:" ",action:"simplify"},{text:"x",action:"constructor"}])
    assert.equal((await send(body)).status,400);
  assert.equal(models.length,0);
  assert.equal((await (await send()).json()).result,"Refined text");
  assert.equal(models.length,2);
  assert.notEqual(models[0],models[1]);
  result = " ";
  assert.equal((await send()).status,502);
  result = new Error("private");
  assert.doesNotMatch(await (await send()).text(),/private/);
});

test("both voice routes stop before fetching when the shared voice budget is exhausted",async t=>{
  for(const path of voiceRoutes){
    const fetch = t.mock.fn();
    const {GET} = loadRoute(path,"user",fetch,undefined,async provider=>{
      assert.equal(provider,"assemblyai");
      return {response:()=>Response.json({error:"limited"},{status:429})};
    });
    assert.equal((await GET()).status,429);
    assert.equal(fetch.mock.callCount(),0);
  }
});

test("a fallback needs a separate reservation",async t=>{
  const call = t.mock.fn(async()=>{throw Object.assign(Error("unavailable"),{status:503})});
  const blocked = Error("quota");
  await assert.rejects(generation.withModelFallback({primary:"a",fallback:"b"},call,async()=>blocked),/quota/);
  assert.equal(call.mock.callCount(),1);
});

test("dictation requests a short token with a provider-enforced session limit", async ()=>{
  let request;
  const {GET} = loadRoute("assemblyai/token","user",async (_,options)=>{
    request=options;
    return Response.json({token:"temporary"});
  });
  assert.equal((await GET()).status,200);
  assert.equal(request.cache,"no-store");
  assert.deepEqual(JSON.parse(request.body),{product:"streaming",expires_in_seconds:5,max_session_duration_seconds:120});
});
