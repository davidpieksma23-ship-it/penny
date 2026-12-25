import test from "node:test";
import assert from "node:assert/strict";
import { chatPlan } from "./chatPlan.js";
import { applyProposal } from "./budgetActions.js";
import { blank, forecast, ledger, sum } from "./data.js";
import { balance, encode, decode } from "./wallet.js";
import { isBudget } from "./cloud.js";
const today = "2026-12-25",
  month = "2026-12";
const fresh = { ...blank(), currency: "KES" };
const ask = (q, db = fresh, prev) => chatPlan(db, today, q, prev);
const apply = (db, p) => ({ ...db, ...applyProposal(p, db, today) });
test("a chat plan previews accounts, a wish and exact limits without booking income", () => {
  const before = structuredClone(fresh);
  const p = ask(
    "I have KES 2,000 in my Zed, 500.25 in MPesa and 900 in Ziidi. I need to buy shoes for 300. Make me a budget with 400 for transport and prioritize groceries.",
  );
  assert.deepEqual(fresh, before);
  const db = apply(fresh, p);
  assert.deepEqual(db.accounts, ["Zed", "M-PESA", "Ziidi"]);
  assert.equal(db.wishes[0].price, 30000);
  assert.equal(forecast(db, today).free, 2500.25);
  assert.equal(db.plans[month][2], 400);
  assert.equal(sum(db.plans[month]), 2500.25);
  assert.equal(ledger(db, month, today).income, 0);
  assert.equal(isBudget(decode(encode(db))), true);
  assert.equal(applyProposal(p, { ...fresh, wishes: [] }, today), null);
});
test("follow-up balances reconcile once, and purchases with missing prices ask first", () => {
  const first = apply(fresh, ask("I have 2000 in Zed"));
  const db = {
    ...first,
    rows: [
      { id: "r", method: "Zed", day: today, cat: 1, amount: 100, name: "Shop" },
    ],
  };
  const updated = apply(db, ask("My zed balance is 1900", db));
  assert.equal(balance(updated, "Zed"), 190000);
  assert.equal(updated.wallets.length, 1);
  const question = "I need to buy a bag";
  const pending = ask(question, updated);
  assert.ok(!pending.change);
  const wish = ask("250", updated, { question, answer: pending.title });
  assert.equal(wish.change.wishes[0].name, "bag");
  const next = apply(updated, wish);
  assert.equal(
    ask("Generate a budget for me", next).change.plans[month].reduce(
      (a, b) => a + Math.round(b * 100),
      0,
    ),
    200000,
  );
});
test("new bills, goals and plans observe due dates and don't move money", () => {
  const db = apply(
    fresh,
    ask(
      "I have 5000 in M-PESA, add a subscription Music for 150 due on the 1st, add a bill Power for 300 due on 25, add a goal Laptop for 12000 in 6 months and create a budget",
    ),
  );
  assert.equal(isBudget(db), true);
  assert.equal(forecast(db, today).free, 4700);
  assert.equal(db.bills[0].start, "2027-01");
  assert.equal(db.goals[0].monthly, 2000);
  assert.equal(sum(db.plans[month]), 5000);
  assert.equal(db.rows.length, 0);
});
test("ambiguous or unaffordable instructions never partially apply", () => {
  for (const q of [
    "I have USD 50 in Zed",
    "I have 20 in Zed and 50 in zed",
    "I have 100 in cash and make a budget with 200 for food",
    "I have 50 in Zed and delete my data",
    "What if I have 500 in Zed?",
    "I have -20 in Zed",
  ])
    assert.ok(!ask(q)?.change, q);
});
test("percentage savings and explicit limits are respected in cents", () => {
  const q =
    "I have 2000 in Zed and 500 in M-PESA. Make a budget using my balances and save 20% and put 300 for transport";
  const p = ask(q);
  assert.equal(p.change.plans[month][5], 500);
  assert.equal(p.change.plans[month][2], 300);
  assert.ok(!ask(q + " and 90% for food").change);
  assert.ok(!ask(q + " and 10 for savings").change);
  assert.ok(!ask("I have USD500 in my Zed").change);
});
test("missing price follow up retains the rest of the plan", () => {
  const question =
    "I have 2300 in M-PESA. I need to buy boots. Make me a budget";
  const p = ask("It costs 600", fresh, {
    question,
    answer: ask(question).title,
  });
  assert.equal(p.change.wishes[0].price, 60000);
  assert.equal(sum(p.change.plans[month]), 2300);
});
