import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./data.js";
import { challengeStatus, remindersFor, thresholds } from "./routines.js";
import { isBudget } from "./cloud.js";
test("reminder digest combines collisions, skips paid bills and reveals no amounts or names", () => {
  const db = {
    ...example(),
    payday: 13,
    weekPing: true,
    remind: true,
    wishPing: true,
    payPing: true,
    wishes: [{ date: "2026-12-13", name: "private" }],
    bills: [
      { name: "private", id: "x", start: "2026-12", price: 345, day: 13 },
    ],
  };
  const today = "2026-12-13";
  const list = remindersFor(db, today);
  assert.equal(list.filter((x) => x.date === today).length, 1);
  assert.match(list[0].body, /bills.*pay.*wish.*reflection/);
  assert.doesNotMatch(list[0].body, /private|345/);
  db.rows.push({ bill: "x", day: today, cat: 3, amount: 345 });
  assert.doesNotMatch(remindersFor(db, today)[0].body, /bills/);
  assert.deepEqual(remindersFor(example(), today), []);
});
test("thresholds flag unallocated spending, ignore net refunds and include exact limit", () => {
  assert.deepEqual(
    thresholds({ limits: [0, 50, 50, 100], used: [2, 40, -10, 79] }, 80).map(
      (x) => x.i,
    ),
    [0, 1],
  );
});
test("check-ins need distinct days, savings use only contributions in challenge week", () => {
  const db = {
    ...example(),
    challenge: { start: "2026-12-29", type: "check", target: 3 },
    journal: ["2026-12-29", "2026-12-29", "2027-01-01", "2027-01-05"].map(
      (date) => ({ date, mood: "Calm", note: "" }),
    ),
  };
  assert.equal(challengeStatus(db, "2027-01-05").progress, 2);
  assert.equal(challengeStatus(db, "2027-01-05").expired, true);
  assert.ok(isBudget(db));
  db.challenge = { ...db.challenge, type: "save", target: 10 };
  db.goals[0].deposits = [
    { date: "2026-12-28", amount: 60 },
    { date: "2027-01-04", amount: 10 },
  ];
  assert.equal(challengeStatus(db, "2027-01-03").progress, 0);
  assert.equal(challengeStatus(db, "2027-01-04").success, true);
  db.challenge.target = -1;
  assert.ok(!isBudget(db));
});
