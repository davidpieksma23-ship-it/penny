import test from "node:test";
import assert from "node:assert/strict";
import { findTasks, groups } from "./tasks.js";
import { example, ledger } from "./data.js";
const results = (text) => findTasks(text).flatMap(([, , items]) => items);
test("common task terms lead to the correct screen and mode", () => {
  for (const [query, target, mode] of [
    ["rent", "Bills", "create"],
    ["bill reminders", "Bills", "alerts"],
    ["carry over", "Rollover"],
    ["rollovers", "Rollover"],
    ["donation", "Entry", "income"],
    ["transfer between accounts", "Entry", "transfer"],
    ["monthly limits", "Income", "edit"],
  ]) {
    assert.ok(
      results(query).some(
        ([, route, , params]) => route === target && (!mode || params?.[mode]),
      ),
      query,
    );
  }
  assert.deepEqual(findTasks(""), groups);
  assert.deepEqual(findTasks("unmatchedzzz"), []);
});
test("rollover preview spans December, excludes reserve and ignores deficits", () => {
  const db = {
    ...example(),
    rollFrom: "2026-12",
    plans: {},
    base: [100, 100, 0, 0, 0, 50],
    rows: [
      { day: "2026-12-10", cat: 0, amount: 80 },
      { day: "2026-12-11", cat: 1, amount: 110 },
    ],
  };
  const next = ledger(db, "2027-01", "2026-12-16");
  assert.deepEqual(next.carry, [20, 0, 0, 0, 0, 0]);
  assert.equal(next.limits[0], 120);
  assert.equal(
    ledger({ ...db, rollFrom: null }, "2027-01", "2026-12-16").limits[0],
    100,
  );
});

import { spotlight, tourSteps } from "./tourSteps.js";
test("tour has distinct targets and keeps its text opposite the highlighted control", () => {
  assert.equal(new Set(tourSteps.map(([id]) => id)).size, tourSteps.length);
  assert.equal(
    spotlight({ x: 0, y: 40, w: 120, h: 58 }, 360, 740).above,
    false,
  );
  assert.equal(
    spotlight({ x: 150, y: 670, w: 64, h: 60 }, 360, 740).above,
    true,
  );
  assert.equal(spotlight({ x: 0, y: 830, w: 120, h: 58 }, 360, 740), null);
});
