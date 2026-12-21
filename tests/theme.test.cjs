const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

const provider = readFileSync("app/components/ThemeProvider.tsx", "utf8");
const script = provider.match(/__html: `([\s\S]*?)`/)[1];
function paint(theme, dark, cache = {}, cacheKey = "user:a") {
  const document = { documentElement: { dataset: { theme } }, currentScript: { dataset: { cacheKey } } };
  vm.runInNewContext(script, {
    document, matchMedia: () => ({ matches: dark }),
    localStorage: { getItem: key => cache[key] },
  });
  return document.documentElement.dataset.theme;
}

test("explicit saved theme wins before hydration", () => {
  assert.equal(paint("dark", false, {"user:a":"light"}), "dark");
  assert.equal(paint("light", true), "light");
});
test("system follows the OS even with stale cached preferences", () => {
  assert.equal(paint("system", true, {"user:a":"light"}), "dark");
  assert.equal(paint("system", false), "light");
});
test("settings outage uses only the active account cache and tolerates blocked storage", () => {
  assert.equal(paint(undefined, false, {"user:a":"dark"}), "dark");
  assert.equal(paint(undefined, false, {"user:b":"dark"}), "light");
  assert.equal(paint(undefined, true, null), "dark");
  assert.equal(paint(undefined, false, {"user:a":"invalid"}), "light");
});
