const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const { drizzle } = require("drizzle-orm/pg-proxy");

// Load the real schema and policy functions without creating a Neon client.
function compile(path) {
  return ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}
require.extensions[".ts"] = (mod, path) => mod._compile(compile(path), path);
const schema = require("../db/schema/index.ts");
const { boards, tasks, boardColumns } = schema;
const local = new DatabaseSync(":memory:");
local.exec(`
  CREATE TABLE users(id, clerk_id, name, email, image_url);
  CREATE TABLE user_settings(user_id, active_workspace_id);
  CREATE TABLE workspace_members(user_id, workspace_id);
  CREATE TABLE boards(id, user_id, workspace_id);
  CREATE TABLE board_members(board_id, user_id, role);
  CREATE TABLE board_columns(id, board_id, name, position, created_at);
  CREATE TABLE conversations(id, user_id, workspace_id);
  INSERT INTO conversations VALUES (1,1,20),(2,2,10);
  CREATE TABLE tasks(id, user_id, workspace_id, column_id, title, description, priority, status DEFAULT 'draft',
    color, due_date, category_slug, scheduled_date, reminder_date, reminder_time, position DEFAULT 0,
    calendar_sync DEFAULT 0, linked_note_id, created_at DEFAULT CURRENT_TIMESTAMP, updated_at DEFAULT CURRENT_TIMESTAMP);
  INSERT INTO users VALUES (1,'owner','A','a',NULL),(2,'editor','B','b',NULL),
    (3,'viewer','C','c',NULL),(4,'outsider','D','d',NULL),(5,'removed','E','e',NULL);
  INSERT INTO user_settings VALUES (1,10),(2,10),(3,10),(4,10),(5,10);
  INSERT INTO workspace_members VALUES (1,10),(2,10),(3,10),(4,10);
  INSERT INTO boards VALUES (1,1,10),(2,1,20),(3,1,NULL),(4,5,NULL);
  INSERT INTO board_members VALUES (1,2,'editor'),(1,3,'viewer'),(1,5,'editor');
  INSERT INTO board_columns(id, board_id) VALUES (11,1),(12,2);
  INSERT INTO tasks(id,user_id,workspace_id,column_id) VALUES (100,3,10,11),(101,3,10,NULL),(102,3,20,NULL),(103,1,10,11);
`);
const db = drizzle(async (sql, params, method) => {
  const stmt = local.prepare(sql.replace(/\$\d+/g, "?"));
  stmt.setReturnArrays(method !== "execute");
  // PostgreSQL returns timestamp-without-time-zone values without the ISO Z suffix.
  const values = params.map(value => {
    if (typeof value === "boolean") return Number(value);
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(value)) return value.slice(0, -1);
    return value;
  });
  return { rows: stmt.all(...values) };
}, { schema });

function load(file, mocks) {
  const exports = {};
  const resolve = name => mocks[name] ?? require(name);
  new Function("require", "exports", compile(require.resolve(file)))(resolve, exports);
  return exports;
}
const mocks = {
  "@/db": { db, ...schema }, "@/db/schema": schema,
  "@clerk/nextjs/server": { auth: async () => ({ userId: null }) },
  "next/server": { NextResponse: Response },
};
const access = load("../db/access.ts", mocks);
mocks["@/db/access"] = access;
const ids = async (table, where) =>
  (await db.select({ id: table.id }).from(table).where(where).orderBy(table.id)).map(r => r.id);

for (const [name, role, read, edit, own] of [
  ["owner", "owner", [1], [1], [1]],
  ["editor", "editor", [1], [1], []],
  ["viewer", "viewer", [1], [], []],
  ["outsider", null, [], [], []],
  ["removed", null, [4], [4], [4]],
]) {
  test(name + " has consistent access to board, column and task data", async () => {
    const actor = await access.actorFor(name);
    assert.equal(await access.boardRole(actor, 1), role);
    assert.deepEqual(await ids(boards, access.boardScope(actor)), read);
    assert.deepEqual(await ids(boards, access.boardScope(actor, "edit")), edit);
    assert.deepEqual(await ids(boards, access.boardScope(actor, "owner")), own);
    assert.deepEqual(await ids(boardColumns, access.editableColumns(actor)), edit.includes(1) ? [11] : []);
    assert.deepEqual(await ids(tasks, access.editableTasks(actor)), edit.includes(1) ? [100,103] : []);
  });
}

