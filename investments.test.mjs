import test from "node:test";
import assert from "node:assert/strict";
import { portfolio, addHolding, projection } from "./investments.js";
import { encode, decode, totals } from "./wallet.js";
import { forecast, example } from "./data.js";
import { isBudget } from "./cloud.js";
const today = "2026-12-25";
test("investment sync counts transfer once and separates income from deposits", () => {
  const db = {
    ...example(),
    rows: [],
    bills: [],
    protectedMinor: 0,
    accounts: ["M-PESA", "Ziidi"],
    wallets: [
      { id: "m", name: "M-PESA", opening: 39288, spendable: true },
      { id: "z", name: "Ziidi", opening: 400000, spendable: false },
    ],
  };
  assert.equal(portfolio(db, today).end, 400000);
  db.rows.push({
    id: "t",
    method: "M-PESA",
    to: "Ziidi",
    name: "Move",
    amount: 200,
    cat: -2,
    day: today,
  });
  assert.equal(forecast(db, today).free, 192.88);
  assert.equal(portfolio(db, today).end, 420000);
  assert.equal(portfolio(db, today).income, 0);
  assert.equal(totals(db).net, 439288);
  assert.equal(addHolding(db, "ziidi", "2", "Shares"), null);
  Object.assign(db, addHolding(db, "Equities", "0", "Shares"));
  db.rows.push(
    {
      id: "e",
      method: "Ziidi",
      cat: -1,
      amount: 2.37,
      name: "Yield",
      day: today,
    },
    {
      id: "s",
      method: "Ziidi",
      to: "Equities",
      cat: -2,
      amount: 12,
      name: "Move",
      day: today,
    },
  );
  const copy = decode(encode(db));
  assert.ok(isBudget(copy));
  const a = portfolio(copy, today);
  assert.equal(a.income, 237);
  assert.equal(a.flow, 20000);
  assert.equal(a.opening, 400000);
  assert.equal(a.end, 420237);
  assert.equal(a.points.at(-1).amount, 420237);
  assert.equal(portfolio(db, today, "z").end, 419037);
  assert.equal(projection(100, 10, 0, 1), 220);
});
import { remindersFor } from "./routines.js";
test("only active investments with opt-in dates generate reminders", () => {
  const db = example();
  Object.assign(db, addHolding(db, "Bond", "100", "Bond"));
  db.investmentDates = [
    {
      date: today,
      wallet: db.wallets.at(-1).id,
      notify: true,
      id: "event",
      name: "Maturity",
    },
  ];
  assert.ok(isBudget(db));
  const check = () =>
    remindersFor(db, today).some((n) => n.body.includes("investment calendar"));
  assert.equal(check(), true);
  db.wallets.at(-1).investment = false;
  assert.equal(check(), false);
});
