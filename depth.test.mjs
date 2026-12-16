import test from "node:test";
import assert from "node:assert/strict";
import {
  week,
  divide,
  subscriptions,
  nextWeekday,
  limitEvents,
} from "./depthLogic.js";
import { remindersFor } from "./routines.js";
import { example } from "./data.js";
import { isBudget } from "./cloud.js";
import { encode, decode } from "./wallet.js";
test("rolling week excludes transfers and income and nets refunds across leap day", () => {
  const db = example(true);
  db.rows = [
    { cat: 1, amount: 64 },
    { cat: 1, amount: 2.23, refund: true },
    { cat: -1, amount: 999 },
    { cat: 1, to: "Bank", amount: 10 },
  ].map((x) => ({ ...x, day: "2024-02-29" }));
  const a = week(db, "2024-02-27");
  assert.equal(a.total, 6177);
  assert.equal(a.daily[2], 6177);
  assert.equal(a.categories[1], 6177);
  assert.equal(a.dates[6], "2024-03-04");
});
test("split cents without losing a remainder", () =>
  assert.deepEqual(divide(10001, 4), [2501, 2500, 2500, 2500]));
test("renewal skips paid period and clamps to month end", () => {
  const db = example();
  db.bills = [{ id: "a", day: 31, start: "2024-01", subscription: true }];
  db.rows = [{ bill: "a", day: "2024-01-10" }];
  assert.equal(subscriptions(db, "2024-01-12")[0].date, "2024-02-29");
  db.bills[0].end = "2024-02";
  assert.equal(subscriptions(db, "2024-01-12").length, 0);
});
test("threshold events use monthly usage and percentage", () => {
  const db = example(true);
  db.limitAlerts = { 1: { percent: 48, once: true, quiet: 0 } };
  assert.equal(limitEvents(db, "2026-12-13").length, 1);
  db.limitAlerts[1].percent = 49;
  assert.equal(limitEvents(db, "2026-12-13").length, 0);
});
test("scheduled goal survives encrypted storage format and does not double remind", () => {
  const db = example(true);
  db.goals[0].schedule = ["2026-12-18", "2026-12-25"];
  db.goals[0].notify = true;
  db.goals[0].deposits = [{ date: "2026-12-18", amount: 25 }];
  db.weekPlan = { start: "2026-12-13", amounts: [1001, 1100, 0, 0, 0] };
  const copy = decode(encode(db));
  assert.ok(isBudget(copy));
  assert.equal(copy.weekPlan.amounts[0], 1001);
  assert.equal(nextWeekday("2026-12-13", 5), "2026-12-18");
  assert.deepEqual(
    remindersFor(copy, "2026-12-13")
      .filter((r) => r.body.includes("savings goal"))
      .map((r) => r.date),
    ["2026-12-25"],
  );
  copy.goals[0].schedule = ["bad"];
  assert.equal(isBudget(copy), false);
});