test("calendar and AI cannot bypass viewer restrictions", async () => {
  const viewer = await access.actorFor("viewer");
  assert.deepEqual(await ids(tasks, access.personalTasks(viewer)), [100,101]);
  assert.deepEqual(await ids(tasks, access.personalTasks(viewer, true)), [101]);
});

test("signed-out assistant never falls back to another account", async () => {
  const routes = load("../app/api/ai-assistant/conversations/route.ts", mocks);
  const chat = load("../app/api/ai-assistant/chat/route.ts", { ...mocks, ai: {}, "@ai-sdk/google": {} });
  for (const handler of [routes.GET, routes.POST, chat.POST]) assert.equal((await handler()).status, 401);
});

test("Liveblocks only grants the selected board role", async () => {
  let userId;
  class Liveblocks {
    prepareSession() {
      let grant;
      return {
        READ_ACCESS: "read", FULL_ACCESS: "full",
        allow: (room, permission) => { grant = room + ":" + permission; },
        authorize: async () => ({ status: 200, body: grant }),
      };
    }
  }
  const route = load("../app/api/liveblocks-auth/route.ts", {
    ...mocks, "@liveblocks/node": { Liveblocks },
    "@clerk/nextjs/server": { auth: async () => ({ userId }), currentUser: async () => ({ fullName: "Test" }) },
  });
  const request = room => route.POST({ json: async () => ({ room }) });
  for (const [name, permission] of [["owner","full"],["editor","full"],["viewer","read"]]) {
    userId = name;
    assert.equal(await (await request("board_1")).text(), "board_1:" + permission);
    assert.equal((await request("board_2")).status, 403);
  }
  userId = "outsider";
  assert.equal((await request("board_1")).status, 403);
  for (const invalid of ["note_1", "board_1x", "board_*", 1]) assert.equal((await request(invalid)).status, 400);
});

test("moving tasks requires edit rights and the same board", async () => {
  const editor = await access.actorFor("editor");
  assert.equal(await access.canMove(editor, 103, 11), true);
  assert.equal(await access.canMove(editor, 103, 12), false);
  assert.equal(await access.canMove(await access.actorFor("viewer"), 100, 11), false);
});

test("assistant rejects another user's chat and another workspace before contacting AI", async () => {
  const chat = load("../app/api/ai-assistant/chat/route.ts", {
    ...mocks, ai: {}, "@ai-sdk/google": {},
    "@/db/access": { ...access, currentActor: () => access.actorFor("owner") },
  });
  for (const conversationId of [1, 2]) {
    const response = await chat.POST({ json: async () => ({ conversationId, messages: [{ role: "user", text: "hello" }] }) });
    assert.equal(response.status, 404);
  }
});

test("a column reorder with mixed board access is rejected before any updates", async () => {
  const route = load("../app/api/tasks/columns/reorder/route.ts", {
    ...mocks,
    "@/features/tasks/validators": require("../features/tasks/validators/index.ts"),
    "@/db/access": { ...access, currentActor: () => access.actorFor("editor") },
  });
  const response = await route.PUT({ json: async () => ({ columns: [{ id: 11, position: 1 }, { id: 12, position: 0 }] }) });
  assert.equal(response.status, 403);
  assert.equal(local.prepare("select count(position) as changed from board_columns").get().changed, 0);
});

const rules = require("../features/tasks/taskRules.ts");
const validators = require("../features/tasks/validators/index.ts");
function taskRoute(path, name = "owner") {
  return load("../app/api/" + path + "/route.ts", {
    ...mocks, "@/features/tasks/taskRules": rules, "@/features/tasks/validators": validators,
    "@/db/access": { ...access, currentActor: () => access.actorFor(name) },
    "@clerk/nextjs/server": { auth: async () => ({ userId: name }) },
  });
}

