import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, sum, months, limits, categories, money } from "./data.js";
test("USD amounts sum in cents", () => {
  assert.equal(sum([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
  assert.equal(money(9, true), "$9.00");
});
test("unique demo entries fit budget and calendar", () => {
  assert.equal(new Set(seed.map((t) => t.id)).size, seed.length);
  assert.equal(categories.length, limits.length);
  for (const t of seed) {
    assert.ok(t.cat >= 0 && t.cat <= categories.length && t.amount > 0);
    assert.equal(new Date(t.day).toISOString().slice(0, 10), t.day);
  }
  for (const m of months.slice(0, 6)) {
    const rows = seed.filter((t) => t.day.startsWith(m));
    assert.ok(sum(rows.filter((t) => t.cat === 6)) > 0);
    assert.ok(sum(rows.filter((t) => t.cat !== 6)) > 0);
  }
});
