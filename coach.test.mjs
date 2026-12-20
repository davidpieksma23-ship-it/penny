import test from "node:test";
import assert from "node:assert/strict";
import { detect, reserve, weather } from "./advice.js";
import { example } from "./data.js";
test("protected cash and alternative path do not post expenses", () => {
  const db = example(),
    d = "2026-12-13",
    f = weather(db, d, 1);
  assert.equal(f.twin - f.end, 30);
  assert.equal(reserve(db, d, f.free + 1), null);
  assert.equal(weather({ ...db, ...reserve(db, d, 12) }, d).free, f.free - 12);
});
test("subscriptions exclude transfers", () => {
  const rows = ["01", "02", "03"].map((m) => ({
    day: "2026-" + m + "-01",
    cat: 1,
    name: "Video",
    amount: 9,
  }));
  assert.equal(detect(rows, "2026-03-01")[0].recurring, 30);
  rows[0].to = "Cash";
  assert.ok(!detect(rows, "2026-03-01")[0].recurring);
});
import { receipt } from "./receipt.js";
import { ledger } from "./data.js";
test("receipt selects total over subtotal", () =>
  assert.deepEqual(receipt(["Deli", "Subtotal 13.50", "Total $14.95"]), {
    name: "Deli",
    amount: "14.95",
  }));
test("unused funds never inflate limits or expected income", () => {
  const db = { ...example(), rollFrom: "2026-12" };
  const a = ledger(db, "2026-12", "2026-12-13");
  const b = ledger(db, "2027-01", "2026-12-13");
  assert.equal(b.carry[1], 0);
  assert.equal(b.limits[1],a.limits[1]);
  assert.equal(b.carry.at(-1), 0);
  assert.equal(b.expected, ledger(example(), "2027-01", "2026-12-13").expected);
});
import { shares, settlements } from "./settlement.js";
test("split cents reconcile across purchases and exclude legacy entries", () => {
  assert.deepEqual(
    shares(100, "B", ["A", "B", "C"]).map((p) => p.amount),
    [34, 33, 33],
  );
  assert.deepEqual(
    settlements([
      { payer: "A", amount: 100, people: ["A", "B"] },
      { payer: "B", amount: 51, people: ["B", "A"] },
      { payer: "B", amount: 900 },
    ]),
    [{ from: "B", to: "A", amount: 25 }],
  );
});
import { compareSpending, recoveryPlan, renewals } from "./advice.js";
import { payoff } from "./debt.ts";
test("future essentials respect protected funds and reconcile across a leap day", () => {
  const plan = recoveryPlan({ count: 9, free: 101.01 }, "2024-02-25", 1);
  assert.equal(plan.weekly[1].end, "2024-03-04");
  assert.equal(
    plan.weekly.reduce((s, w) => s + Math.round(w.limit * 100), 0),
    10001,
  );
  assert.equal(recoveryPlan({ count: 2, free: -10 }, "2026-12-14", 21).gap, 31);
});
test("categories reconcile after refunds, previous period and transfers", () => {
  const tx = { name: "Music", day: "2026-12-13", cat: 2, amount: 12 };
  const db = {
    ...example(),
    rows: [
      tx,
      { ...tx, amount: 3, refund: true },
      { ...tx, to: "Cash" },
      { ...tx, day: "2026-12-06" },
    ],
  };
  const r = compareSpending(db, tx.day, 7);
  assert.equal(r.current.spent, 9);
  assert.equal(r.categories[0].current, 9);
  assert.equal(r.previous.spent, 12);
});
test("price increases and expired subscriptions", () => {
  const rows = ["01", "02", "03"].map((m) => ({
    cat: 1,
    name: "Club",
    day: "2024-" + m + "-24",
    amount: m === "03" ? 15 : 10,
  }));
  const [r] = renewals(rows, "2024-03-30");
  assert.equal(r.annual, 180);
  assert.equal(r.change, 5);
  assert.equal(renewals(rows, "2024-06-30").length, 0);
});
test("payoff schedule balances and final payment reconcile", () => {
  const r = payoff(
    [{ id: "a", name: "a", balance: 15000, apr: 12, minimum: 5000 }],
    100,
    "Avalanche",
  );
  assert.equal(r.schedule.at(-1).remaining, 0);
  assert.equal(
    r.schedule.reduce((s, t) => s + t.payment, 0),
    15000 + r.interest,
  );
  assert.equal(
    r.schedule.reduce((s, t) => s + t.charge, 0),
    r.interest,
  );
});
import { spendingBars } from "./advice.js";
test("chart reconciles net refunds on leap day and final partial interval", () => {
  const bars = spendingBars(
    [
      ["2024-02-29", -3.12],
      ["2024-03-30", 20.12],
    ],
    "2024-01-01",
    90,
  );
  assert.equal(bars.at(-1).end, "2024-03-30");
  assert.equal(
    bars.reduce((n, b) => n + Math.round(b.value * 100), 0),
    1700,
  );
});
test("linked bill payments do not raise projected everyday spending", () => {
  const db = example();
  db.rows = [
    { day: "2026-12-13", name: "Food", cat: 1, amount: 70 },
    { day: "2026-12-13", name: "Rent", cat: 3, amount: 1400, bill: "rent" },
  ];
  assert.equal(weather(db, "2026-12-13").daily, 10);
});
