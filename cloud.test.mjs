import test from "node:test";
import assert from "node:assert/strict";
import { createCoach, pennyServer, elevenVoice } from "./server.mjs";
import { example } from "./data.js";
import { database } from "./database.mjs";
import { request, endpoint } from "./cloud.js";
// Never select a deployment database implicitly. These tests write disposable users.
const testDatabase = process.env.PENNY_TEST_DATABASE_URL || ":memory:";
if (
  testDatabase !== ":memory:" &&
  !/^\/penny_test[_a-z0-9]*$/.test(new URL(testDatabase).pathname)
)
  throw Error("Use a disposable database named penny_test or penny_test_*");
test("real account sessions isolate budgets, prevent stale writes and revoke on logout", async (t) => {
  const inbox = {};
  const prompts = [];
  const server = pennyServer(
    testDatabase,
    null,
    (email, code) => (inbox[email] = code),
    async (prompt) => {
      if (JSON.parse(prompt).question === "Busy?")
        return createCoach({ DAHL_API_KEY: "synthetic" },
          async () => new Response(null, { status: 429 }))(prompt);
      if (JSON.parse(prompt).question === "How can I save?") await new Promise(resolve => setTimeout(resolve, 15));
      prompts.push(prompt);
      return "Set aside the upcoming bill.";
    },
    null,
    elevenVoice({ ELEVENLABS_API_KEY: "fake", ELEVENLABS_VOICE_ID: "Penny" },
      async (url, options) => {
        assert.match(url, /text-to-speech\/Penny\?/);
        assert.equal(options.headers["xi-api-key"], "fake");
        assert.deepEqual(JSON.parse(options.body), {text:"Hello", model_id:"eleven_multilingual_v2"});
        return new Response("audio", {headers:{"content-type":"audio/mpeg"}});
      }),
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const api = (...args) =>
    request("http://127.0.0.1:" + server.address().port, ...args);
  const health = await fetch("http://127.0.0.1:" + server.address().port + "/health?_=1797700000000");
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("cache-control"), "no-store");
  const a = { email: "a@example.com", password: "test phrase 123" };
  const register = async (user) => {
    await api("register", user);
    return api("verify", { email: user.email, code: inbox[user.email] });
  };
  const { token } = await register(a);
  await assert.rejects(api("voice", { text: "Hello" }), { status: 401 });
  await assert.rejects(api("voice", { text: "x".repeat(901) }, token), { status: 400 });
  for (let i = 0; i < 10; i++)
    assert.deepEqual(await api("voice", { text: "Hello" }, token), { audio: "YXVkaW8=" });
  await assert.rejects(api("voice", { text: "Hello" }, token), { status: 429 });
  await assert.rejects(api("login", { ...a, password: "wrong password" }), {
    status: 401,
  });
  await assert.rejects(api("register", a), { status: 409 });
  const device = await api("login", a);
  const other = await register({ ...a, email: "b@example.com" });
  const body = { budget: example(), revision: 0 };
  await assert.rejects(api("budget", body), { status: 401 });
  await assert.rejects(api("budget", { budget: {}, revision: 0 }, token), {
    status: 400,
  });
  const oldBudget = { ...body.budget, country: "Kenya" };
  assert.equal(
    (await api("budget", { ...body, budget: oldBudget }, token)).revision,
    1,
  );
  assert.deepEqual(
    (await api("budget", null, device.token)).budget,
    body.budget,
  );
  assert.equal((await api("budget", null, other.token)).budget, null);
  await assert.rejects(api("budget", body, device.token), { status: 409 });
  await assert.rejects(api("household", { action: "create" }, token), {
    status: 404,
  });
  const question = {
    question: "How can I save?",
    summary: {
      available: 670,
      daily: 35.26,
      days: 19,
      protected: 600,
      bills: 250,
      spent: 1680,
      budget: 2600,
      currency: "USD",
      personality: "Direct",
      country: "US",
      focus: "Save more",
      rows: body.budget.rows,
      note: "private",
    },
  };
  await Promise.all([api("guidance", question, token), api("guidance", question, token)]);
  await api("guidance", question, token);
  assert.equal(prompts.length, 1);
  assert.ok(!("country" in JSON.parse(prompts[0]).summary));
  await assert.rejects(api("guidance", {...question, question:"Busy?"}, token), {status:429});
  for (let i = 0; i < 25; i++) {
    const answer = await api("guidance", {...question, question:"Review " + i}, token);
    assert.equal(answer.answer, "Set aside the upcoming bill.");
  }
  assert.equal(prompts.length, 26);
  assert.ok(
    !prompts[0].includes("Fresh Market") && !prompts[0].includes("private"),
  );
  await api("logout", {}, token);
  await assert.rejects(api("budget", null, token), { status: 401 });
  await api("forgot", { email: a.email });
  const reset = await api("recover", {
    ...a,
    code: inbox[a.email],
    password: "new password 123",
  });
  await assert.rejects(api("budget", null, device.token), { status: 401 });
  await api("delete", { password: "new password 123" }, reset.token);
  await assert.rejects(api("budget", null, reset.token), { status: 401 });
  assert.throws(() => endpoint("http://example.com"));
});
import { direction } from "./syncLogic.js";
test("sync refuses ambiguous replacement after offline edits", () => {
  assert.equal(direction("a", "b", "c"), "conflict");
  assert.equal(direction("a", "a", "b"), "download");
  assert.equal(direction("a", "b", "a"), "upload");
  assert.equal(direction("a", "b", "b"), "clean");
  assert.equal(direction(null, "b", "c"), "conflict");
});

