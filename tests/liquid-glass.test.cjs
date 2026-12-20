const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");

function render(width, height, radius) {
  const canvas = {
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }) => { canvas.data = data; },
    }),
    toDataURL: () => "data:image/png",
  };
  const source = readFileSync(require.resolve("../app/components/Glass.tsx"), "utf8");
  const moduleExports = {};
  new Function("require", "exports", "document", ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText)(require, moduleExports, { createElement: () => canvas });
  moduleExports.rimMap(width, height, radius, Math.min(radius, 32));
  return {
    width: canvas.width, height: canvas.height,
    sample(x, y) {
      const i = (y * canvas.width + x) * 4;
      return Array.from(canvas.data.slice(i, i + 2));
    },
  };
}

test("glass preserves the center and bends each edge inward", () => {
  const { sample } = render(160, 44, 22);
  assert.deepEqual(sample(80, 22), [128, 128]);
  assert.deepEqual(sample(0, 0), [128, 128]);
  assert.ok(sample(0, 22)[0] > 128);
  assert.ok(sample(159, 22)[0] < 128);
  assert.ok(sample(80, 0)[1] > 128);
  assert.ok(sample(80, 43)[1] < 128);
  assert.ok(sample(7, 7).every(channel => channel > 128));
});

test("tall sidebar displacement maps cap resolution and preserve aspect ratio", () => {
  const { width, height, sample } = render(260, 2048, 28);
  assert.equal(width, 130);
  assert.equal(height, 1024);
  assert.deepEqual(sample(65, 500), [128, 128]);
  assert.ok(sample(0, 500)[0] > 128);
});

const navigation = {};
const source = readFileSync(require.resolve("../app/components/backNavigation.ts"), "utf8");
new Function("exports", ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(navigation);

const screen = path => new URL(path, "https://zspace.example");

test("Back retraces workspace screens and distinct settings tabs", () => {
  for (const [from, to] of [
    ["/calendar", "/tasks"],
    ["/settings?tab=ai", "/settings?tab=notifications"],
    ["/notes", "/pages-spaces/2/pages/5"],
    ["/ai-assistant/7", "/whiteboard"],
    ["/workspace-settings", "/"],
  ]) {
    assert.equal(navigation.backTarget(screen(from), screen(to).href), null);
  }
});

test("Back never reopens an invitation, authentication, external site or duplicate route", () => {
  for (const path of ["/invite/token", "/workspaces/invite/token", "/sync-user", "/sign-in",
    "https://elsewhere.example/calendar", "/calendar#today", "/calendar"]) {
    assert.equal(navigation.backTarget(screen("/calendar"), screen(path).href), "/");
  }
});

test("direct links have predictable parent screens without browser history", () => {
  for (const [path, parent] of [
    ["/pages-spaces/2/pages/5", "/pages-spaces/2"],
    ["/pages-spaces/2", "/pages-spaces"],
    ["/ai-apps/1", "/ai-template-builder"],
    ["/ai-assistant/2", "/ai-assistant"],
    ["/settings?tab=ai", "/settings"],
    ["/workspaces/create", "/workspace-settings"],
    ["/tasks", "/"],
  ]) {
    assert.equal(navigation.backTarget(screen(path)), parent);
  }
});
