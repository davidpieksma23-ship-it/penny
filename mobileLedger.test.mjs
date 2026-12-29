import test from "node:test";
import assert from "node:assert/strict";
import { setupMobile, checkReceipt, processInbox } from "./mobileLedger.js";
import { blank } from "./data.js";
import { balance, encode, decode } from "./wallet.js";
import { isBudget } from "./cloud.js";
const now = Date.now(),
  since = now - 200000;
const base = {
  ...blank(),
  confirmed: true,
  currency: "KES",
  wallets: [],
  accounts: [],
  protectedMinor: 0,
};
const names = ["M-PESA", "Ziidi"];
const db = {
  ...base,
  ...setupMobile(base, "phone", names, ["1000.50", "500"], 1, since).change,
};
const paid = {
  id: "p",
  link: "a",
  time: now - 90000,
  delivery: now - 90000,
  receivedAt: now - 90000,
  direct: true,
  kind: "expense",
  provider: "M-PESA",
  amount: 800.5,
  currency: "KES",
  fee: 13,
  mpesaBalance: 187,
};
const receipt = {
  ...paid,
  id: "r",
  link: "b",
  kind: "income",
  amount: 25,
  party: "Example",
  mpesaBalance: 212,
  fee: 0,
  time: now - 80000,
};
const transfer = {
  ...paid,
  id: "z",
  link: "c",
  time: now - 60000,
  kind: "withdraw",
  provider: "Ziidi",
  amount: 100,
  fee: 0,
  mpesaBalance: 312,
  savingsBalance: 400,
};
const state = (...items) => ({
  device: "phone",
  enabled: true,
  queue: JSON.stringify(items),
});
test("M-PESA applies receipts in order, counts fee once and matches both legs of Ziidi", () => {
  const inbox = state(transfer, paid, receipt, paid, transfer);
  const next = decode(encode({ ...db, ...processInbox(db, inbox, now) }));
  assert.ok(isBudget(next));
  assert.equal(balance(next, names[0]), 31200);
  assert.equal(balance(next, names[1]), 40000);
  assert.deepEqual(
    next.rows.map((t) => t.cat),
    [-2, -1, 1, 3],
  );
  assert.equal(next.rows[0].mpesaAfter, 312);
  assert.equal(next.rows[0].ziidiAfter, 400);
  assert.equal(processInbox(next, inbox, now), null);
});
test("a Ziidi confirmation alone records investment and withdrawal without inventing income", () => {
  const z = { ...transfer, mpesaBalance: undefined };
  const result = processInbox(db, state(z), now);
  assert.equal(balance({ ...db, ...result }, "M-PESA"), 110050);
  const invest = { ...z, kind: "invest", savingsBalance: 600 };
  const next = { ...db, ...processInbox(db, state(invest), now) };
  assert.equal(balance(next, "Ziidi"), 60000);
  assert.equal(balance(next, "M-PESA"), 90050);
});
test("ambiguous, mismatched, old, protected and unlinked payments remain drafts", () => {
  for (const extra of [
    { direct: false },
    { link: "" },
    { provider: "Bank" },
    { conflict: true },
    { time: since - 100000 },
    { delivery: since - 500 },
    { currency: "USD" },
    { mpesaBalance: 187.01 },
    { mpesaBalance: null },
    { fee: 0 },
    { channel: "Pochi la Biashara" },
  ])
    assert.equal(processInbox(db, state({ ...paid, ...extra }), now), null);
  assert.match(
    checkReceipt(db, { ...paid, mpesaBalance: 185 }, "phone", now).reason,
    /2.00 above/,
  );
  assert.equal(
    processInbox(db, { ...state(paid), device: "other" }, now),
    null,
  );
  assert.equal(
    processInbox(
      { ...db, wallets: db.wallets.map((w) => ({ ...w, held: 20000 })) },
      state(paid),
      now,
    ),
    null,
  );
});
test("re-entering balances keeps activity and starts a new baseline", () => {
  const old = { ...db, ...processInbox(db, state(paid), now) };
  const updated = {
    ...old,
    ...setupMobile(old, "phone", names, ["999.42", "5"], 2, now).change,
  };
  assert.equal(balance(updated, "M-PESA"), 99942);
  assert.equal(updated.rows.length, 2);
  assert.ok(setupMobile(db, "phone", names, ["1", "-1"], 1).error);
  assert.ok(setupMobile(db, "phone", ["Ziidi", "Ziidi"], ["1", "2"], 1).error);
});
test("delayed receipts never replay over a newer receipt", () => {
  const recent = {
    ...db,
    rows: [{ receiptTime: now, method: "M-PESA", amount: 0, cat: 1 }],
  };
  assert.equal(processInbox(recent, state(paid), now), null);
});
test("M-Shwari and KCB use separate savings wallets without requiring Ziidi", () => {
  const setup = setupMobile(
    base,
    "phone",
    ["M-PESA", "M-Shwari", "KCB M-PESA"],
    ["1000", "300", "500"],
    1,
    since,
    ["mpesa", "mshwari", "kcb"],
  );
  const linked = { ...base, ...setup.change };
  const deposit = {
    ...paid,
    provider: "M-Shwari",
    kind: "invest",
    amount: 100,
    fee: 0,
    savingsBalance: 400,
    mpesaBalance: 900,
  };
  const withdrawal = {
    ...receipt,
    provider: "KCB M-PESA",
    kind: "withdraw",
    amount: 200,
    savingsBalance: 300,
    mpesaBalance: 1100,
  };
  const next = {
    ...linked,
    ...processInbox(
      linked,
      {
        enabled: true,
        device: "phone",
        queue: JSON.stringify([withdrawal, deposit, deposit]),
      },
      now,
    ),
  };
  assert.equal(next.rows.length, 2);
  assert.equal(next.rows[0].savingsProvider, "KCB M-PESA");
  assert.equal(next.rows[0].savingsAfter, 300);
  assert.equal(balance(next, "M-PESA"), 110000);
  assert.equal(balance(next, "M-Shwari"), 40000);
  assert.equal(balance(next, "KCB M-PESA"), 30000);
  assert.ok(!checkReceipt(db, deposit, "phone", now).change);
  assert.ok(
    !checkReceipt(linked, { ...deposit, savingsBalance: 400.01 }, "phone", now)
      .change,
  );
});

