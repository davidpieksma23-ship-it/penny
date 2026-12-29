import test from "node:test";
import assert from "node:assert/strict";
import { receiptProposal, draftPins } from "./receiptLogic.js";
import { blank, ledger } from "./data.js";
import { balance, reconcile, encode, decode } from "./wallet.js";
import { isBudget } from "./cloud.js";
const db = {
  ...blank(),
  currency: "KES",
  wallets: reconcile(blank(), "Cash", 765.11),
};
const today = "2026-12-17",
  time = new Date(today + "T12:00:00").getTime();
function post(b, item) {
  const p = receiptProposal(
    b,
    today,
    { currency: "KES", time, ...item },
    "Cash",
    1,
    "",
  );
  assert.ok(p.change, p.title);
  const updated = decode(encode({ ...b, ...p.change }));
  assert.ok(isBudget(updated));
  return updated;
}
test("Fuliza is funding and only the fee increases spending", () => {
  const paid = post(db, { kind: "expense", amount: 800, fee: 13, id: "one" });
  assert.equal(balance(paid, "Cash"), -4789);
  const next = post(paid, {
    kind: "fuliza",
    amount: 47.89,
    outstanding: 48.37,
    fee: 0.48,
    id: "two",
  });
  assert.equal(balance(next, "Cash"), 0);
  assert.equal(next.debts[0].balance, 4837);
  const l = ledger(next, "2026-12", today);
  assert.equal(l.income, 0);
  assert.equal(l.spent, 813.48);
  assert.equal(
    receiptProposal(next, today, { id: "two" }, "Cash", 1, "").change,
    undefined,
  );
});
test("Ziidi moves assets without inflating income or expenses", () => {
  const moved = post(db, {
    kind: "invest",
    amount: 67,
    id: "z",
    savingsBalance: 12175.89,
  });
  assert.equal(balance(moved, "Ziidi"), 1217589);
  const back = post(moved, { kind: "withdraw", amount: 67, id: "w" });
  assert.equal(balance(back, "Cash"), 76511);
  const l = ledger(back, "2026-12", today);
  assert.equal(l.income + l.spent, 0);
});
import { pendingReceipts, receiptTarget } from "./receiptLogic.js";
test("new payment comes before a legacy draft and the notification targets one receipt", () => {
  const old = { id: "old", amount: 800, time: 100 };
  const fresh = { id: "a+/=", amount: 10, time: 200 };
  const queue = [old, fresh];
  const id = receiptTarget(
    "com.paytin.budget://transaction-review?receipt=a%2B%2F%3D",
  );
  assert.equal(id, fresh.id);
  assert.equal(pendingReceipts(queue, [])[0].amount, 10);
  assert.equal(
    pendingReceipts(queue, [{ sourceId: id }]).find((r) => r.id === id),
    undefined,
  );
  assert.deepEqual(pendingReceipts(queue, [], [old.id]), [fresh]);
  assert.equal(receiptTarget("com.paytin.budget://transaction-review"), true);
});
test("donations received are income and preserve the sender and note after reload", () => {
  const item = {
    id: "gift",
    time,
    currency: "KES",
    amount: 5000,
    kind: "income",
    party: "Mary Doe",
    channel: "Money received",
  };
  const p = receiptProposal(db, today, item, "Cash", -1, "Family donation");
  assert.ok(p.lines.includes("From Mary Doe"));
  const next = decode(encode({ ...db, ...p.change }));
  const row = next.rows[0];
  assert.equal(row.name, "Mary Doe");
  assert.equal(row.party, "Mary Doe");
  assert.equal(row.note, "Family donation");
  assert.equal(row.cat, -1);
  assert.equal(ledger(next, "2026-12", today).income, 5000);
  assert.equal(ledger(next, "2026-12", today).spent, 0);
});
test("outgoing payment types preserve the payee independently of the budget category", () => {
  for (const channel of [
    "Send Money",
    "Pochi la Biashara",
    "Buy Goods and Services",
  ]) {
    const next = post(db, {
      id: channel,
      amount: 10,
      kind: "expense",
      party: "Jane Doe",
      provider: "M-PESA",
      channel,
    });
    assert.equal(next.rows[0].name, "Jane Doe");
    assert.equal(next.rows[0].channel, channel);
    assert.equal(ledger(next, "2026-12", today).spent, 10);
  }
});

import { stampNew } from "./purchaseCapture.js";
test("receipt review keeps the payment time and never uses the review location", () => {
  const pin = [-1.2864, 36.8172];
  const reviewed = post(db, {
    id: "later",
    amount: 10,
    kind: "expense",
    purchasePin: pin,
    fee: 1,
  });
  const { rows, ids } = stampNew(
    [],
    reviewed.rows,
    new Date(today + "T19:00:00"),
  );
  assert.equal(ids.size, 0);
  const payment = rows.find((r) => r.sourceId === "later");
  assert.equal(payment.purchaseTime, "12:00");
  assert.deepEqual(payment.purchasePin, pin);
  for (const purchasePin of [undefined, [200, 400]]) {
    const unpinned = post(db, {
      id: "other",
      amount: 20,
      kind: "expense",
      purchasePin,
    });
    assert.equal(unpinned.rows[0].purchasePin, undefined);
    assert.equal(
      stampNew([], unpinned.rows, new Date(today + "T19:00:00")).ids.size,
      0,
    );
  }
});
test("a detected payment pin appears in Replay before approval and survives recording once", () => {
  const draft = {
    kind: "expense",
    amount: 60,
    id: "pin68",
    time,
    purchasePin: [-1.285678, 36.821567],
    pinAccuracy: 8,
  };
  const queue = [
    draft,
    { ...draft, id: "no", purchasePin: null },
    { ...draft, id: "incoming", kind: "income" },
  ];
  assert.equal(draftPins(queue, db.rows, "2026-12").length, 1);
  assert.equal(draftPins(queue, db.rows, "2026-11").length, 0);
  const saved = post(db, draft);
  assert.deepEqual(draftPins(queue, saved.rows, "2026-12"), []);
  assert.deepEqual(saved.rows[0].purchasePin, draft.purchasePin);
  assert.equal(saved.rows[0].pinAccuracy, 8);
});
