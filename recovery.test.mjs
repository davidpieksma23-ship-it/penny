import test from "node:test";
import assert from "node:assert/strict";
import {
  backupBeforeLogout,
  beforeLogout,
  deletePennyAccount,
  recoveryKey,
  recover,
} from "./recovery.js";
import { example } from "./data.js";
import { remindersFor } from "./routines.js";
const a = {
  base: "https://example.org",
  email: "test@example.org",
  token: "session1",
};
test("session rotation preserves the checkpoint, current entries and sync preference", async () => {
  const sync = { email: a.email, base: a.base, hash: "abc" };
  const store = new Map([["sync", sync]]);
  const get = (k) => store.get(k);
  const db = example(true);
  await beforeLogout(a, db, get, (k, v) =>
    store.set(k, JSON.parse(JSON.stringify(v))),
  );
  const signedIn = { ...a, token: "session2" };
  const {
    copies: [restored],
  } = await recover(signedIn, null, get, () => {
    throw Error("offline");
  });
  assert.deepEqual(restored.budget.rows, db.rows);
  assert.deepEqual(restored.budget.bills, db.bills);
  assert.deepEqual(restored.sync, sync);
  assert.equal(
    (await recover(signedIn, db, get, () => ({ revision: 0, budget: null })))
      .copies[0].local,
    true,
  );
  assert.notEqual(recoveryKey(a), recoveryKey({ ...a, clerk: true }));
  assert.notEqual(
    recoveryKey(a),
    recoveryKey({ ...a, email: "someone@example.org" }),
  );
});
test("a failed checkpoint blocks sign-out and a missing copy checks cloud before setup", async () => {
  const db = example();
  await assert.rejects(
    beforeLogout(
      a,
      db,
      () => null,
      () => {},
    ),
    /verify/,
  );
  assert.equal(
    (
      await recover(
        a,
        null,
        () => null,
        () => ({ revision: 1, budget: db }),
      )
    ).copies[0].budget,
    db,
  );
  assert.deepEqual(
    await recover(
      a,
      null,
      () => null,
      () => ({ revision: 0, budget: null }),
    ),
    { empty: true },
  );
  await assert.rejects(
    recover(
      a,
      null,
      () => null,
      () => ({ revision: 3, budget: {} }),
    ),
  );
});
test("bill schedule identifies tomorrow and due-day reminders even in a merged digest", () => {
  const db = {
    ...example(),
    remind: true,
    bills: [{ day: 15, start: "2026-12", id: "x", name: "Water", price: 120 }],
  };
  const list = remindersFor(db, "2026-12-14");
  assert.deepEqual(
    list
      .filter((d) => d.bill)
      .slice(0, 2)
      .map((d) => d.date),
    ["2026-12-14", "2026-12-15"],
  );
  db.rows.push({
    id: "payment",
    bill: "x",
    period: "2026-12",
    day: "2026-12-14",
    cat: 3,
    amount: 120,
  });
  assert.equal(
    remindersFor(db, "2026-12-14").some(
      (d) => d.bill && d.date.startsWith("2026-12"),
    ),
    false,
  );
});

test("a new phone budget cannot mask the signed-out or cloud budget", async () => {
  const store = new Map(),
    get = (k) => store.get(k);
  const saved = example(true);
  await beforeLogout(a, saved, get, (k, v) => store.set(k, v));
  const local = { ...saved, rows: [] };
  const remote = { ...saved, name: "Other device" };
  const result = await recover(a, local, get, () => ({
    revision: 2,
    budget: remote,
  }));
  assert.deepEqual(
    result.copies.map((c) => c.from),
    ["This phone", "Last sign-out", "Penny Cloud"],
  );
  assert.deepEqual(result.copies[1].budget.rows, saved.rows);
  const offline = await recover(a, null, get, () => {
    throw Error("offline");
  });
  assert.equal(offline.offline, true);
  assert.equal(offline.copies.length, 1);
  const matched = await recover(a, saved, get, () => ({
    revision: 1,
    budget: saved,
  }));
  assert.equal(matched.copies.length, 1);
  assert.equal(matched.copies[0].inCloud, true);
});

test("missing or damaged cloud responses never count as an empty account", async () => {
  for (const copy of [
    { revision: 1, budget: null },
    { revision: 0 },
    { revision: -1, budget: null },
  ]) {
    await assert.rejects(
      recover(
        a,
        null,
        () => null,
        () => copy,
      ),
    );
  }
  await assert.rejects(
    backupBeforeLogout(example(), { revision: 0, budget: null }, () => ({})),
    /not confirmed/,
  );
});

test("permanent deletion waits for confirmation and only clears the linked budget", async () => {
  const key = recoveryKey(a);
  const store = new Map([
    ["budgetOwner", key],
    [key, "backup"],
    ["lastLogin", { email: a.email }],
  ]);
  const options = {
    password: "test password",
    get: (k) => store.get(k),
    put: (k, v) => store.set(k, v),
    clearSession: () => store.set("signedOut", true),
    clearBudget: () => store.set("cleared", true),
    api: async () => {
      throw Error("failed");
    },
  };
  await assert.rejects(deletePennyAccount(a, options));
  assert.equal(store.get(key), "backup");
  assert.equal(store.size, 3);
  options.api = async (path, body) => {
    assert.equal(path, "delete");
    assert.deepEqual(body, { confirm: true });
  };
  await deletePennyAccount(
    { ...a, clerk: true, token: "clerk:other" },
    options,
  );
  assert.equal(store.has("cleared"), false);
  assert.equal(store.get(key), "backup");
  options.api = async (_, body) =>
    assert.deepEqual(body, { password: options.password });
  await deletePennyAccount(a, options);
  assert.equal(store.get("cleared"), true);
  for (const k of ["budgetOwner", key, "lastLogin"])
    assert.equal(store.get(k), null);
});
