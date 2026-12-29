import test from "node:test";
import assert from "node:assert/strict";
import { themes, resolveTheme } from "./palettes.js";

test("Penny Original remains the default for existing, new and invalid preferences", () => {
  for (const value of [null, undefined, "system", { id: "midnight" }]) {
    const theme = resolveTheme(value);
    assert.equal(theme.id, "original");
    assert.equal(theme.canvas, "#fcf5ec");
    assert.equal(theme.accent, "#ff711f");
    assert.equal(theme.tones[0], "#ffeba1");
  }
  assert.deepEqual(themes.map((t) => t.name), [
    "Penny Original", "Apricot Cream", "Matcha Milk", "Lavender Fog", "Espresso Gold",
  ]);
  for (const t of themes) assert.equal(resolveTheme(t.id), t);
});

test("saved dark theme preferences fall back to Penny Original", () => {
  for (const id of ["midnight", "aurora", "moonflower", "sunset"]) {
    assert.equal(resolveTheme(id).id, "original");
  }
});

function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function readable(a, b) {
  const x = luminance(a),
    y = luminance(b);
  assert.ok(
    (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= 4.5,
    a + " on " + b,
  );
}
test("theme headings and amounts retain readable contrast", () => {
  for (const t of themes) {
    readable(t.heading, t.canvas);
    for (const bg of [t.paper, t.accent, ...t.tones]) readable(t.ink, bg);
  }
});