test("drop persists sibling order, status and dates, including after reload", async () => {
  local.exec("savepoint moves");
  try {
    local.exec(`
      UPDATE board_columns SET name = 'Todo' WHERE id = 11;
      INSERT INTO board_columns(id,board_id,name) VALUES (13,1,'Done');
      UPDATE tasks SET scheduled_date = '2027-01-05', due_date = '2027-01-10' WHERE id = 103;
    `);
    const move = (column, position, name) => taskRoute("tasks/board-tasks/move", name).PUT({
      json: async () => ({ taskId: 103, targetColumnId: column, newPosition: position }),
    });
    assert.equal((await move(13, 0, "viewer")).status, 403);
    assert.equal((await move(12, 0)).status, 403);
    assert.equal((await move(11, 0)).status, 200);
    const order = () => local.prepare("select id from tasks where column_id=11 order by position, id").all().map(row => row.id);
    assert.deepEqual(order(), [103, 100]);
    assert.equal((await move(13, 0, "editor")).status, 200);
    assert.deepEqual(order(), [100]);
    const row = local.prepare("select * from tasks where id=103").get();
    assert.equal(row.status, "completed");
    assert.equal(row.scheduled_date, "2027-01-05");
    assert.equal(row.due_date, "2027-01-10");
    assert.equal((await move(11, 1)).status, 200);
    assert.deepEqual(order(), [100,103]);
    assert.equal(local.prepare("select status from tasks where id=103").get().status, "scheduled");
  } finally {
    local.exec("rollback to moves; release moves");
  }
});

test("calendar rescheduling and explicit clears update one row without reopening a completed task", async () => {
  local.exec("savepoint dates");
  try {
    local.exec("update tasks set status='completed', due_date='2027-01-10', reminder_date='2027-01-08', reminder_time='13:00' where id=103");
    const route = taskRoute("calendar/tasks/[id]");
    const update = patch => route.PUT({ json: async () => patch }, { params: Promise.resolve({ id: "103" }) });
    assert.equal((await update({ scheduledDate: "2027-02-29" })).status, 400);
    assert.equal((await update({ scheduledDate: "2027-01-07", status: "scheduled" })).status, 200);
    const result = await taskRoute("calendar/tasks").GET(new Request("http://localhost/api/calendar/tasks"));
    const list = await result.json();
    assert.deepEqual(list.map(task => task.id), ["103"]);
    assert.equal(list[0].status, "completed");
    assert.equal(rules.calendarDate(list[0]), "2027-01-07");
    assert.equal((await update({ scheduledDate: null, reminderDate: null, reminderTime: null })).status, 200);
    const row = local.prepare("select * from tasks where id=103").get();
    assert.equal(row.scheduled_date, null);
    assert.equal(row.reminder_time, null);
    assert.equal(row.reminder_date, null);
    assert.equal(row.due_date, "2027-01-10");
    assert.equal(row.column_id, 11);
    assert.equal(row.status, "completed");
  } finally {
    local.exec("rollback to dates; release dates");
  }
});

test("calendar selection uses one day, respects sync, and leaves custom column status intact", () => {
  const task = { columnId: 11, status: "in_progress" };
  assert.equal(rules.onCalendar(task), false);
  assert.equal(rules.onCalendar({ ...task, calendarSync: true }), true);
  assert.equal(rules.onCalendar({ ...task, dueDate: "2027-01-01" }), true);
  assert.equal(rules.onCalendar({ ...task, calendarSync: true, status: "cancelled" }), false);
  assert.equal(rules.columnStatus("Review", task.status), "in_progress");
  assert.equal(rules.schedulingStatus(task.status, null), "in_progress");
  assert.equal(validators.createTaskSchema.parse({ title: "Task", dueDate: "" }).dueDate, null);
});

