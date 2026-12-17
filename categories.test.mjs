import test from "node:test";
import assert from "node:assert/strict";
import { categoryChanges, catalogNames } from "./categories.js";
import { example, ledger } from "./data.js";
import { encode, decode } from "./wallet.js";
import { isBudget } from "./cloud.js";
test("multiple new category limits precede savings in every plan and survive restore", () => {
  const db = example();
  db.plans = {
    "2026-12": [1100, 520, 250, 350, 300, 680],
    "2027-01": [1, 2, 3, 4, 5, 6],
  };
  const before = ledger(db, "2026-12", "2026-12-13");
  const list = [...db.names.slice(0, -1), "Giving", "Pets"];
  const next = {
    ...db,
    ...categoryChanges(db, list, [, , , , , "HeartHandshake", "Dog"]),
  };
  assert.deepEqual(next.plans["2027-01"], [1, 2, 3, 4, 5, 0, 0, 6]);
  assert.equal(next.base.at(-1), db.base.at(-1));
  assert.equal(next.categoryIcons[6], "Dog");
  assert.equal(ledger(next, "2026-12", "2026-12-13").spent, before.spent);
  assert.ok(isBudget(next));
  assert.deepEqual(decode(encode(next)).categoryIcons, next.categoryIcons);
  assert.throws(() => categoryChanges(db, [...list, " savings "], []));
  assert.throws(() => categoryChanges(db, [...list, "pets"], []));
  assert.throws(() => categoryChanges(db, [...list, "  "], []));
});
test("online collection accepts only Lucide names", () => {
  assert.deepEqual(
    catalogNames({
      prefix: "lucide",
      uncategorized: ["dog", "heart-handshake", "../url", {}],
    }),
    ["Dog", "HeartHandshake"],
  );
  assert.throws(() => catalogNames({ prefix: "other" }));
});
import { resizePlan } from "./categories.js";
test("future income changes keep custom categories and savings shares", () => {
  assert.deepEqual(
    resizePlan([10, 20, 10, 10, 10, 20, 20], 200),
    [20, 40, 20, 20, 20, 40, 40],
  );
  assert.deepEqual(resizePlan([1, 1, 1], 1), [0.33, 0.34, 0.33]);
});
