const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const moduleExports = {};
const source = readFileSync(require.resolve("../app/components/dashboardData.ts"), "utf8");
new Function("require", "exports", ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(require, moduleExports);
const { taskSummary, localKey, localItems, recentItems, taskHref } = moduleExports;
const now = new Date(2026, 11, 19, 16, 30);
const today = "2026-12-19";
const yesterday = "2026-12-18";
const tomorrow = "2026-12-20";
const task = { id: 1, title: "Review", status: "draft", dueDate: today, updatedAt: now };

test("due today stays open until local midnight and cancelled work is excluded", () => {
  const tasks = [task, { ...task, id: 2, dueDate: yesterday },
    { ...task, id: 3, status: "completed", dueDate: yesterday },
    { ...task, id: 4, status: "cancelled", dueDate: yesterday }];
  const summary = taskSummary(tasks, new Date(2026, 11, 19, 23, 59));
  assert.equal(summary.total, 3);
  assert.equal(summary.completed, 1);
  assert.equal(summary.progress, 33);
  assert.equal(summary.open.length, 2);
  assert.deepEqual(summary.overdue.map(t => t.id), [2]);
  assert.equal(taskSummary(tasks, new Date(2026, 11, 20)).overdue.length, 2);
  assert.equal(taskSummary([], now).progress, 0);
});

test("combine events on one day, keep distinct deadlines, and count beyond the visible list", () => {
  const tasks = [
    { ...task, scheduledDate: today, reminderDate: today, reminderTime: "17:00" },
    { ...task, id: 2, scheduledDate: today, dueDate: tomorrow, reminderDate: today, reminderTime: "09:00" },
    ...Array.from({ length: 8 }, (_, i) => ({ ...task, id: 3 + i })),
  ];
  const summary = taskSummary(tasks, now);
  assert.equal(summary.today.length, 10);
  assert.deepEqual(summary.today[0].labels, ["Due", "Scheduled", "Reminder 17:00"]);
  assert.deepEqual(summary.today[1].labels, ["Scheduled"]);
  assert.equal(summary.agenda.at(-1).day, tomorrow);
  assert.equal(summary.agenda.length, 11);
});

test("separate local work by account and workspace, skip trash and link to the selected document", () => {
  const key = localKey("notes", "alex", 3);
  assert.equal(key, "zspace:notes:alex:3");
  assert.notEqual(key, localKey("notes", "alex", null));
  assert.notEqual(key, localKey("notes", "sam", 3));
  const notes = localItems("notes", JSON.stringify({ state: { notes: [
    { id: "a b", title: "Plan", updatedAt: yesterday },
    { id: "b", title: "Discard", updatedAt: tomorrow, isDeleted: true },
  ] } }));
  const boards = localItems("whiteboard", JSON.stringify({ state: { whiteboards: [
    { id: "x", name: "Sketch", updatedAt: tomorrow },
  ] } }));
  const recent = recentItems({ boards: [], spaces: [], tasks: [task], pages: [] }, [...notes, ...boards]);
  assert.deepEqual(recent.map(i => i.title), ["Sketch", "Review", "Plan"]);
  assert.deepEqual(recent.map(i => i.href), ["/whiteboard?item=x", "/calendar?task=1", "/notes?item=a%20b"]);
  assert.equal(taskHref({ ...task, boardId: 5 }), "/tasks?board=5&task=1");
  assert.deepEqual(localItems("notes", null), []);
  assert.throws(() => localItems("notes", "{}"));
});
