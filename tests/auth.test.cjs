const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");

function load(path, mocks = {}) {
  const source = readFileSync(require.resolve("../app/" + path), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: path,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const resolve = name => mocks[name] ?? require(name);
  new Function("require", "exports", "window", "console", "process", outputText)(
    resolve, exports, mocks.window, { error() {} }, mocks.process ?? process
  );
  return exports;
}

const paths = load("components/authPaths.ts");
const profile = { id: "abc", emailAddresses: [{ emailAddress: "a@example.test" }] };

test("Clerk accepts 14 seconds of local clock drift only in development", async () => {
  const { generateKeyPairSync, sign } = require("node:crypto");
  const { verifyToken } = require("@clerk/backend");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwtKey = publicKey.export({ type: "spki", format: "pem" });
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  function token(offset) {
    const iat = Math.floor(Date.now() / 1000) + offset;
    const data = encode({ alg: "RS256", typ: "JWT", kid: "test" }) + "." +
      encode({ sub: "user_test", sid: "sess_test", iat, nbf: iat - 30, exp: iat + 60 });
    return data + "." + sign("sha256", Buffer.from(data), privateKey).toString("base64url");
  }
  function options(mode) {
    const proxy = load("../proxy.ts", {
      process: { env: { NODE_ENV: mode } },
      "@clerk/nextjs/server": { createRouteMatcher: () => () => false, clerkMiddleware: (_, config) => config },
    });
    return { jwtKey, ...proxy.default };
  }
  const local = options("development");
  const session = token(14);
  assert.equal((await verifyToken(session, local)).sub, "user_test");
  await assert.rejects(verifyToken(session, options("production")), /iat.*future/i);
  await assert.rejects(verifyToken(token(35), local), /future|not before/i);
  await assert.rejects(verifyToken(token(-120), local), /expired/i);
});

function setup({ id = "abc", user = profile, providerError, saveError, actor = { id: 1 } } = {}) {
  const calls = [];
  const { syncAccount } = load("sync-user/sync.ts", {
    "server-only": {},
    "@clerk/nextjs/server": {
      auth: async () => ({ userId: id }),
      currentUser: async () => {
        calls.push("profile");
        if (providerError) throw new Error();
        return user;
      },
    },
    "@/db/access": { actorFor: async key => { calls.push("lookup:" + key); return actor; } },
    "@/db/users": { upsertUserFromClerk: async row => {
      calls.push("save:" + row.id);
      if (saveError) throw saveError;
    } },
  });
  return { syncAccount, calls };
}

test("Signed-out sync never reads profiles or touches the database", async () => {
  const { syncAccount, calls } = setup({ id: null });
  assert.equal(await syncAccount(), "session");
  assert.deepEqual(calls, []);
});

test("A missing or mismatched Clerk identity cannot write a profile", async () => {
  for (const user of [null, { ...profile, id: "other" }]) {
    const { syncAccount, calls } = setup({ user });
    assert.equal(await syncAccount(), "session");
    assert.deepEqual(calls, ["profile"]);
  }
});

test("User sync checks the dashboard lookup before redirecting", async () => {
  const { syncAccount, calls } = setup();
  assert.equal(await syncAccount(), null);
  assert.deepEqual(calls, ["profile", "save:abc", "lookup:abc"]);
  assert.equal(await setup({ actor: null }).syncAccount(), "database");
});

test("Missing email, duplicate account and database outage have separate recovery states", async () => {
  assert.equal(await setup({ user: { id: "abc", emailAddresses: [] } }).syncAccount(), "email");
  assert.equal(await setup({ saveError: new Error("wrapped", { cause: { code: "23505" } }) }).syncAccount(), "conflict");
  assert.equal(await setup({ saveError: new Error() }).syncAccount(), "database");
});

test("Profile outages only allow an existing account matching the verified session", async () => {
  const { syncAccount, calls } = setup({ providerError: true });
  assert.equal(await syncAccount(), null);
  assert.deepEqual(calls, ["profile", "lookup:abc"]);
  assert.equal(await setup({ providerError: true, actor: null }).syncAccount(), "provider");
});

test("Return paths keep local invitations and reject external or recursive redirects", () => {
  assert.equal(paths.destination("https://app.test/invite/a", "https://app.test"), "/invite/a");
  assert.equal(paths.destination("/notes?item=note_a"), "/notes?item=note_a");
  for (const url of ["//other.test/notes", "/api/notes", "/sign-in", "/sign-up", "/sync-user", "/notes/../sign-in"]) {
    assert.equal(paths.destination(url), "/");
  }
});

function browser(signedIn) {
  const redirects = [];
  const effects = [];
  let refreshes = 0;
  const mocks = {
    window: { location: { origin: "https://app.test", replace: url => redirects.push(url) } },
    react: { useEffect: fn => effects.push(fn), useState: init => [init, () => {}] },
    "next/navigation": { useSearchParams: () => new URLSearchParams() },
    "@clerk/nextjs": {
      SignIn: "signin-form", SignUp: "signup-form", useClerk: () => ({}),
      useAuth: () => ({ isLoaded: true, isSignedIn: signedIn, getToken: async () => { refreshes++; return "session"; } }),
    },
    "./authPaths": paths, "../components/authPaths": paths,
  };
  async function render(file, props) {
    const view = load(file, mocks).default(props);
    const cleanups = effects.splice(0).map(fn => fn());
    await new Promise(resolve => setImmediate(resolve));
    cleanups.forEach(fn => fn?.());
    return view;
  }
  return { render, redirects, refreshes: () => refreshes };
}

test("Both auth pages skip the Clerk form for active sessions", async () => {
  for (const mode of ["sign-in", "sign-up"]) {
    const active = browser(true);
    const view = await active.render("components/AuthForm.tsx", { mode });
    assert.equal(view.props.children.props.role, "status");
    assert.deepEqual(active.redirects, ["/sync-user"]);
    const guest = browser(false);
    const form = await guest.render("components/AuthForm.tsx", { mode });
    assert.equal(form.props.children.props.forceRedirectUrl, "/sync-user");
    assert.deepEqual(guest.redirects, []);
  }
});

test("A missing server cookie permits one refresh then stops redirecting", async () => {
  const active = browser(true);
  const props = { next: "/", problem: "session", refreshed: false };
  await active.render("sync-user/SyncRecovery.tsx", props);
  await active.render("sync-user/SyncRecovery.tsx", { ...props, refreshed: true });
  assert.equal(active.refreshes(), 1);
  assert.deepEqual(active.redirects, ["/sync-user?refreshed=1"]);
  const guest = browser(false);
  await guest.render("sync-user/SyncRecovery.tsx", props);
  assert.deepEqual(guest.redirects, ["/sign-in"]);
});

test("Workspace invitations survive authentication and sync", () => {
  const path = "/workspaces/invite/" + "a".repeat(64);
  const url = new URL(paths.syncPath(paths.destination(path)), "https://app.test");
  assert.equal(url.searchParams.get("next"), path);
});

function invitation({ status = "pending", verified = true, expired = false, member = false, role = "member" } = {}) {
  const invite = { id: 1, workspaceId: 7, email: "a@example.test", status, role,
    expiresAt: new Date(Date.now() + (expired ? -60000 : 60000)) };
  const reads = [[{ id: 3 }], [invite], member ? [{ id: 4 }] : []];
  let writes = 0;
  const db = {
    select() { return this; }, from() { return this; }, where() { return this; },
    limit() { return reads.shift(); },
    execute() { writes++; return { rows: [{ workspace_id: 7 }] }; },
  };
  const { acceptWorkspaceInvite } = load("api/workspaces/acceptInvite.ts", {
    "@/db": { db }, "@/db/schema": { users: {}, workspaceMembers: {}, workspaceInvites: {} },
    "@clerk/nextjs/server": { currentUser: async () => ({
      id: "abc", emailAddresses: [{ emailAddress: "A@example.test", verification: { status: verified ? "verified" : "unverified" } }],
    }) },
  });
  return { accept: () => acceptWorkspaceInvite("a".repeat(64)), writes: () => writes };
}

test("Only verified, valid invitations can add workspace members", async () => {
  for (const [options, code] of [[{ verified: false }, 403], [{ expired: true }, 410],
    [{ role: "owner" }, 404], [{ status: "accepted" }, 410], [{ status: "revoked" }, 410]]) {
    const flow = invitation(options);
    assert.equal((await flow.accept()).status, code);
    assert.equal(flow.writes(), 0);
  }
  for (const existing of [false, true]) {
    const flow = invitation(existing ? { status: "accepted", member: true } : {});
    assert.deepEqual(await (await flow.accept()).json(), { success: true, workspaceId: 7 });
    assert.equal(flow.writes(), existing ? 0 : 1);
  }
});

test("Workspace link generation uses the request origin and limits admin invitations to owners", async () => {
  async function create(role) {
    const reads = [[{ id: 2 }], [{ role }], [], []];
    const db = {
      select() { return this; }, from() { return this; }, where() { return this; },
      innerJoin() { return this; }, limit() { return reads.shift(); }, insert() { return this; },
      values(row) { return { returning: () => [row] }; },
    };
    const { POST } = load("api/workspaces/[id]/invites/route.ts", {
      "@/db": { db }, "@/db/schema": { users: {}, workspaceMembers: {}, workspaceInvites: {} },
      "@clerk/nextjs/server": { currentUser: async () => profile },
      crypto: { default: require("node:crypto") },
    });
    return POST(new Request("https://zspace.example/api/workspaces/7/invites", {
      method: "POST", body: JSON.stringify({ email: " Guest@example.test ", role: "admin" }),
    }), { params: Promise.resolve({ id: "7" }) });
  }
  assert.equal((await create("admin")).status, 403);
  const response = await create("owner");
  assert.equal(response.status, 201);
  const data = await response.json();
  assert.equal(data.email, "guest@example.test");
  assert.match(data.inviteUrl, /^https:\/\/zspace\.example\/workspaces\/invite\/[a-f0-9]{64}$/);
});
