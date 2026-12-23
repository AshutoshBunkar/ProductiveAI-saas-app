const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { PgDialect } = require("drizzle-orm/pg-core");
const ts = require("typescript");
const code = ts.transpileModule(require("node:fs").readFileSync("features/usage.ts","utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

// Keep the actual compare-and-swap SQL, adapting only the Postgres clock and JSON types.
function fixture(t, env = {}) {
  const memory = new DatabaseSync(":memory:");
  t.after(() => memory.close());
  const state = { now: 1_800_000_000_000, userId: "a" };
  const dialect = new PgDialect();
  const db = { async execute(query) {
    if (state.offline) throw Error("offline");
    const { sql, params } = dialect.sqlToQuery(query);
    const stmt = sql.replace(/floor\(extract.*::bigint/, String(state.now))
      .replaceAll("::jsonb","").replaceAll(" jsonb "," text ").replace(/\$\d+/g,"?");
    try {
      const rows = memory.prepare(stmt).all(...params);
      for (const row of rows) if (row.attempts) row.attempts = JSON.parse(row.attempts);
      return { rows };
    } catch (err) {
      if (/no such table/.test(err.message)) throw { cause: { code:"42P01" } };
      throw err;
    }
  }};
  const mocks = { "@/db": { db }, "@clerk/nextjs/server": { auth: async () => ({userId:state.userId}) } };
  const mod = {};
  new Function("require","exports","process",code)(id=>mocks[id] ?? require(id),mod,{env});
  return { state, reserve: mod.reserve };
}

test("concurrent requests share one final slot and cannot overspend", async t => {
  const { reserve } = fixture(t, { GEMINI_USER_MINUTE:"1" });
  const outcomes = await Promise.all(Array.from({length:20},()=>reserve("gemini")));
  assert.equal(outcomes.filter(x=>!x).length,1);
  assert.equal(outcomes.filter(x=>x?.status===429).length,19);
});

test("shared budget survives account switches and rolls off at exactly 24 hours", async t => {
  const { state, reserve } = fixture(t,{ GEMINI_APP_DAY:"2", GEMINI_USER_DAY:"1" });
  assert.equal(await reserve("gemini"), null);
  const denial = await reserve("gemini");
  assert.match(denial.message,/Your AI/);
  assert.equal(denial.response().headers.get("retry-after"),"86400");
  state.userId = "b";
  state.now += 1000;
  assert.equal(await reserve("gemini"),null);
  state.userId = "c";
  const shared = await reserve("gemini");
  assert.match(shared.message,/shared/);
  assert.equal(shared.retry,86399);
  assert.equal(await reserve("assemblyai"),null);
  state.now += 86399000;
  assert.equal(await reserve("gemini"),null);
});

test("minute window is rolling, and rejected attempts do not spend the day budget",async t=>{
  const { state, reserve } = fixture(t);
  assert.equal(await reserve("assemblyai"),null);
  state.now += 59999;
  assert.equal((await reserve("assemblyai")).retry,1);
  state.now++;
  assert.equal(await reserve("assemblyai"),null);
  state.now += 60000;
  assert.equal(await reserve("assemblyai"),null);
  assert.equal((await reserve("assemblyai")).retry,86280);
});

test("no session, disabled budgets, malformed settings and offline storage fail closed",async t=>{
  const { state, reserve } = fixture(t,{ GEMINI_APP_DAY:"0", LIVEBLOCKS_USER_DAY:"bad" });
  state.userId = null;
  assert.equal((await reserve("gemini")).status,401);
  state.userId = "a";
  assert.equal((await reserve("gemini")).status,503);
  assert.equal((await reserve("liveblocks")).status,503);
  state.offline = true;
  assert.equal((await reserve("assemblyai")).status,503);
});
