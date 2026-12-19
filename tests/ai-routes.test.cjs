const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const ts = require("typescript");

// Exercise the route handlers without a Clerk session or live provider credentials.
function loadRoute(path, userId, fetch) {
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
      if (name === "@clerk/nextjs/server") return { auth: async () => ({ userId }) };
      if (name === "next/server") return { NextResponse: Response };
      if (name === "@google/generative-ai") return { GoogleGenerativeAI: class {} };
      throw new Error("Unexpected import " + name);
    },
  });
  return handlers;
}

const voiceRoutes = ["assemblyai/token", "assemblyai/agent-token"];
for (const path of [...voiceRoutes, "ai-refine", "whiteboard/generate-diagram"]) {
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
