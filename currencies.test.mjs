import test from "node:test";
import assert from "node:assert/strict";
import { currencies, findCurrencies } from "./currencies.js";

test("global currency directory preserves selection indices through filtering", () => {
  assert.ok(currencies.length > 150);
  assert.equal(new Set(currencies).size, currencies.length);
  for (const code of currencies) {
    const first = findCurrencies(code.toLowerCase())[0];
    assert.equal(first.code, code);
    assert.equal(currencies[first.index], code);
  }
  assert.equal(findCurrencies("", currencies.indexOf("KES"))[0].code, "KES");
});
test("currency search includes shared currencies, accents and names", () => {
  for (const [q, code] of [["Kenya","KES"],["Japan","JPY"],["Curacao","XCG"],["Germany","EUR"],["Côte d’Ivoire","XOF"],["Zimbabwe","ZWG"],["baht","THB"]])
    assert.ok(findCurrencies(q).some(row=>row.code===code), q);
  assert.deepEqual(findCurrencies("no-such-currency"), []);
});
