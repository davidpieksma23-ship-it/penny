import test from "node:test";
import assert from "node:assert/strict";
import {
  ledger,
  migrate,
  example,
  sum,
  saved,
  weekly,
  allocate,
  stamp,
  valid,
  fmt,
} from "./data.js";
const m = "2026-12",
  today = m + "-13";
test("income, expenses, savings and outstanding bills agree across the December demo", () => {
  const l = ledger(example(), m, today);
  assert.deepEqual(
    [
      l.income,
      l.spent,
      l.budget,
      l.reserve,
      l.due,
      l.remaining,
      l.remaining - l.due,
    ],
    [3200, 1680, 2600, 600, 250, 920, 670],
  );
  assert.deepEqual(l.used, [1200, 240, 90, 100, 50]);
  const weeks = weekly(l.spentRows, l.until);
  assert.equal(weeks.length, 2);
  assert.equal(sum(weeks.map((w) => w.total)), l.spent);
  assert.equal(weeks.at(-1).end, 13);
});
test("moving budget only affects category limits", () => {
  const db = example();
  db.plans[m] = [1200, 550, 250, 350, 250, 600];
  const l = ledger(db, m, today);
  assert.equal(l.remaining, 920);
  assert.equal(l.limits[1] - l.used[1], 310);
  assert.equal(ledger(db, "2026-11", today).limits[1], 500);
});
test("a paid bill reduces budget and outstanding bills exactly once", () => {
  const db = example();
  db.rows.push({ id: "paid", bill: "b0", cat: 3, day: today, amount: 60 });
  const l = ledger(db, m, today);
  assert.equal(l.remaining, 860);
  assert.equal(l.due, 190);
  assert.equal(l.remaining - l.due, 670);
  assert.equal(ledger(db, "2027-01", "2027-01-05").due, 250);
});
test("contributions consume savings without changing spending", () => {
  const db = example();
  assert.equal(sum(db.goals.map(saved)), 2400);
  db.goals[0].deposits.push({ date: today, amount: 200 });
  const l = ledger(db, m, today);
  assert.equal(l.available, 400);
  assert.equal(saved(db.goals[0]), 2000);
  assert.equal(l.remaining, 920);
});
test("existing Paytin storage keeps limits, income and purchases", () => {
  const db = migrate({
    base: [10, 20, 30, 40, 50, 60],
    budgets: { [m]: [20, 20, 30, 40, 50, 60] },
    rows: [
      { cat: 6, amount: 300, day: today },
      { cat: 5, amount: 60, day: today },
    ],
  });
  const l = ledger(db, m, today);
  assert.deepEqual(
    [l.income, l.budget, l.spent, l.remaining],
    [300, 220, 60, 160],
  );
});
test("amount precision, leap days and short months", () => {
  assert.equal(sum(allocate(1600.87)), 1600.87);
  assert.equal(stamp("2028-02", 31), "2028-02-29");
  assert.equal(stamp("2026-02", 31), "2026-02-28");
  assert.equal(valid("20.432"), false);
  assert.equal(fmt(42, "USD", true), "$42.00");
});
