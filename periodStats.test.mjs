import test from "node:test";
import assert from "node:assert/strict";
import { period, breakdown, segments } from "./periodStats.js";
import { example, ledger } from "./data.js";
test("periods follow Sunday weeks, leap months and calendar quarters", () => {
  assert.equal(period("2027-01-01", "Week").start, "2026-12-27");
  assert.equal(period("2024-03-31", "Month", -1).end, "2024-02-29");
  assert.equal(period("2027-01-01", "Quarter", -1).start, "2026-10-01");
  assert.equal(period("2026-09-03", "Quarter", 1).end, "2026-12-31");
});
test("chart agrees with ledger and separates accounts, refunds and transfers", () => {
  const db = example(true),
    range = period("2026-12-20", "Month");
  db.rows = [
    [1, 10, "Cash"],
    [1, 4, "Cash", true],
    [0, 3, "Card"],
    [-2, 90, "Cash"],
    [-1, 100, "Card"],
  ].map(([cat, amount, method, refund]) => ({
    day: "2026-12-01",
    cat,
    amount,
    method,
    refund,
    to: cat === -2 ? "Card" : undefined,
  }));
  const totals = breakdown(db, range, false);
  assert.equal(totals.total, 9);
  assert.equal(totals.total, ledger(db, "2026-12", "2026-12-20").spent);
  assert.equal(breakdown(db, range, false, "Cash").total, 6);
  assert.equal(breakdown(db, range, true).total, 100);
  assert.equal(
    breakdown(db, period("2026-12-20", "Week"), false).rows.length,
    0,
  );
});
test("empty, negative and tiny shares draw without invalid arcs", () => {
  assert.deepEqual(segments([0, -3]), [null, null]);
  for (const arc of segments([0.01, 9999999, 3])) {
    assert.ok(arc.width > 0);
    assert.doesNotMatch(arc.path, /NaN|Infinity/);
  }
});
