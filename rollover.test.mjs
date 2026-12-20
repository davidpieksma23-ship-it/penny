import test from "node:test";
import assert from "node:assert/strict";
import { blank, ledger, forecast } from "./data.js";
import { remindersFor } from "./routines.js";
import { isBudget } from "./cloud.js";
import { reconcile, balance } from "./wallet.js";
import {
  rolloverReview,
  checkBalances,
  missingExpense,
  finishRollover,
  pendingRollover,
} from "./rolloverLogic.js";
const today = "2027-01-01",
  month = "2026-12";
function sample() {
  const db = {
    ...blank(),
    planned: true,
    confirmed: true,
    started: month,
    confirmedFrom: month,
    rollFrom: month,
    payday: 15,
    accounts: ["Wallet"],
    protectedMinor: 10000,
    base: [100, 100, 0, 0, 0, 500],
    rows: [
      {
        id: "x",
        name: "Food",
        cat: 1,
        amount: 110,
        method: "Wallet",
        day: "2026-12-18",
      },
    ],
  };
  db.wallets = reconcile(db, "Wallet", 180);
  return db;
}
const real = { "wallet-Wallet": "180" };
test("month boundary prompts without carrying limits or exposing amounts", () => {
  const db = sample();
  assert.equal(pendingRollover(db, "2026-12-31"), null);
  assert.equal(pendingRollover(db, today), month);
  const reminder = remindersFor(db, "2026-12-31").find((v) => v.date === today);
  assert.match(reminder.body, /Approve savings/);
  assert.doesNotMatch(reminder.body, /Wallet|180/);
  assert.equal(ledger(db, "2027-01", today).limits[0], 100);
  assert.equal(finishRollover(db, "2026-12-31", month, real, "50"), null);
});
test("only verified available money can be saved, once, without moving bank cash", () => {
  const db = sample(),
    r = rolloverReview(db, today);
  assert.deepEqual([r.unused, r.available, r.limit], [9000, 8000, 8000]);
  for (const amount of ["80.01", "-1", "", "NaN"])
    assert.equal(finishRollover(db, today, month, real, amount), null);
  assert.equal(finishRollover(db, today, month, {}, "50"), null);
  assert.equal(
    finishRollover(db, today, month, { "wallet-Wallet": "170" }, "50"),
    null,
  );
  const next = { ...db, ...finishRollover(db, today, month, real, "50") };
  assert.equal(isBudget(next), true);
  assert.equal(next.protectedMinor, 15000);
  assert.equal(balance(next, "Wallet"), 18000);
  assert.equal(forecast(next, today).free, 30);
  assert.equal(finishRollover(next, today, month, real, "10"), null);
  assert.equal(pendingRollover(next, today), null);
  assert.equal(
    finishRollover(db, today, month, real, "0").protectedMinor,
    10000,
  );
});
test("missing expenses require screenshot, description, category, date and a fresh review", () => {
  const db = sample(),
    actual = { "wallet-Wallet": "160" },
    r = rolloverReview(db, today);
  assert.equal(checkBalances(r, actual)[0].difference, 2000);
  const record = (proof, name, date) =>
    missingExpense(db, today, actual, "wallet-Wallet", proof, name, 0, date);
  assert.equal(record(false, "Bus", "2026-12-21"), null);
  assert.equal(record(true, " ", "2026-12-21"), null);
  assert.equal(record(true, "Bus", "2026-12-32"), null);
  const change = record(true, "Bus", "2026-12-21");
  assert.deepEqual(Object.keys(change), ["rows"]);
  const next = { ...db, ...change };
  assert.equal(balance(next, "Wallet"), 16000);
  assert.equal(rolloverReview(next, today).limit, 6000);
  assert.equal(finishRollover(next, today, month, real, "50"), null);
  assert.equal(
    finishRollover(next, today, month, actual, "60").protectedMinor,
    16000,
  );
});

test("each account must match even when opposite differences cancel out", () => {
  const db = sample();
  db.accounts.push("Bank");
  db.wallets = reconcile(db, "Bank", 20);
  const offset = { "wallet-Wallet": "170", "wallet-Bank": "30" };
  assert.equal(checkBalances(rolloverReview(db, today), offset).length, 2);
  assert.equal(finishRollover(db, today, month, offset, "10"), null);
  assert.equal(finishRollover(db, today, month, real, "10"), null);
});
test("unpaid bills reduce rollover and the approved amount can never consume protected money", () => {
  const db = sample();
  db.bills = [
    {
      name: "Rent",
      id: "rent",
      price: 70,
      day: 23,
      start: month,
      end: "2027-01",
    },
  ];
  const r = rolloverReview(db, today);
  assert.deepEqual([r.unused, r.available, r.limit], [2000, 1000, 1000]);
  assert.equal(finishRollover(db, today, month, real, "10.01"), null);
});
