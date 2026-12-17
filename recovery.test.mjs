import test from "node:test";
import assert from "node:assert/strict";
import { beforeLogout, recoveryKey, recover } from "./recovery.js";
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
  const restored = await recover(signedIn, null, get, () => assert.fail());
  assert.deepEqual(restored.budget.rows, db.rows);
  assert.deepEqual(restored.budget.bills, db.bills);
  assert.deepEqual(restored.sync, sync);
  assert.equal(
    (await recover(signedIn, db, get, () => assert.fail())).local,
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
    ).budget,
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
