import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./data.js";
import {
  guardAction,
  popupPlan,
  blocked,
  assess,
  redistribute,
  room,
  emergency,
} from "./guardLogic.js";
import { pennyServer } from "./server.mjs";
import { request } from "./cloud.js";
const now = Date.UTC(2026, 11, 2),
  month = "2026-12",
  day = month + "-02";
const db = {
  ...example(),
  confirmed: true,
  bills: [],
  rows: [],
  plans: {},
  base: [1500, 800, 400, 1200, 300, 800],
};
const lock = { op: "lock", month, offset: 0, mode: "Maximum", cool: true };
test("Strict guards protect category limits, names and savings without hiding real transactions", () => {
  const locked = { ...db, ...guardAction(db, lock, now) };
  const id = locked.guardLock.id;
  assert.ok(
    blocked(
      locked,
      { ...locked, plans: { [month]: db.base.map((v) => v + 1) } },
      now,
    ),
  );
  assert.ok(blocked(locked, { ...locked, protectedMinor: 0 }, now));
  assert.ok(!blocked(locked, { ...locked, rows: [{ amount: 999 }] }, now));
  const asked = {
    ...locked,
    ...guardAction(locked, { op: "request", id }, now),
  };
  assert.throws(() =>
    guardAction(asked, { op: "finish", id }, now + 71 * 3600000),
  );
  assert.equal(
    guardAction(asked, { op: "finish", id }, now + 72 * 3600000).guardLock,
    null,
  );
  assert.equal(
    emergency(locked, "Urgent repair", now).guardHistory[0].reason,
    "Urgent repair",
  );
  assert.throws(() => emergency(locked, " "));
  const hard = { ...db, ...guardAction(db, { ...lock, untilEnd: true }, now) };
  assert.throws(() => guardAction(hard, { op: "request", id }, now));
  assert.equal(
    guardAction(hard, { op: "expiry", id }, Date.UTC(2027, 0, 1)).guardLock,
    null,
  );
});
test("move only uncommitted limits in cents and never take the savings target", () => {
  const b = {
    ...db,
    bills: [
      { id: "bill", name: "rent", cat: 0, price: 1400, day: 4, start: month },
    ],
    rows: [{ day, cat: 1, amount: 100.11 }],
  };
  assert.equal(assess(b, day, 1, 200000).gap, 130011);
  assert.equal(room(b, day)[0], 10000);
  assert.throws(() => redistribute(b, day, 0, 1, 10001));
  assert.throws(() => redistribute(b, day, 5, 1, 1));
  const after = redistribute(b, day, 0, 1, 9999);
  assert.deepEqual(after.plans[month], [1400.01, 899.99, 400, 1200, 300, 800]);
});
test("cloud guards reject ordinary uploads and require the named partner before early unlock", async (t) => {
  let code;
  const server = pennyServer(":memory:", null, (_, v) => (code = v));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  async function login(email) {
    await request(base, "register", { email, password: "a sample password" });
    const { token } = await request(base, "verify", { email, code });
    return (action, body) => request(base, action, body, token);
  }
  const owner = "owner@example.org",
    partner = "friend@example.org";
  const me = await login(owner),
    friend = await login(partner);
  const current = new Date().toISOString().slice(0, 7);
  await me("budget", { revision: 0, budget: db });
  const { patch } = await me("guard", {
    ...lock,
    month: current,
    revision: 1,
    partner,
    cool: false,
  });
  const id = patch.guardLock.id;
  assert.equal((await me("budget")).budget.guardLock.id, id);
  await assert.rejects(me("budget", { revision: 2, budget: db }), {
    status: 409,
  });
  await me("guard", { op: "request", id, revision: 2 });
  await assert.rejects(me("guard", { op: "finish", id, revision: 3 }), {
    status: 400,
  });
  await assert.rejects(me("guard", { op: "approve", owner, id }), {
    status: 403,
  });
  assert.deepEqual(await friend("guard", { op: "approve", owner, id }), {
    approved: true,
  });
  assert.equal(
    (await me("guard", { op: "finish", id, revision: 4 })).patch.guardLock,
    null,
  );
  const next = await me("guard", {
    ...lock,
    month: current,
    revision: 5,
    untilEnd: true,
  });
  const locked = { ...db, ...next.patch };
  const unlocked = { ...locked, ...emergency(locked, "Hospital transport") };
  await me("budget", { revision: 6, budget: unlocked });
  const restored = await me("budget");
  assert.equal(restored.budget.guardLock, null);
  assert.equal(restored.budget.guardHistory[0].reason, "Hospital transport");
});
test("Popup threshold uses the largest single category in cents and the same cash as manual checks", () => {
  const plan = popupPlan(db, day);
  assert.equal(plan.day, day);
  assert.equal(plan.currency, db.currency);
  assert.equal(plan.category, 150000);
  assert.equal(plan.cash, Math.max(0, assess(db, day, 0, 1).cashAvailable));
  assert.equal(
    popupPlan({ ...db, base: db.base.map(() => 0) }, day).category,
    0,
  );
});
