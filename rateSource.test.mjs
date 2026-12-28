import test from "node:test";
import assert from "node:assert/strict";
import { publicPage, verifyRate } from "./rateSource.mjs";
test("Only public rate pages without credentials or query tokens", () => {
  for (const url of [
    "http://example.com",
    "https://127.0.0.1",
    "https://user@example.com",
    "https://example.com/?secret=1",
    "https://example.com:9999",
  ])
    assert.throws(() => publicPage(url));
  assert.equal(publicPage("https://example.com/rates").pathname, "/rates");
});
test("Annual rates require exact, unambiguous supporting text", () => {
  const quote = "Savings earn 4.00% per annum";
  const read = (q, n = 4, page = q) =>
    verifyRate(JSON.stringify({ percent: n, quote: q }), page);
  assert.equal(read(quote).percent, 4);
  for (const q of [
    "4% monthly",
    "up to 4% per annum",
    "4% or 5% annually",
    "loan at 4% annually",
  ])
    assert.throws(() => read(q));
  assert.throws(() => read(quote, 1));
  assert.throws(() => read(quote, 4, "No interest"));
});
