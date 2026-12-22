import test from "node:test";
import assert from "node:assert/strict";
import { blank, forecast, flexibleIncome, ledger, paychecks } from "./data.js";
import { cashWeek } from "./depthLogic.js";
import { isBudget } from "./cloud.js";
import { reconcile } from "./wallet.js";

const today = "2026-12-20",
  m = today.slice(0, 7);
function make(amount = 3500) {
  const db = {
    ...blank(),
    currency: "KES",
    started: m,
    confirmed: true,
    confirmedFrom: m,
    planned: true,
    frequency: flexibleIncome,
    anchor: null,
    accounts: ["Cash"],
    base: [0, 0, 0, 0, 0, 0],
    protectedMinor: 20000,
    pendingMinor: 10000,
    bufferMinor: 10000,
    coverageWeeks: 4,
  };
  db.wallets = reconcile(db, "Cash", amount);
  db.bills = [
    {
      id: "renewal",
      name: "Music",
      start: "2027-01",
      day: 16,
      price: 300,
      subscription: true,
    },
    { id: "later", name: "Later", start: "2027-01", day: 17, price: 100 },
  ];
  return db;
}
test("cash planning uses the selected weeks without a salary or future deposit", () => {
  const db = make();
  assert.equal(isBudget(db), true);
  assert.deepEqual(paychecks(db, m), []);
  assert.equal(ledger(db, "2027-01", today).expected, 0);
  const f = forecast(db, today);
  assert.deepEqual(
    [f.count, f.next.day, f.due, f.free, f.perDay],
    [28, "2027-01-17", 300, 3100, 110.71],
  );
  assert.equal(cashWeek(db, today).guide, 77497);
  db.coverageWeeks = 2;
  assert.equal(forecast(db, today).due, 0);
  assert.equal(forecast(db, today).count, 14);
  assert.equal(cashWeek(db, today).guide, 154994);
});
test("recorded income changes the guide, monthly estimates do not, saved weekly targets persist", () => {
  const db = make();
  db.base[0] = 90000;
  const w = cashWeek(db, today);
  assert.equal(w.guide, 77497);
  db.weekPlan = { start: today, amounts: w.amounts };
  db.rows = [
    {
      id: "paid",
      name: "Project",
      day: today,
      method: "Cash",
      amount: 2800,
      cat: -1,
    },
  ];
  const revised = cashWeek(db, today);
  assert.equal(revised.guide, 147497);
  assert.deepEqual(revised.amounts, w.amounts);
  assert.equal(cashWeek(db, "2026-12-27").active, false);
});
test("zero cash is allowed and a recorded expense reduces the guide only once", () => {
  const db = make(0);
  assert.equal(cashWeek(db, today).guide, 0);
  const positive = make();
  positive.rows = [
    {
      id: "one",
      name: "food",
      method: "Cash",
      day: today,
      cat: 1,
      amount: 280,
    },
  ];
  const w = cashWeek(positive, today);
  assert.equal(w.guide, 70497);
  assert.equal(w.amounts.reduce((a, b) => a + b, 0) - w.spent.total, w.guide);
});

import { weeklyFunding, splitCash, monthFromCash } from "./depthLogic.js";

test("freelancers may leave money unassigned and cannot fund targets from another category’s overspend", () => {
  const db = make();
  db.rows = [
    {
      id: "one",
      name: "Food",
      day: today,
      method: "Cash",
      cat: 1,
      amount: 100,
    },
  ];
  const cash = cashWeek(db, today);
  assert.equal(cash.available, 300000);
  const targets = splitCash(cash, 50001);
  assert.deepEqual(weeklyFunding(cash, targets), {
    unused: 50001,
    unassigned: 249999,
  });
  assert.equal(weeklyFunding(cash, [300001, 0, 0, 0, 0]).unassigned, -1);
  assert.equal(weeklyFunding(cash, splitCash(cash, 0)).unused, 0);
  db.weekPlan = { start: "2026-12-18", amounts: targets };
  const editing = cashWeek(db, today);
  assert.equal(editing.daysLeft, 5);
  assert.equal(editing.suggested, Math.floor(300000 / 28) * 5);
});
test("monthly refresh protects bills beyond a short guide and counts existing purchases once", () => {
  const db = make();
  db.coverageWeeks = 1;
  db.bills = [{ id: "power", name: "Power", start: m, day: 31, price: 300 }];
  db.rows = [
    {
      id: "one",
      name: "Food",
      day: today,
      method: "Cash",
      cat: 1,
      amount: 100,
    },
  ];
  const limits = monthFromCash(db, today);
  assert.equal(limits[3], 300);
  assert.equal(
    limits.reduce((a, b) => a + b, 0),
    3100,
  );
  assert.equal(limits[1], 775);
});
