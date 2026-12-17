import test from "node:test";
import assert from "node:assert/strict";
import { propose, review, applyProposal } from "./budgetActions.js";
import { example, sum } from "./data.js";
import { balance, reconcile } from "./wallet.js";
import { isBudget } from "./cloud.js";
import { remindersFor } from "./routines.js";
const today = "2026-12-13";
const db = {
  ...example(),
  wallets: [],
  rows: [],
  bills: [],
  goals: [],
  base: [300, 100, 100, 100, 100, 100],
};
db.wallets = reconcile(db, "Cash", 500);
db.wallets = reconcile(db, "Bank", 100);
const ask = (q) => propose(db, today, q);
test("Approval only applies to original financial state", () => {
  const p = ask("Transfer 100 from Cash to Bank");
  assert.equal(db.rows.length, 0);
  const next = { ...db, ...applyProposal(p, db, today) };
  assert.equal(balance(next, "Cash"), 40000);
  assert.equal(balance(next, "Bank"), 20000);
  assert.equal(applyProposal(p, next, today), null);
  assert.equal(applyProposal(p, db, "2026-12-14"), null);
  assert.equal(ask("Transfer 501 from Cash to Bank").change, undefined);
  assert.ok(isBudget(next));
});
test("Plan preserves cents, labels and entries are separate", () => {
  const p = ask("Create a budget plan for 50,000.01");
  assert.equal(sum(p.change.base), 50000.01);
  assert.equal(ask("Change currency to KES").change.currency, "KES");
  assert.equal(ask("I received 1000 salary").change.rows[0].cat, -1);
  const rows = ask("Spent 150 on Groceries").change.rows;
  const next = { ...db, rows };
  assert.equal(
    propose(next, today, "Update expense Groceries to 80").change.rows[0]
      .amount,
    80,
  );
  assert.equal(review(next, today).tight, true);
  const fixed = propose(next, today, "rebalance my plan").change;
  assert.deepEqual(fixed.plans["2026-12"], [300, 150, 100, 100, 50, 100]);
  assert.equal(
    propose(next, today, "Set monthly income to 20").change,
    undefined,
  );
  assert.equal(ask("Can I spend 200?"), null);
});
test("Bills are protected and reminders omit private details", () => {
  const next = {
    ...db,
    remind: true,
    healthPing: true,
    bills: [{ name: "Rent", id: "test", start: "2026-12", price: 99, day: 15 }],
  };
  assert.equal(
    propose(next, today, "Move 10 from Bills to Fun").change,
    undefined,
  );
  const list = remindersFor(next, today);
  assert.match(list[1].body, /tomorrow/);
  assert.doesNotMatch(list[0].body, /Rent|99/);
});
test("tight cash flow suggests holding back optional spending without creating cash", () => {
  const next = { ...db, currency: "KES", protectedMinor: 62000 };
  const p = propose(next, today, "adjust my plan");
  assert.deepEqual(p.change.plans["2026-12"], [300, 100, 100, 100, 80, 120]);
  assert.equal(
    propose(next, today, "Spent Ksh100 on Groceries").change.rows[0].amount,
    100,
  );
});

import { entryDraft } from "./transactionIntent.js";
test("family donations are income, source-linked and recorded only once", () => {
  const message = {
    id: "a",
    question: "Add 5000 as donations I got from my family for food",
  };
  const d = entryDraft(db, message);
  assert.equal(d.income, true);
  assert.equal(d.amount, "5000");
  assert.equal(d.method, "");
  const draft = { ...d, method: "Bank", amount: Number(d.amount) };
  const p = propose(db, today, "", draft);
  assert.equal(balance(db, "Bank"), 10000);
  const updated = { ...db, ...applyProposal(p, db, today) };
  assert.equal(balance(updated, "Bank"), 510000);
  assert.equal(review(updated, today).l.income, 5000);
  assert.ok(isBudget(updated));
  assert.equal(propose(updated, today, "", draft).change, undefined);
  const follow = entryDraft(
    db,
    { id: "b", question: "Please add it to my accounts" },
    { id: "a", question: "I was donated 5000" },
  );
  assert.equal(follow.id, d.id);
  assert.equal(follow.income, true);
});
test("direction and currency are checked before preparing a transaction", () => {
  const draft = (question) => entryDraft(db, { id: "m", question });
  assert.equal(draft("Add 500 donations").income, null);
  assert.equal(draft("I donated 500 to charity").income, false);
  assert.equal(draft("I paid 500 for food").cat, 1);
  assert.equal(draft("I received KES 5,000").amount, "");
  assert.equal(draft("Should I donate 500?"), null);
  assert.equal(draft("I received 500 and spent 300"), null);
});
