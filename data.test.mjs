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
      l.expected,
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

import { forecast, paychecks, guidance } from "./data.js";
test("pay dates clamp, roll across years and exclude future income", () => {
  const db = { ...example(), payday: 31 };
  assert.equal(forecast(db, today).next.day, "2026-12-31");
  assert.equal(ledger(db, m, today).income, 0);
  assert.equal(forecast(db, "2026-12-31").next.day, "2027-01-31");
  assert.equal(forecast(db, "2028-02-02").next.day, "2028-02-29");
  db.frequency = "Twice a month";
  db.payday = 1;
  db.secondDay = 15;
  assert.equal(ledger(db, m, today).income, 0);
  assert.equal(forecast(db, today).count, 2);
  assert.equal(forecast(db, today).due, 0);
  assert.equal(forecast(db, today).free, 920);
});
test("weekly and fortnightly schedules keep their anchor and cent totals", () => {
  const db = { ...example(), anchor: "2026-12-01", frequency: "Weekly" };
  db.base = [101.17, 0, 0, 0, 0, 0];
  assert.equal(paychecks(db, m).length, 5);
  assert.equal(sum(paychecks(db, m).map((t) => t.amount)), 101.17);
  assert.equal(forecast(db, "2026-12-29").next.day, "2027-01-05");
  db.frequency = "Every two weeks";
  assert.equal(forecast(db, "2026-12-29").count, 14);
  assert.equal(forecast(db, "2026-12-29").next.day, "2027-01-12");
});
test("payday guidance separates future bills from savings without writing hypothetical purchases", () => {
  const db = example(),
    f = forecast(db, today);
  assert.deepEqual([f.count, f.due, f.free, f.perDay], [19, 250, 920, 48.42]);
  assert.equal(forecast(db, today, 30, 300).free, -330);
  assert.equal(guidance(db, today).action, "Bills");
  db.payday = 17;
  const after = forecast(db, "2026-12-18");
  assert.equal(after.due, 310);
  assert.equal(after.free, 750);
  assert.equal(guidance(db, today, forecast(db, today, 930)).mood, "concerned");
  assert.equal(ledger(db, m, today).remaining, 920);
});
import { balance, encode, decode, totals, reconcile } from "./wallet.js";
test("cash, transfers, refunds and protected money reconcile in cents", () => {
  const db = example();
  assert.equal(totals(db).spendable, 152000);
  db.rows.push({
    day: today,
    cat: -2,
    method: "Cash",
    to: "Debit card",
    amount: 11.11,
  });
  assert.equal(balance(db, "Cash"), 10889);
  assert.equal(forecast(db, today).free, 920);
  assert.equal(ledger(db, m, today).income, 0);
  db.rows.push({
    day: today,
    cat: 1,
    method: "Cash",
    amount: 10,
    refund: true,
  });
  assert.equal(ledger(db, m, today).spent, 1670);
  db.rows.push({ day: today, cat: 3, method: "Cash", amount: 60, bill: "b0" });
  assert.equal(forecast(db, today).free, 870);
  db.wallets = reconcile(db, "Cash", -20);
  assert.equal(balance(db, "Cash"), -2000);
  assert.deepEqual(decode(encode(db)), db);
  assert.equal(forecast({ ...db, confirmed: false }, today), null);
});

import { payoff } from "./debt.ts";
import { preview } from "./imports.js";
test("payoff applies minimums, interest and carries extra payments", () => {
  const debts = [
    { name: "Card", balance: 10000, minimum: 500, apr: 24 },
    { name: "Loan", balance: 1000, minimum: 100, apr: 5 },
  ];
  const snow = payoff(debts, 500, "Snowball"),
    high = payoff(debts, 500, "Avalanche");
  assert.equal(snow.first, "Loan");
  assert.equal(high.first, "Card");
  assert.ok(high.interest < snow.interest);
  assert.equal(payoff([{ ...debts[0], apr: 0 }], 500, "Snowball").months, 10);
  assert.equal(payoff([{ ...debts[0], minimum: 1 }], 0, "Snowball"), null);
});
test("CSV mapping excludes invalid, future and repeated rows", () => {
  const item = { day: today, store: "Fresh Market", cost: "-42" };
  const r = preview(
    [
      item,
      { ...item, store: "Test" },
      { ...item, store: "Test" },
      { ...item, day: "2026-02-30" },
      { ...item, day: "2027-01-01" },
      { ...item, cost: "10" },
    ],
    ["day", "store", "cost"],
    example(),
    "Cash",
    1,
    today,
  );
  assert.deepEqual(
    [r.invalid, r.duplicates, r.accepted.map((t) => t.cat)],
    [2, 2, [1, -1]],
  );
});
test("unpaid commitments carry across month-end and settle only for the selected period", () => {
  const db = { ...example(), confirmedFrom: m };
  const jan = "2027-01-01";
  assert.equal(forecast(db, jan).due, 500);
  db.rows.push({
    id: "late",
    bill: "b0",
    period: m,
    day: jan,
    cat: 3,
    amount: 60,
    method: "Cash",
  });
  assert.equal(forecast(db, jan).due, 440);
  assert.equal(ledger(db, "2027-01", jan).due, 250);
  assert.equal(ledger(db, m, jan).due, 190);
});
import { outlook, recap, later, parseEntry } from "./projections.js";
test("timeline deducts bills once, rolls pay forward and preserves ledger", () => {
  const db = example(),
    before = JSON.stringify(db);
  const r = outlook(db, today, 365, 10, 50, -200);
  assert.equal(r[18].baseline, 480);
  assert.equal(r[19].scenario, 3420);
  assert.equal(r[0].scenario, 860);
  assert.equal(JSON.stringify(db), before);
  assert.equal(later("2028-02-28", 1), "2028-02-29");
});
test("wrapped separates refunds, transfers, income and deposits", () => {
  const db = example();
  db.rows.push(
    { day: today, to: "Cash", amount: 11, cat: -2 },
    { day: today, name: "Refund", amount: 1, cat: 1, refund: true },
    { day: today, amount: 18, cat: -1 },
  );
  const r = recap(db, m + "-01", today);
  assert.deepEqual([r.count, r.spent, r.income, r.saved], [13, 1679, 18, 0]);
  assert.equal(parseEntry("received 40 from Maya").income, true);
  assert.equal(parseEntry("Spent 25 on lunch").name, "lunch");
  assert.equal(parseEntry("spent 0 on tea"), null);
});