test("Clerk sessions isolate budgets and never claim an existing email", async (t) => {
  let removed, code, unavailable = true;
  const identities = {
    "test.one.jwt": {
      id: "issuer|one",
      subject: "one",
      email: "one@example.com",
    },
    "test.two.jwt": {
      id: "issuer|two",
      subject: "two",
      email: "two@example.com",
    },
    "test.bad.jwt": {
      id: "issuer|bad",
      subject: "bad",
      email: "old@example.com",
    },
  };
  const server = pennyServer(testDatabase, null, (_, c) => (code = c), null, {
    identify(token) {
      if (!identities[token]) throw Error();
      return identities[token];
    },
    remove(id) {
      if (unavailable) throw Error("Unavailable");
      removed = id;
    },
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const api = (...args) =>
    request("http://127.0.0.1:" + server.address().port, ...args);
  const email = "old@example.com",
    password = "test password phrase";
  await api("register", { email, password });
  const old = await api("verify", { email, code });
  await assert.rejects(api("budget", null, "test.bad.jwt"), { status: 409 });
  await assert.rejects(api("budget", null, "test.expired.jwt"), {
    status: 401,
  });
  await api("budget", { budget: example(), revision: 0 }, "test.one.jwt");
  assert.equal((await api("budget", null, "test.one.jwt")).revision, 1);
  for (const token of [old.token, "test.two.jwt"])
    assert.equal((await api("budget", null, token)).revision, 0);
  await assert.rejects(api("forgot", { email: "one@example.com" }), {
    status: 403,
  });
  const snapshot = {...example(),challenge:"Save more"};
  await api("budget", {budget:snapshot,revision:0}, "test.two.jwt");
  identities["test.fresh.jwt"] = identities["test.two.jwt"];
  const restore = async () => (await api("budget",null,"test.fresh.jwt")).budget;
  assert.deepEqual(await restore(),JSON.parse(JSON.stringify(snapshot)));
  await assert.rejects(api("delete", {confirm:true}, "test.two.jwt"));
  assert.deepEqual(await restore(),JSON.parse(JSON.stringify(snapshot)));
  unavailable = false;
  await assert.rejects(api("delete", {}, "test.two.jwt"), { status: 400 });
  await api("delete", { confirm: true }, "test.two.jwt");
  assert.equal(removed, "two");
  delete identities["test.two.jwt"];
  await assert.rejects(api("budget", null, "test.two.jwt"), {status:401});
  identities["test.new.jwt"] = {id:"issuer|new",subject:"new",email:"two@example.com"};
  assert.equal((await api("budget",null,"test.new.jwt")).revision,0);
  assert.equal((await api("budget",null,"test.one.jwt")).revision,1);
});

test("Dahl routes only to the intended MiniMax endpoint and returns the final answer", async () => {
  const mock = {
    DAHL_API_KEY: "synthetic",
    AI_ENDPOINT: "https://invalid.example",
    AI_MODEL: "other",
  };
  const calls = [];
  const coach = createCoach(mock, async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: { content: "<think>internal</think>\nSave a small buffer." },
        },
      ],
    });
  });
  const input = JSON.stringify({ question: "How should I plan?" });
  assert.equal(await coach(input), "Save a small buffer.");
  const [r] = calls;
  assert.equal(r.url, "https://inference.dahl.global/v1/chat/completions");
  assert.equal(r.headers.Authorization, "Bearer synthetic");
  assert.equal(r.redirect, "error");
  const body = JSON.parse(r.body);
  assert.equal(body.model, "MiniMaxAI/MiniMax-M2.7");
  assert.deepEqual(body.messages[1], { role: "user", content: input });
  assert.ok(!createCoach({}));
  assert.throws(() => createCoach({ ...mock, AI_KEY: "another" }));
});

