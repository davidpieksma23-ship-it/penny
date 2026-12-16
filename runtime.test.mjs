import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

test("React matches the installed Android production renderer", () => {
  const renderer = readFileSync(
    "node_modules/react-native/Libraries/Renderer/implementations/ReactNativeRenderer-prod.js",
    "utf8",
  );
  const expected = renderer.match(/react-native-renderer: +([\d.]+)/)?.[1];
  assert.ok(expected, "Could not determine renderer version");
  assert.equal(require("react").version, expected);
  assert.equal(require("react-dom").version, expected);
});