test("safe-to-spend breakdown reconciles individual deductions and excludes nonspendable accounts", () => {
  const db = {
    ...example(),
    rows: [],
    bills: [],
    frequency: "Monthly",
    payday: 23,
    wallets: [
      { name: "Cash", opening: 3663200, spendable: true },
      { name: "Savings", opening: 90000, spendable: false },
    ],
    protectedMinor: 100,
    pendingMinor: 1000000,
    bufferMinor: 100000,
  };
  const f = forecast(db, today);
  assert.deepEqual(
    [
      f.balances,
      f.due,
      f.savings,
      f.pending,
      f.buffer,
      f.free,
      f.count,
      f.perDay,
    ],
    [36632, 0, 1, 10000, 1000, 25631, 10, 2563.1],
  );
  const low = forecast({ ...db, pendingMinor: 4000000 }, today);
  assert.ok(low.free < 0);
  assert.equal(low.perDay, 0);
});

import { releaseSavings } from "./data.js";
test("optional bills, subscription payments and emergency releases count once", () => {
  const db = {...example(), rows:[], wallets:[{name:"Cash", opening:58000, spendable:true}],
    bills:[], protectedMinor:20000, pendingMinor:0, bufferMinor:0, payday:26};
  assert.equal(forecast(db,today).free,380);
  const budget = ledger(db,m,today).budget;
  db.bills.push({id:"music", name:"Music", price:200, day:17, start:m, subscription:true});
  const f = forecast(db,today);
  assert.deepEqual([f.due,f.free,f.count,f.perDay],[200,380,13,29.23]);
  db.rows.push({id:"p",bill:"music",day:today,amount:200,method:"Cash",cat:3});
  assert.equal(ledger(db,m,today).budget,budget);
  assert.equal(ledger(db,m,today).spent,200);
  assert.equal(forecast(db,today).free,180);
  for(const amount of ["","0","-1","200.01","1.333"]) assert.equal(releaseSavings(db,amount),null);
  assert.equal(releaseSavings(db,"200").protectedMinor,0);
  const next=forecast({...db,...releaseSavings(db,"50")},today);
  assert.deepEqual([next.balances,next.savings,next.free],[380,150,230]);
});

test("first-of-month payments only affect cash from the due date, once", () => {
  for (const frequency of ["Monthly", "No fixed income"]) {
    const db = {
      ...example(), frequency, payday: 10, confirmedFrom: "2026-12",
      rows: [], protectedMinor: 0,
      wallets: [{ name: "Cash", opening: 100000, spendable: true }],
      bills: [
        { id: "rent", name: "Rent", start: "2027-01", day: 1, price: 900 },
        { id: "music", name: "Music", start: "2027-01", day: 1, price: 200.25, subscription: true },
      ],
    };
    const before = forecast(db, "2026-12-31");
    assert.deepEqual([before.due, before.dueNow, before.free], [1100.25, 0, 1000]);
    for (const date of ["2027-01-01", "2027-01-02", "2027-01-31"]) {
      const due = forecast(db, date);
      assert.deepEqual([due.balances, due.dueNow, due.free], [1000, 1100.25, -100.25]);
    }
    db.rows.push({ day: "2027-01-02", bill: "rent", period: "2027-01", amount: 900, method: "Cash", cat: 3 });
    const paid = forecast(db, "2027-01-02");
    assert.deepEqual([paid.balances, paid.dueNow, paid.free], [100, 200.25, -100.25]);
    assert.equal(forecast(db, "2027-02-01").dueNow, 1300.5);
  }
});
