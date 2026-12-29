import { test } from "node:test";
import assert from "node:assert/strict";
import { askOnline, cleanReply, stickerFor } from "./chat.js";
test("remove markup without losing money, bullets or multiplication", () => {
  const cleaned = cleanReply(
    "## **Your plan**\n\n* **KES 2,500** left\n- Save 5 * 20 today\n\n\n***",
  );
  assert.equal(cleaned, "Your plan\n\n• KES 2,500 left\n• Save 5 × 20 today");
  assert.equal(cleanReply(cleaned), cleaned);
});
test("only the online result can produce a chat answer", async () => {
  const auth = { base: "https://example.org", token: "token" };
  for (const q of ["Hi", "Spend 5000?", "I saved 200", "The car is 2000000"]) {
    assert.equal(
      await askOnline(
        async (base, action, body, token) => {
          assert.equal(action, "guidance");
          assert.equal(body.question, q);
          assert.equal(token, "token");
          return { answer: "**Provider reply**" };
        },
        auth,
        q,
        {},
      ),
      "Provider reply",
    );
  }
  await assert.rejects(askOnline(null, null, "Hi", {}), { status: 401 });
  await assert.rejects(
    askOnline(
      async () => {
        throw Error("offline");
      },
      auth,
      "Hi",
      {},
    ),
    /offline/,
  );
  await assert.rejects(
    askOnline(async () => ({ answer: "***" }), auth, "Hi", {}),
  );
});
test("all thirteen money stickers have triggers", () => {
  const examples = {
    audit: "Audit my bills",
    cart: "Shopping",
    deal: "Deal",
    empty: "I’m broke",
    fall: "Loss",
    fly: "Overspending",
    goal: "New car",
    grow: "Savings",
    ideas: "Advice",
    invest: "Invest",
    manage: "Budget",
    report: "Report",
    rise: "Growth",
  };
  for (const [name, question] of Object.entries(examples))
    assert.equal(stickerFor(question), name);
  assert.equal(stickerFor("Hi", "love"), null);
});

import { expenseList } from "./chat.js";
test("Ask Penny confirms Rand before counting rent and calculates a corrected remainder", () => {
  const question =
    "income 30,000 Rand 5,000 water 600 electricity 2000 subscription internet 4,000";
  const first = expenseList(question, "KES");
  assert.equal(first.unclear, true);
  assert.match(first.answer, /rent of KES 5,000/);
  assert.equal(first.amounts.expenses, 6600);
  const reply = expenseList("yes", "KES", { question, answer: first.answer });
  assert.deepEqual(reply.amounts, {
    expenses: 11600,
    income: 30000,
    remaining: 18400,
  });
});
test("Long dictation keeps unmatched amounts out of the subtotal", () => {
  const result = expenseList(
    "this is what I want you to do ".repeat(100) +
      "rent which is 5,000 but now I'm paying for 2 hours is so that then the 11,000 Kenyan shillings then um paying for whatever which is 6,600 I'm paying for electricity to thousand I'm playing for for that 4,000 I'm also paying for food which is 4,000 I'm paying for for money for fun which is 2000",
    "KES",
    { question: "income 30,000 Rand 5,000" },
  );
  assert.match(result.answer, /11,000, 6,600, 4,000/);
  assert.match(result.answer, /Earlier you mentioned income of 30,000/);
  assert.equal(result.amounts.expenses, 11000);
  assert.equal(result.amounts.remaining, undefined);
  assert.equal(expenseList("rent 5000 food 3000 weekly", "KES"), undefined);
});
