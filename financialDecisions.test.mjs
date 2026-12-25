import test from "node:test";
import assert from "node:assert/strict";
import { example, forecast, paychecks } from "./data.js";
import {
  funding,
  approveFunding,
  applySplit,
  stress,
  worth,
  recovery,
} from "./financialDecisions.js";
import { isBudget } from "./cloud.js";
const today = "2026-12-13",
  m = "2026-12";
test("confirmed funding excludes transfers, forecasts and future income, never duplicates assignments", () => {
  const db = example();
  db.rows.push(
    ...[
      { id: "salary", amount: 123.45 },
      { id: "move", amount: 200, to: "Cash" },
      { id: "future", amount: 100, day: "2026-12-15" },
    ].map((row) => ({ cat: -1, day: today, ...row })),
  );
  const a = funding(db, m, today, 10);
  assert.equal(a.received, 123.45);
  assert.equal(a.savings, 12.35);
  assert.equal(a.bills, 111.1);
  db.allocations = approveFunding(db, a);
  const repeat = funding(db, m, today, 10);
  assert.equal(repeat.left, 0);
  assert.deepEqual(approveFunding(db, repeat), db.allocations);
});
test("cash stress, recovery and purchase estimates do not change the budget", () => {
  const db = example(),
    copy = structuredClone(db);
  assert.equal(forecast(db, today, 950).free, -30);
  assert.equal(forecast(db, today, 950).perDay, 0);
  assert.ok(stress(db, today, 14, 1500).gap > stress(db, today, 0, 1500).gap);
  recovery(db, m, today);
  assert.deepEqual(db, copy);
});
test("irregular income includes intervening bills and short months combine coincident paydays", () => {
  const db = { ...example(), frequency: "Irregular", anchor: "2027-03-12" };
  const f = forecast(db, today);
  assert.equal(f.next.day, db.anchor);
  assert.ok(f.due > 250);
  assert.equal(
    paychecks(
      { ...db, frequency: "Twice a month", payday: 30, secondDay: 31 },
      "2028-02",
    ).length,
    1,
  );
});
test("asset values use cents and invalid cloud records cannot reach planning screens", () => {
  const db = example(),
    before = worth(db);
  db.assets = [{ name: "Bicycle", id: "a", value: 50001 }];
  assert.equal(worth(db).net, before.net + 500.01);
  assert.ok(isBudget(db));
  for (const patch of [
    { allocations: { a: { total: 10, bills: 11, savings: 0 } } },
    { suggestPercent: 101 },
    { assets: [null] },
    { snapshots: {} },
    { scenarios: [{}] },
  ])
    assert.equal(isBudget({ ...db, ...patch }), false);
});
test("pending and buffer are included once, without posting transactions or changing net worth", () => {
  const db = example(true);
  const adjusted = { ...db, pendingMinor: 5030, bufferMinor: 11000 };
  assert.equal(forecast(adjusted, today).free, 759.7);
  assert.deepEqual(worth(db), worth(adjusted));
  assert.ok(isBudget(adjusted));
  assert.equal(isBudget({ ...db, bufferMinor: -100 }), false);
});
test("smart rule protects once with explicit approval and leaves account totals alone", () => {
  const db = example();
  db.suggestPercent = 10;
  db.rows.push(
    { id: "pay", cat: -1, amount: 500, method: "Debit card", day: today },
    {
      id: "refund",
      cat: -1,
      refund: true,
      amount: 200,
      method: "Debit card",
      day: today,
    },
  );
  const a = funding(db, m, today, 10),
    id = db.wallets[1].id;
  assert.equal(a.savings, 50);
  const before = forecast(db, today);
  assert.equal(applySplit(db, today, a, "missing"), null);
  assert.equal(applySplit({ ...db, bufferMinor: 999999 }, today, a, id), null);
  assert.equal(applySplit({ ...db, suggestPercent: 0 }, today, a, id), null);
  const next = { ...db, ...applySplit(db, today, a, id) };
  assert.equal(next.wallets[1].held, 5000);
  assert.equal(forecast(next, today).free, before.free - 50);
  assert.equal(forecast(next, today).balances, before.balances);
  assert.equal(applySplit(next, today, a, id), null);
  assert.equal(funding(next, m, today, 10).savings, 0);
  const skip = applySplit(db, today, funding(db, m, today, 0), null, true);
  assert.equal(skip.protectedMinor, undefined);
  assert.equal(skip.allocations.pay.savings, 0);
});
import { separateHold, totals } from "./wallet.js";
test("legacy cash hold is corrected only after confirmation, with or without an existing account", () => {
  const db = {
    ...example(),
    rows: [],
    bills: [],
    wallets: [
      { name: "Checking", id: "check", opening: 39288, spendable: true },
    ],
    accounts: ["Checking"],
    protectedMinor: 400000,
  };
  const f = forecast(db, today);
  assert.equal(f.free, -3607.12);
  assert.equal(f.reviewHold, 4000);
  const fixed = { ...db, ...separateHold(db, 400000, "Ziidi") };
  assert.equal(forecast(fixed, today).free, 392.88);
  assert.equal(totals(fixed).net, 439288);
  assert.equal(separateHold(fixed, 400000, "Other"), null);
  const duplicate = { ...fixed, protectedMinor: 400000 };
  assert.equal(separateHold(duplicate, 400000, "ziidi"), null);
  const old = {
    ...duplicate,
    ...separateHold(duplicate, 400000, "", "wallet-Ziidi"),
  };
  assert.equal(totals(old).net, 439288);
  assert.equal(forecast(old, today).free, 392.88);
  assert.equal(forecast({ ...old, pendingMinor: 50000 }, today).free, -107.12);
});
