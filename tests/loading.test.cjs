const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const source = readFileSync("app/components/Loading.tsx", "utf8");
const loaders = {};
new Function("require", "exports", ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText)(require, loaders);
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test("skeletons announce one contextual status and hide decorative placeholders", () => {
  for (const [kind, label] of Object.entries({
    calendar: "Loading calendar", board: "Loading board", notes: "Opening notes",
    agenda: "Loading tasks", settings: "Loading workspace settings",
  })) {
    const html = render(loaders.LoadingSkeleton, {kind});
    assert.equal(html.match(/role="status"/g)?.length, 1);
    assert.ok(html.includes(label));
    assert.match(html, /class="preview-shapes" aria-hidden="true"/);
    assert.doesNotMatch(html, /<button|tabindex|aria-valuenow/i);
  }
});

test("orb and dots leave accessible labels to the surrounding status or control", () => {
  for (const component of [loaders.LiquidOrb, loaders.ActivityDots]) {
    assert.match(render(component), /^<span[^>]*aria-hidden="true"/);
  }
  assert.match(render(loaders.LiquidLoader, {label:"Opening workspace"}), /role="status".*Opening workspace/);
  assert.match(render(loaders.InlineActivity, {label:"Saving"}), /Saving/);
});

test("loading motion is opt-in and never blocks static feedback", () => {
  const css = readFileSync("app/loading.css", "utf8");
  const block = css.match(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/);
  assert.ok(block);
  assert.doesNotMatch(css.replace(block[0], ""), /animation\s*:/);
});

test("the route loader announces the destination without exposing IDs", () => {
  let path = "/";
  const compile = (file, imports) => {
    const exports = {};
    const js = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    new Function("require", "exports", js)(id => imports[id] ?? require(id), exports);
    return exports;
  };
  const titles = compile("app/components/routeTitles.ts", {});
  const Loading = compile("app/loading.tsx", {
    "next/navigation": { usePathname: () => path },
    "./components/Loading": loaders,
    "./components/routeTitles": titles,
  }).default;
  for (const [url, expected] of Object.entries({
    ...titles.tabTitles, "/notes/": "Notes", "/ai-assistant/123": "conversation",
    "/pages-spaces/123": "space", "/pages-spaces/123/pages/456": "page",
    "/ai-apps/123": "AI app", "/invite/123": "board invitation",
    "/workspaces/invite/123": "workspace invitation", "/unknown": "page",
  })) {
    path = url;
    const html = render(Loading);
    assert.ok(html.includes("Opening " + expected.replace("&", "&amp;")), url);
    assert.doesNotMatch(html, /123|456/);
  }
});
