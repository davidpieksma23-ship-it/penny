import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./data.js";
import { encode, decode } from "./wallet.js";
import { remindersFor } from "./routines.js";

test("upgrading from 3.3.56 retains accounts and transfers without Invest reminders", () => {
  const db = example();
  db.wallets.push({
    id: "fund",
    name: "Ziidi",
    opening: 400000,
    spendable: false,
  });
  db.accounts.push("Ziidi");
  db.rows.push({
    id: "move",
    cat: -2,
    method: "Cash",
    to: "Ziidi",
    amount: 20,
    day: "2026-12-12",
  });
  const old = structuredClone(encode(db));
  old.budget.investmentDates = [
    { wallet: "fund", date: "2026-12-13", notify: true },
  ];
  Object.assign(old.budget.wallets.at(-1), {
    investment: true,
    assetType: "Money market fund",
  });
  const restored = decode(old);
  assert.deepEqual(restored, db);
  assert.deepEqual(
    remindersFor(restored, "2026-12-12"),
    remindersFor(db, "2026-12-12"),
  );
});

test("upgrading keeps the personal budget and retires the savings comparison country", () => {
  const db = example();
  const record = encode(db);
  assert.deepEqual(encode({ ...db, country: "Kenya" }), record);
  record.budget.country = "Kenya";
  assert.deepEqual(decode(record), db);
});