const smart = {
  ...paid,
  smartPlace: true,
  party: "NAIVAS SUPERMARKET",
  purchasePin: [-1.2921, 36.8219],
  pinAccuracy: 11,
  motionMeters: 4,
};
test("smart expenses need two readings, a clear category and an exact balance", () => {
  const record = (item) =>
    checkReceipt(db, item, "phone", now).change?.rows.find(
      (r) => r.sourceId === "p" && r.amount === paid.amount,
    );
  assert.equal(record(smart).cat, 3);
  assert.equal(record(smart).pinAccuracy, 11);
  assert.equal(record({ ...smart, party: "Uber", motionMeters: 450 }).cat, 2);
  assert.equal(record({ ...smart, party: "Uber" }), undefined);
  assert.equal(
    record({ ...smart, party: "Jane", motionMeters: 500 }),
    undefined,
  );
  assert.equal(
    record({ ...smart, party: "Acacia", nearbyPlace: "Acacia supermarket" })
      .cat,
    3,
  );
  for (const patch of [
    { mpesaBalance: 500 },
    { motionMeters: undefined },
    { pinAccuracy: 88 },
    { purchasePin: null },
    { party: "Acacia", nearbyPlace: "Unrelated supermarket" },
  ])
    assert.equal(record({ ...smart, ...patch }), undefined);
  assert.match(
    checkReceipt(
      db,
      { ...smart, checkingPlace: true, receivedAt: now - 15000 },
      "phone",
      now,
    ).reason,
    /movement/,
  );
  assert.equal(
    processInbox(
      db,
      {
        device: "phone",
        enabled: true,
        smartPlaces: false,
        queue: JSON.stringify([smart]),
      },
      now,
    ),
    null,
  );
  assert.ok(
    processInbox(
      db,
      {
        device: "phone",
        enabled: true,
        smartPlaces: true,
        queue: JSON.stringify([smart]),
      },
      now,
    ),
  );
});
test("a reviewed merchant at this branch can override a store default", () => {
  const previous = {
    id: "previous",
    party: smart.party,
    purchasePin: smart.purchasePin,
    cat: 1,
    amount: 1,
    method: "Other",
    day: "2025-01-01",
  };
  const result = checkReceipt({ ...db, rows: [previous] }, smart, "phone", now);
  assert.equal(
    result.change.rows.find(
      (r) => r.sourceId === "p" && r.amount === paid.amount,
    ).cat,
    1,
  );
});
