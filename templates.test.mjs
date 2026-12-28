import test from "node:test";
import assert from "node:assert/strict";
import { example, ledger, forecast } from "./data.js";
import { cashWeek } from "./depthLogic.js";
import { templateContext, distribute, applyTemplate } from "./templatePlan.js";
import { parsePlans, research } from "./templateResearch.mjs";
import { pennyServer, createCoach } from "./server.mjs";
import { request, isBudget } from "./cloud.js";
import { encode, decode } from "./wallet.js";
const m = "2026-12",
  today = m + "-15",
  percent = [20, 10, 10, 10, 30, 20];
const plans = [
  {
    name: "50/30/20",
    why: "Balance needs and wants.",
    percent,
    groups: ["Needs", "Needs", "Needs", "Needs", "Wants", "Savings"],
  },
  {
    name: "Save more",
    why: "Cut back on fun.",
    percent: [20, 10, 10, 10, 10, 40],
  },
];
test("model suggestions must be distinct, complete and total 100", () => {
  assert.deepEqual(distribute(101, percent), [20, 10, 10, 10, 31, 20]);
  for (const bad of [[-1, 101], [50], [1.2, 98.8]])
    assert.equal(distribute(100, bad), null);
  assert.equal(
    parsePlans(
      JSON.stringify({
        plans: [
          ...plans,
          ...plans,
          { ...plans[0], percent: [80, 0, 0, 0, 0, 5] },
        ],
      }),
      6,
    ).length,
    2,
  );
});
test("both plan types survive sync without moving money, stale and unbalanced edits fail", () => {
  const db = { ...example(), frequency: "No fixed income" };
  for (const weekly of [false, true]) {
    const ctx = templateContext(db, today, m, weekly);
    const fields = ["210", "90", "100", "100", "300", "200"];
    const patch = applyTemplate(db, today, m, ctx, "1000", fields);
    assert.ok(patch);
    const next = decode(encode({ ...db, ...patch }));
    assert.ok(isBudget(next));
    assert.deepEqual(next.rows, db.rows);
    assert.deepEqual(forecast(next, today), forecast(db, today));
    if (weekly) {
      assert.deepEqual(
        cashWeek(next, today).amounts,
        [21000, 9000, 10000, 10000, 30000],
      );
      assert.equal(next.weekPlan.savingMinor, 20000);
    } else {
      assert.deepEqual(ledger(next, m, today).limits, fields.map(Number));
      assert.deepEqual(next.base, db.base);
    }
    assert.equal(applyTemplate(next, today, m, ctx, "1000", fields), null);
    assert.equal(applyTemplate(db, today, m, ctx, "990", fields), null);
  }
});
test("public searches use generic terms only", async () => {
  const sources = await research(
    { goal: "I am Lonny. My budget is KES 34221" },
    async (url) => {
      assert.doesNotMatch(url, /Lonny|34221|KES/);
      return new Response(
        "<p>Consider your latest income before planning your budget.</p>",
      );
    },
  );
  assert.equal(sources.length, 3);
});
test("template generation authenticates, researches, uses existing AI and returns verified options", async (t) => {
  let code;
  const coach = createCoach({ XKIRO_API_KEY: "dummy" }, async (url, opts) => {
    const body = JSON.parse(opts.body);
    assert.match(body.messages[0].content, /personal budgets/);
    assert.match(body.messages[1].content, /sample research/);
    return Response.json({
      choices: [
        {
          message: { content: JSON.stringify({ plans }) },
          finish_reason: "stop",
        },
      ],
    });
  });
  const server = pennyServer(
    ":memory:",
    null,
    (_, c) => (code = c),
    coach,
    null,
    null,
    null,
    async () => [
      { title: "Guide", url: "https://consumer.gov", text: "sample research" },
    ],
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const api = (...args) =>
    request("http://127.0.0.1:" + server.address().port, ...args);
  const body = {
    ...templateContext(example(), today, m, false),
    amount: 1000,
    goal: "50/30/20",
  };
  await assert.rejects(api("templates", body), { status: 401 });
  const user = { email: "test@example.com", password: "test password 123" };
  await api("register", user);
  const { token } = await api("verify", { email: user.email, code });
  const result = await api("templates", body, token);
  assert.equal(result.plans.length, 2);
  assert.equal(result.sources[0].title, "Guide");
});
test("reject a mislabeled ratio even when the percentages sum to 100", () => {
  const wrong = { ...plans[0], percent: [20, 10, 10, 10, 20, 30] };
  assert.deepEqual(parsePlans(JSON.stringify({ plans: [wrong] }), 6), []);
});