test("Dahl fails closed when unavailable or returning partial output", async () => {
  for (const reply of [
    () => {
      throw new Error("offline");
    },
    () =>
      Response.json({
        choices: [{ message: { content: "<think>incomplete" } }],
      }),
    () =>
      Response.json({
        choices: [{ message: { content: "partial" }, finish_reason: "length" }],
      }),
    () =>
      Response.json({
        choices: [{ message: { reasoning_content: "private" } }],
      }),
  ])
    assert.equal(
      await createCoach({ DAHL_API_KEY: "synthetic" }, reply)("{}"),
      null,
    );
});

test("sign-out backup survives a fresh login and rejects a stale replacement",async t=>{
 const {backupBeforeLogout,recover}=await import("./recovery.js");
 let code;
 const server=pennyServer(":memory:",null,(_,v)=>{code=v});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 t.after(()=>server.close());
 const base="http://127.0.0.1:"+server.address().port;
 const credentials={email:"return@example.org",password:"test phrase 123"};
 await request(base,"register",credentials);
 const {token}=await request(base,"verify",{email:credentials.email,code});
 const reviewed=await request(base,"budget",null,token);
 const db={...example(true),nickname:"Stalon",conversations:[{question:"Budget?",answer:"Ready",date:"2026-12-18"}]};
 const upload=body=>request(base,"budget",body,token);
 await backupBeforeLogout(db,reviewed,upload);
 await assert.rejects(backupBeforeLogout({...db,rows:[]},reviewed,upload),{status:409});
 await request(base,"logout",{},token);
 const next=await request(base,"login",credentials);
 const result=await recover({...next,base},null,()=>null,account=>request(base,"budget",null,account.token));
 assert.deepEqual(result.copies[0].budget,db);
});

test("deletion retries only readiness checks and reports uncertain outcomes", async (t) => {
  const base = "https://example.org";
  const remove = () => request(base,"delete",{confirm:true},"synthetic");
  let posts = 0, checks = 0;
  const fetchMock = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url,base+"/health");
    checks++;
    throw Error("offline");
  });
  await assert.rejects(remove(), /No deletion request was sent/);
  assert.equal(checks,2);
  fetchMock.mock.mockImplementation(async (url,opts) => {
    if (url.endsWith("/health")) return ++checks === 3 ? new Response("",{status:503}) : Response.json({ok:true});
    assert.equal(opts.method,"POST");
    posts++;
    if(posts===1) throw Error("lost reply");
    return new Response("<html>Bad gateway</html>",{status:502});
  });
  await assert.rejects(remove(), /Connection interrupted/);
  assert.equal(checks,4);
  assert.equal(posts,1);
  await assert.rejects(remove(), /Unexpected response/);
  assert.equal(posts,2);
});

test("cold starts retry budget reads but never replay writes", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () =>
    ++calls === 2 ? Response.json({ revision: 0, budget: null }) : new Response("", {status:503}),
  );
  const api = body => request("https://example.org", "budget", body, "synthetic");
  assert.equal((await api()).revision, 0);
  await assert.rejects(api({revision:0, budget:example()}), {status:503});
  assert.equal(calls,3);
});

test("new databases omit sharing tables and old records still support account deletion", async (t) => {
  const db = database(":memory:");
  t.after(() => db.close());
  assert.deepEqual(db.legacyDeletion("a"), []);
  assert.deepEqual(
    db.all("SELECT name FROM sqlite_master WHERE name IN ('homes','members','shared')"),
    [],
  );

  db.run("CREATE TABLE homes(owner TEXT PRIMARY KEY)");
  db.run("CREATE TABLE members(owner TEXT, email TEXT)");
  db.run("CREATE TABLE shared(owner TEXT, payer TEXT)");
  db.run("INSERT INTO homes VALUES ('a'), ('b')");
  db.run("INSERT INTO members VALUES ('a','b'), ('b','a'), ('b','c')");
  db.run("INSERT INTO shared VALUES ('a','b'), ('b','a'), ('b','c')");
  await db.batch(db.legacyDeletion("a"));
  assert.deepEqual(db.all("SELECT owner FROM homes").map(r => r.owner), ["b"]);
  assert.deepEqual(db.all("SELECT email FROM members").map(r => r.email), ["c"]);
  assert.deepEqual(db.all("SELECT payer FROM shared").map(r => r.payer), ["c"]);

  db.run("ALTER TABLE shared ADD COLUMN people TEXT");
  db.run("UPDATE shared SET people=?", JSON.stringify(["b", "c", "a"]));
  db.run("INSERT INTO shared VALUES ('b','b',?)", JSON.stringify(["b","c"]));
  await db.batch(db.legacyDeletion("a"));
  assert.deepEqual(
    db.all("SELECT people FROM shared ORDER BY rowid").map(r => JSON.parse(r.people)),
    [null, ["b", "c"]],
  );
});
