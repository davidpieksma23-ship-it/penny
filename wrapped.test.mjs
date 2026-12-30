import test from "node:test";
import assert from "node:assert/strict";
import { wrappedStory } from "./wrappedLogic.js";
const today = "2026-12-30";
test("Wrapped has no blank rankings or private details in shared text", () => {
  const db = {
    rows: [
      { day: today, cat: -1, amount: 1000, name: "Salary" },
      { day: today, cat: 0, to: "Cash", amount: 500 },
    ],
    goals: [],
  };
  const r = wrappedStory(db, today, 1);
  assert.equal(r.entries, "1 entry");
  assert.deepEqual(r.pages, ["intro", "flow", "summary"]);
  assert.equal(r.net, 1000);
  assert.doesNotMatch(r.share, /Salary|1000|Cash/);
});
test("Wrapped handles refunds, goal withdrawals and date boundaries", () => {
  const db = {
    rows: [
      { day: today, cat: 1, name: "Shop", amount: 30 },
      { day: today, cat: 1, name: "Shop", amount: 10, refund: true },
      { day: "2026-12-23", cat: 2, name: "Bus", amount: 60 },
    ],
    goals: [
      {
        deposits: [
          { date: today, amount: 100 },
          { date: today, amount: 25, withdrawal: true },
        ],
      },
    ],
  };
  const r = wrappedStory(db, today, 0);
  assert.equal(r.saved, 75);
  assert.equal(r.spent, 20);
  assert.deepEqual(r.pages, [
    "intro",
    "flow",
    "shops",
    "days",
    "goals",
    "summary",
  ]);
  assert.equal(wrappedStory(db, today, 2).merchants[0][0], "Bus");
  assert.equal(wrappedStory(db, "2026-01-02", 1).count, 0);
});
