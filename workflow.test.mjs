import { test } from "node:test";
import assert from "node:assert/strict";
import {
  example,
  ledger,
  saved,
  releaseSavings,
  occurrences,
  overdue,
} from "./data.js";
import {
  assigned,
  reserveChange,
  linkedDebts,
  insufficientFunds,
  encode,
  decode,
  balance,
} from "./wallet.js";
import { searchPenny, intent } from "./navigation.js";
import { isBudget } from "./cloud.js";
test("shared reserves migrate only on explicit assignment and cannot be spent twice", () => {
  const db = example(true),
    w = db.wallets[0],
    value = balance(db, w.name);
  assert.equal(assigned(db), 0);
  const x = { ...db, ...reserveChange(db, w.id, 1000, "Assign") };
  assert.equal(x.protectedMinor, db.protectedMinor);
  assert.equal(assigned(decode(encode(x))), 1000);
  assert.equal(releaseSavings(x, x.protectedMinor / 100), null);
  assert.ok(
    insufficientFunds(x, {
      rows: [...x.rows, { method: w.name, cat: 1, amount: value / 100 }],
    }),
  );
  assert.equal(
    reserveChange(x, w.id, 500, "Release").protectedMinor,
    x.protectedMinor - 500,
  );
  assert.equal(reserveChange(x, w.id, 2000, "Release"), null);
  assert.ok(isBudget(x));
});
test("recurring schedules keep separate payments including missed weeks", () => {
  const b = {
    id: "r",
    name: "Rent",
    price: 5,
    day: 1,
    start: "2026-12",
    frequency: "Weekly",
  };
  const db = {
    ...example(),
    confirmedFrom: "2026-12",
    bills: [b],
    rows: [
      {
        bill: b.id,
        period: "2026-12-08",
        amount: 5,
        day: "2026-12-07",
        cat: 3,
      },
    ],
  };
  assert.equal(ledger(db, "2026-12", "2026-12-20").due, 20);
  assert.deepEqual(
    overdue(db, "2027-01-01").map((t) => t.day),
    [1, 15, 22, 29],
  );
  assert.equal(
    occurrences({ ...b, frequency: "Quarterly" }, "2027-03").length,
    1,
  );
  assert.equal(occurrences({ ...b, frequency: "Annual" }, "2027-03").length, 0);
  assert.equal(occurrences({ ...b, frequency: "Once" }, "2027-01").length, 0);
  assert.equal(
    occurrences({ ...b, frequency: "Custom", interval: "10" }, "2027-01")[0]
      .day,
    10,
  );
});
test("principal excludes interest and reverses once on deletion", () => {
  const x = { debts: [{ id: "d", balance: 10000 }], rows: [] },
    rows = [{ debtId: "d", amount: 50, principalMinor: 4000 }];
  const debts = linkedDebts(x, rows);
  assert.equal(debts[0].balance, 6000);
  assert.equal(linkedDebts({ rows, debts }, rows), debts);
  assert.deepEqual(linkedDebts({ rows, debts }, []), x.debts);
});
test("goal withdrawal reduces progress without creating a purchase", () => {
  const db = example(),
    goal = {
      initial: 0,
      deposits: [
        { date: "2026-12-01", amount: 60 },
        { date: "2026-12-03", amount: 15, withdrawal: true },
      ],
    };
  assert.equal(saved(goal), 45);
  const l = ledger({ ...db, goals: [goal] }, "2026-12", "2026-12-20");
  assert.equal(l.available, l.reserve - 45);
});
test("search opens real account, bill and merchant records and routes natural language", () => {
  const db = example(true),
    find = (q) => searchPenny(db, q, "2026-12", false);
  assert.equal(find("cash")[0][1], "AccountView");
  assert.equal(find("Internet")[0][2].billId, db.bills[0].id);
  assert.equal(find("Fresh Market")[0][1], "Details");
  assert.deepEqual(intent(db, "show my Cash transactions"), [
    "Activity",
    { account: "Cash" },
  ]);
  assert.equal(find("last month's spending")[0][2].month, "2026-11");
});

test("More search keeps relocated tools reachable without duplicate destinations", () => {
  const db = example(true);
  for (const [query, route] of Object.entries({
    accounts: "Wallets",
    bills: "Bills",
    spending: "Activity",
    calendar: "Envelopes",
    "purchase simulator": "Simulation",
    "net worth": "Worth",
    "transaction detection": "Advisor",
    "cloud security": "Settings",
  })) {
    const results = searchPenny(db, query, "2026-12", false);
    assert.ok(
      results.some(([, target]) => target === route),
      query,
    );
    const keys = results.map(([, target, params]) =>
      JSON.stringify([target, params]),
    );
    assert.equal(new Set(keys).size, results.length, query);
  }
});

test("reorganized planning, reports, savings and settings tools have one searchable destination", () => {
  const db = example(true);
  for (const [term, route, option, value] of [
    ["financial planning", "PlanningHub"],
    ["scenario planner", "Timeline"],
    ["time machine", "Timeline"],
    ["reports", "Insights", "detail", true],
    ["savings automation", "Rules"],
    ["smart rules", "Rules"],
    ["wish list", "Wishes"],
    ["budget settings", "Settings", "page", "Budget"],
    ["integrations", "Settings", "page", "Integrations"],
    ["notification", "Preferences", "reminders", true],
    ["backup", "Backup"],
  ]) {
    const rows = searchPenny(db, term, "2026-12", false);
    assert.equal(
      rows.filter(
        ([, r, p]) => r === route && (!option || p?.[option] === value),
      ).length,
      1,
      term,
    );
  }
});

test("retired savings comparisons and shared budgets stay out of search", () => {
  const db = example(true);
  for (const demo of [false, true]) {
    for (const term of ["household", "family invite", "savings near you", "savings", "Kenya"]) {
      const rows = searchPenny(db, term, "2026-12", demo);
      assert.ok(!rows.some(([, route, params]) =>
        route === "Household" || (route === "Advisor" && params?.tab === "savings")
      ), term);
    }
  }
});