test("calendar grid, drafts and upcoming lists agree on scheduling and completion", () => {
  const store = load("../features/calendar/store/calendarStore.ts", {
    "@/features/tasks/taskRules": rules,
    "../utils/dateHelpers": require("../features/calendar/utils/dateHelpers.ts"),
  });
  const { getTodayString, getTomorrowString } = require("../features/calendar/utils/dateHelpers.ts");
  const today = getTodayString();
  const tomorrow = getTomorrowString();
  const rows = [
    { id: "1", columnId: 11, status: "draft" },
    { id: "2", columnId: 11, status: "draft", calendarSync: true },
    { id: "3", columnId: 11, status: "in_progress", dueDate: tomorrow, scheduledDate: today },
    { id: "4", columnId: 11, status: "completed", dueDate: today },
    { id: "5", status: "draft", dueDate: tomorrow },
    { id: "6", status: "cancelled", scheduledDate: today },
  ];
  const keys = list => list.map(row => row.id);
  assert.deepEqual(keys(store.selectTasksForDate(rows, today)), ["3", "4"]);
  assert.deepEqual(keys(store.selectTasksForDate(rows, tomorrow)), ["5"]);
  assert.deepEqual(keys(store.selectDraftTasks(rows)), ["2"]);
  assert.deepEqual(keys(store.selectUpcomingGroups(rows).today), ["3"]);
});

test("board insights use workflow status regardless of column order", () => {
  const { computeBoardStats } = require("../features/tasks/utils/index.ts");
  const columns = [{ id: 1, position: 1 }, { id: 2, position: 0 }];
  const dueDate = "2000-01-01";
  const rows = {
    1: [{ status: "in_progress", dueDate }, { status: "draft" }],
    2: [{ status: "completed", dueDate }],
  };
  assert.deepEqual(computeBoardStats(columns, rows),
    { total: 3, completed: 1, inProgress: 1, overdue: 1, completionPct: 33 });
});

test("dashboard loads only the selected workspace and authorized metadata", async () => {
  local.exec("savepoint dashboard");
  try {
    local.exec(`
      ALTER TABLE boards ADD COLUMN name;
      ALTER TABLE boards ADD COLUMN updated_at;
      CREATE TABLE workspaces(id, name);
      INSERT INTO workspaces VALUES (10,'Classes'),(20,'Projects');
      INSERT INTO workspace_members VALUES (1,20);
      CREATE TABLE spaces(id,user_id,workspace_id,name,updated_at,is_archived);
      CREATE TABLE pages(id,space_id,user_id,workspace_id,title,updated_at,is_archived);
      INSERT INTO spaces VALUES (1,1,10,'Math',CURRENT_TIMESTAMP,0),(2,1,20,'AI',CURRENT_TIMESTAMP,0),
        (3,1,10,'Old',CURRENT_TIMESTAMP,1),(4,2,10,'Private',CURRENT_TIMESTAMP,0);
      INSERT INTO pages VALUES (11,1,1,10,'Quiz',CURRENT_TIMESTAMP,0),(12,2,1,20,'Demo',CURRENT_TIMESTAMP,0),
        (13,1,1,10,'Archived',CURRENT_TIMESTAMP,1),(14,3,1,10,'Hidden',CURRENT_TIMESTAMP,0);
    `);
    const page = load("../app/page.tsx", {
      ...mocks, "next/navigation": {}, "./components/AppShell": () => null,
      "./components/DashboardClient": { DashboardClient: () => null },
      "@clerk/nextjs/server": { auth: async () => ({ userId: "owner" }) },
    });
    const read = async () => (await page.default()).props.children.props.data;
    const a = await read();
    assert.equal(a.workspaceName, "Classes");
    assert.deepEqual(a.tasks.map(t => [t.id, t.boardId]), [[103, 1]]);
    assert.deepEqual(a.boards.map(b => b.id), [1]);
    assert.deepEqual(a.spaces.map(s => s.id), [1]);
    assert.deepEqual(a.pages.map(p => p.id), [11]);
    assert.equal(a.chatCount, 0);
    local.exec("update user_settings set active_workspace_id=20 where user_id=1");
    const b = await read();
    assert.equal(b.workspaceName, "Projects");
    assert.deepEqual(b.tasks, []);
    assert.deepEqual(b.boards.map(board => board.id), [2]);
    assert.deepEqual(b.pages.map(p => p.id), [12]);
    assert.equal(b.chatCount, 1);
  } finally {
    local.exec("rollback to dashboard; release dashboard");
  }
});
