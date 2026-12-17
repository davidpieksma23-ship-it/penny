import test from "node:test";
import assert from "node:assert/strict";
import { interpret, reactionReply } from "./reactions.js";
const check = (text, previous, goal) => interpret(text, previous, "KES", goal);
const answer = (intent, mode) =>
  reactionReply(
    intent,
    2500,
    2500 - (intent.price || 0),
    100,
    15,
    (n) => "KES " + n,
    "KES",
    mode,
  );
test("clothing shortfall is firm in every personality and never invents spending room", () => {
  for (const tone of ["Direct", "Warm", "Playful"]) {
    const response = answer(check("Can I buy a clothes worth 5000"), tone);
    assert.equal(response.mood, "stop");
    assert.match(response.text, /KES 2500 short/);
  }
  assert.equal(answer(check("Can I spend KES 2,500?")).mood, "pause");
  assert.equal(answer(check("Can I spend 100?")).mood, "check");
});
test("car follow-up keeps year-end context without assuming daily saving capacity", () => {
  const prev = "How about a car by the end of the year";
  const intent = check("The car is 2000000", prev);
  assert.equal(intent.price, 2000000);
  assert.match(answer(intent).text, /year-end/);
  assert.equal(answer(check("The car is 2 million", prev)).mood, "plan");
  const progress = answer(
    check("I’ve saved 100,000", "The car is 2000000", {
      price: intent.price,
      currency: "KES",
    }),
  );
  assert.equal(progress.mood, "win");
  assert.match(progress.text, /1900000 to go/);
  assert.equal(
    answer(check("Can I buy the car today for 2m?", prev)).mood,
    "stop",
  );
});
test("avoid false affordability checks", () => {
  for (const text of [
    "I already spent 5000",
    "I saved 5000",
    "Can I buy it in 2 months?",
    "Can I spend 250 or 500?",
    "Can I buy in 2027?",
    "Can I spend 20%?",
  ])
    assert.notEqual(check(text).mood, "check", text);
  assert.equal(check("Can I buy it for USD 10?").mood, "currency");
  assert.equal(check("Can I spend 5k?").price, 5000);
});
test("protect essentials and respond to the emotion", () => {
  assert.equal(answer(check("Should I bet my rent money?")).mood, "stop");
  assert.equal(answer(check("Borrow for a luxury holiday?")).mood, "stop");
  assert.equal(check("I paid off my debt").mood, "win");
  assert.equal(check("Hi Penny").mood, "love");
  assert.equal(check("I’m stressed").mood, "care");
});

test("estimate car timeline from the stated monthly amount, never the daily guide", () => {
  const goal = { remaining: 1900000, currency: "KES" };
  assert.match(
    answer(check("50,000 a month", "", goal)).text,
    /38 monthly deposits/,
  );
  assert.notEqual(check("I can spend 5000", "", goal).mood, "timeline");
});
