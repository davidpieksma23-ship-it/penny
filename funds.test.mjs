import test from "node:test";
import assert from "node:assert/strict";
import { insufficientFunds, balance } from "./wallet.js";

const db = {
  accounts: ["Cash", "Bank"],
  wallets: [
    { name: "Cash", opening: 0 },
    { name: "Bank", opening: 80000 },
  ],
  rows: [],
};
const spend = { cat: 1, method: "Cash", amount: 800 };
const check = (...rows) => insufficientFunds(db, { rows });
test("an empty wallet cannot spend KES 800 even if another wallet has enough", () => {
  assert.deepEqual(check(spend), { name: "Cash", available: 0, short: 800 });
  assert.equal(balance(db, "Cash"), 0);
  assert.equal(check({ ...spend, method: "Bank" }), null);
  assert.equal(check({ ...spend, method: "Bank", amount: 800.01 }).short, 0.01);
  assert.equal(check({ ...spend, cat: 3, bill: "rent" }).name, "Cash");
  assert.equal(check({ ...spend, cat: -2, to: "Bank" }).name, "Cash");
  assert.equal(check({ ...spend, cat: -1 }), null);
  assert.equal(check({ ...spend, refund: true }), null);
});
test("split amounts, receipt fees and imported entries are checked together", () => {
  const part = { ...spend, method: "Bank", amount: 400 };
  assert.equal(check(part, part), null);
  assert.equal(check(part, part, { ...part, amount: 1, cat: 3 }).short, 1);
  assert.equal(check(spend, { ...spend, cat: -1 }), null);
});
test("edits replace old amounts and cannot remove funds already spent", () => {
  const purchase = { ...spend, method: "Bank", amount: 700 };
  const current = { ...db, rows: [purchase] };
  assert.equal(
    insufficientFunds(current, { rows: [{ ...purchase, amount: 800 }] }),
    null,
  );
  assert.equal(
    insufficientFunds(current, { rows: [{ ...purchase, amount: 801 }] }).short,
    1,
  );
  assert.equal(
    insufficientFunds(
      { ...db, rows: [spend, { ...spend, cat: -1 }] },
      { rows: [spend] },
    ).short,
    800,
  );
});
test("older deficits can be corrected but never deepened", () => {
  const current = { ...db, rows: [spend] };
  assert.equal(insufficientFunds(current, { rows: [] }), null);
  assert.equal(
    insufficientFunds(current, { rows: [{ ...spend, amount: 100 }] }),
    null,
  );
  assert.equal(
    insufficientFunds(current, { rows: [spend, spend] }).short,
    1600,
  );
  assert.equal(
    insufficientFunds({ ...db, wallets: [] }, { rows: [spend] }).available,
    null,
  );
});
import { fundedAlternatives } from "./wallet.js";
test("suggest only accounts that can fund the exact draft, excluding the transfer destination", () => {
  const draft = { ...spend, id: "a" };
  assert.deepEqual(fundedAlternatives(db, draft), ["Bank"]);
  assert.deepEqual(fundedAlternatives(db, { ...draft, amount: 800.01 }), []);
  assert.deepEqual(
    fundedAlternatives(db, { ...draft, cat: -2, to: "Bank" }),
    [],
  );
  assert.equal(draft.method, "Cash");
});
