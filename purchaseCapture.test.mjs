import test from "node:test";
import assert from "node:assert/strict";
import { capturePoint, stampNew, attachPoint } from "./purchaseCapture.js";
const net = { getNetworkStateAsync: async () => ({ isConnected: true }) };
const fix = (accuracy = 10) => ({
  timestamp: Date.now(),
  coords: { latitude: -1.29123, longitude: 36.81234, accuracy },
});
const loc = {
  Accuracy: { High: 5, Balanced: 3 },
  getForegroundPermissionsAsync: async () => ({ granted: true }),
  hasServicesEnabledAsync: async () => true,
};
test("fresh accurate cached fix avoids GPS wait", async () => {
  assert.deepEqual(
    await capturePoint(net, {
      ...loc,
      getLastKnownPositionAsync: async () => fix(),
    }),
    [-1.2912, 36.8123],
  );
});
test("ignore inaccurate cache and recover when high accuracy provider fails", async () => {
  assert.deepEqual(
    await capturePoint(net, {
      ...loc,
      getLastKnownPositionAsync: async () => fix(800),
      getCurrentPositionAsync: async ({ accuracy }) => {
        if (accuracy === 5) throw Error();
        return fix();
      },
    }),
    [-1.2912, 36.8123],
  );
  assert.equal(
    await capturePoint(net, {
      ...loc,
      getCurrentPositionAsync: async () => fix(800),
    }),
    null,
  );
});
test("a transfer can receive a late pin after sync but manual changes win", () => {
  const { rows, ids } = stampNew(
    [],
    [{ id: "m", cat: -2, day: "2026-12-02" }],
    new Date(2026, 11, 2),
  );
  assert.ok(ids.has("m"));
  const targets = new Map([["m", rows[0]]]);
  assert.deepEqual(
    attachPoint([{ ...rows[0] }], targets, [1, 2]).rows[0].purchasePin,
    [1, 2],
  );
  for (const patch of [
    { purchasePin: null },
    { purchasePin: [2, 3] },
    { day: "2025-12-02" },
  ])
    assert.equal(
      attachPoint([{ ...rows[0], ...patch }], targets, [1, 2]),
      null,
    );
});
