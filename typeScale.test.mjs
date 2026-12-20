import test from "node:test";
import assert from "node:assert/strict";
import { compactPhone, typeSize, artScale } from "./typeScale.js";

test("display figures scale down while body text stays readable", () => {
  for (const [width, height, limit] of [
    [320, 640, 40],
    [360, 720, 40],
    [390, 844, 48],
    [430, 932, 48],
  ]) {
    const small = compactPhone(width, height);
    assert.equal(typeSize(16, small), 16);
    assert.equal(typeSize(14, small), 14);
    assert.equal(typeSize(62, small), limit);
    for (let size = 16; size <= 80; size++) {
      assert.ok(typeSize(size, small) >= typeSize(size - 1, small));
      assert.ok(typeSize(size, small) <= size);
    }
  }
});
test("printed headings and hero illustrations leave room for controls", () => {
  for (const [w, h] of [
    [320, 640],
    [360, 720],
    [390, 844],
    [430, 932],
    [640, 320],
  ]) {
    const hero = artScale("home", 147, 95, 280, w, h);
    assert.ok(hero * 95 <= h * 0.2);
    const title = artScale("budget", 135, 35, 350, w, h);
    assert.ok(title * 35 <= 59 && title * 135 <= w - 42);
    const welcome = artScale("welcome", 150, 190, 350, w, h);
    assert.ok(welcome * 190 <= h * 0.39);
  }
});

import { deletionLayout } from "./typeScale.js";
test("account deletion fits the safe area from compact portrait to landscape", () => {
  for (const [width, height] of [
    [320, 510],
    [384, 770],
    [576, 1170],
    [800, 320],
    [1024, 720],
  ]) {
    for (const scale of [1, 1.5, 2]) {
      const frame = deletionLayout(width, height, scale);
      assert.ok(frame.content <= width - 32 && frame.content <= 440);
      assert.ok(frame.artWidth <= frame.content);
      assert.ok(frame.artHeight <= height * 0.22 && frame.artHeight <= 174);
      assert.ok(frame.artHeight + 3 * frame.gap + 100 < height);
    }
  }
});
