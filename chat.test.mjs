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
