import test from "node:test";
import assert from "node:assert/strict";
import { detect, reserve, weather } from "./advice.js";
import { example } from "./data.js";
test("protected cash and alternative path do not post expenses", () => {
  const db = example(),
    d = "2026-12-13",
    f = weather(db, d, 1);
  assert.equal(f.twin - f.end, 30);
  assert.equal(reserve(db, d, f.free + 1), null);
  assert.equal(weather({ ...db, ...reserve(db, d, 12) }, d).free, f.free - 12);
});
test("subscriptions exclude transfers", () => {
  const rows = ["01", "02", "03"].map((m) => ({
    day: "2026-" + m + "-01",
    cat: 1,
    name: "Video",
    amount: 9,
  }));
  assert.equal(detect(rows, "2026-03-01")[0].recurring, 30);
  rows[0].to = "Cash";
  assert.ok(!detect(rows, "2026-03-01")[0].recurring);
});
import { receipt } from "./receipt.js";
import { ledger } from "./data.js";
test("receipt selects total over subtotal", () =>
  assert.deepEqual(receipt(["Deli", "Subtotal 13.50", "Total $14.95"]), {
    name: "Deli",
    amount: "14.95",
  }));
test("envelope rolls unused funds forward without changing expected income", () => {
  const db = { ...example(), rollFrom: "2026-12" };
  const a = ledger(db, "2026-12", "2026-12-13");
  const b = ledger(db, "2027-01", "2026-12-13");
  assert.equal(b.carry[1], a.limits[1] - a.used[1]);
  assert.equal(b.carry.at(-1), 0);
  assert.equal(b.expected, ledger(example(), "2027-01", "2026-12-13").expected);
});
