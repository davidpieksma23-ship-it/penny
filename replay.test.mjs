import test from "node:test";
import assert from "node:assert/strict";
import {
  stops,
  categoryTotals,
  validPin,
  project,
  receipt,
  whatsappURL,
} from "./replayLogic.js";
test("replay orders known times and counts each signed refund once", () => {
  const day = "2026-12-01";
  const rows = stops(
    [
      { day, amount: -1.1, cat: 0 },
      { day, amount: 3.2, cat: 0, purchaseTime: "13:00" },
      { day, amount: 1, cat: 1, purchaseTime: "08:20" },
      { day, amount: 500, cat: -1 },
      { day: "2026-12-02", amount: 45, cat: 0 },
    ],
    day,
  );
  assert.deepEqual(
    rows.map((r) => r.total),
    [1, 4.2, 3.1],
  );
  assert.deepEqual(
    categoryTotals(rows, ["Food", "Travel"]).map((c) => c.amount),
    [2.1, 1],
  );
});
test("map fits points, rejects invalid locations and handles repeated stops", () => {
  assert.equal(validPin([93, 23]), false);
  for (const pins of [
    [
      [0, 0],
      [0, 0],
    ],
    [
      [-1.292, 36.82],
      [-1.3, 36.85],
    ],
  ]) {
    const { points, tiles } = project(pins, 330, 238);
    assert.ok(points.every(([x, y]) => x > 0 && x < 330 && y > 0 && y < 238));
    assert.ok(tiles.length > 0 && tiles.length < 10);
  }
});
test("WhatsApp draft only contains reviewed fields and validates the destination", () => {
  const msg = receipt(
    {
      day: "2026-12-01",
      name: "A & B",
      amount: 23,
      note: "secret",
      purchasePin: [1, 2],
    },
    String,
    "Travel",
  );
  assert.equal(msg, "Penny · 2026-12-01\nA & B\nTravel · 23");
  assert.equal(whatsappURL("123", msg), null);
  assert.equal(
    whatsappURL("+254 712345678", msg),
    "https://wa.me/254712345678?text=" + encodeURIComponent(msg),
  );
});
import { routeFrames } from "./replayLogic.js";
test("one projected map serves all stops and missing pins never create destinations", () => {
  const a = { purchasePin: [-1.28, 36.81] },
    b = { purchasePin: [-1.31, 36.88] };
  const route = routeFrames([{}, a, {}, b, b], 340, 330);
  assert.equal(route.points.length, 3);
  assert.deepEqual(route.frames[2], { ...route.frames[1], known: false });
  assert.deepEqual(route.frames[3], route.frames[4]);
  assert.notEqual(route.frames[1].panX, route.frames[3].panX);
  for (const f of route.frames) {
    assert.ok(f.x + f.panX >= 0 && f.x + f.panX <= 340);
    assert.ok(f.y + f.panY >= 0 && f.y + f.panY <= 330);
  }
  assert.equal(routeFrames([{}], 340, 330), null);
});
