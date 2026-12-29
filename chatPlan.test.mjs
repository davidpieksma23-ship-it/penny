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
const spoken =
  "I have 4,000 on my CD money market fund 500 on my m-pesa these are my bills water 700 Kenyan shillings rent 5,000 Kenyan shillings internet $3,900 Kenyan shillings and food 2,000 Kenyan shillings other expenses which are miscellaneous or 3,000 Kenyan shillings create a budget for me that will allow me to save more and also uh give me alternatives on how to r";
test("a dictated KES budget retains costs through currency and fund corrections", () => {
  const p = ask(spoken);
  assert.equal(p.change, undefined);
  assert.match(p.title, /Ziidi/);
  assert.match(p.title, /14,600/);
  const retry = ask(
    "Just remove the symbols and work withbwhat i have shared",
    fresh,
    { question: spoken, draft: p.draft },
  );
  const answer = ask(
    "I have 4,000 on my zd z i i d i money market fund I have 500 on my m-pesa",
    fresh,
    { draft: retry.draft },
  );
  const db = apply(fresh, answer);
  assert.equal(isBudget(decode(encode(db))), true);
  assert.equal(forecast(db, today).free, 500);
  assert.equal(db.protectedMinor, 0);
  assert.equal(balance(db, "Ziidi"), 400000);
  assert.equal(balance(db, "M-PESA"), 50000);
  assert.equal(db.rows.length, 0);
  assert.equal(db.bills.length, 0);
  assert.deepEqual(db.plans[month], [5000, 2000, 0, 4600, 0, 3000, 0]);
  assert.match(answer.answer, /14,100/);
  assert.match(answer.answer, /10,100/);
  assert.deepEqual(
    ask("Ziidi", fresh, { draft: p.draft }).change.plans,
    db.plans,
  );
});
test("unpunctuated balance statements and KES speech work without a budget request", () => {
  const p = ask(
    "I have 4,000 on my zd z i i d i money market fund I have 500 on my m-pesa",
  );
  assert.equal(forecast(apply(fresh, p), today).free, 500);
  assert.equal(
    ask("I have $500 Kenyan shillings in checking").change.wallets[0].opening,
    50000,
  );
  assert.ok(!ask("I have $500 in checking")?.change);
  assert.ok(!ask("I have 50 USD in checking, rent 500, make a budget")?.change);
});

test("monthly prompts from Ask Penny open the same review without changing the budget", () => {
  const db = apply(fresh, ask("I have 4000 in M-PESA"));
  const before = structuredClone(db);
  for (const text of [
    "Make me.a budget",
    "Make me a budget for a month",
    "Can you make me a monthly budget?",
    "Create a budget for one month please",
  ]) {
    const plan = ask(text, db);
    assert.equal(sum(plan.change.plans[month]), 4000);
    assert.deepEqual(db, before);
  }
  assert.equal(ask("Make me a budget for next month", db)?.change, undefined);
});
test("monthly follow-up waits for both an account and a balance", () => {
  const start = ask("Make me.a budget");
  const amount = ask("5,000", fresh, start);
  assert.equal(amount.change, undefined);
  assert.equal(sum(ask("M-PESA", fresh, amount).change.plans[month]), 5000);
  assert.equal(
    sum(ask("500.25 in M-PESA", fresh, start).change.plans[month]),
    500.25,
  );
});
