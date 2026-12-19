const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const { drizzle } = require("drizzle-orm/pg-proxy");

// Load the real schema and policy functions without creating a Neon client.
function compile(path) {
  return ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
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
  CREATE TABLE tasks(id, user_id, workspace_id, column_id);
  INSERT INTO users VALUES (1,'owner','A','a',NULL),(2,'editor','B','b',NULL),
    (3,'viewer','C','c',NULL),(4,'outsider','D','d',NULL),(5,'removed','E','e',NULL);
  INSERT INTO user_settings VALUES (1,10),(2,10),(3,10),(4,10),(5,10);
  INSERT INTO workspace_members VALUES (1,10),(2,10),(3,10),(4,10);
  INSERT INTO boards VALUES (1,1,10),(2,1,20),(3,1,NULL),(4,5,NULL);
  INSERT INTO board_members VALUES (1,2,'editor'),(1,3,'viewer'),(1,5,'editor');
  INSERT INTO board_columns(id, board_id) VALUES (11,1),(12,2);
  INSERT INTO tasks VALUES (100,3,10,11),(101,3,10,NULL),(102,3,20,NULL),(103,1,10,11);
`);
const db = drizzle(async (sql, params) => {
  const stmt = local.prepare(sql.replace(/\$\d+/g, "?"));
  stmt.setReturnArrays(true);
  return { rows: stmt.all(...params) };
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
