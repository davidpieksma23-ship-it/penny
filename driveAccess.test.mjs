import test from "node:test";
import assert from "node:assert/strict";
import { driveScope, driveToken, authorizeDrive } from "./driveAccess.js";
import { driveBackup } from "./providers.mjs";

test("Drive uses only the exact linked Google grant, including when multiple tokens exist", () => {
  const a = { token: "A", externalAccountId: "a", scopes: [driveScope] };
  const b = { ...a, token: "B", externalAccountId: "b" };
  assert.equal(driveToken([a, b], "b"), "B");
  assert.equal(driveToken([a, b], "c"), null);
  assert.equal(driveToken([a, b], undefined), null);
  assert.equal(driveToken([{ ...a, scopes: ["email"] }], "a"), null);
  assert.equal(
    driveToken([{ ...a, expiresAt: Date.now() - 10000 }], "a"),
    null,
  );
});
test("Google renewal checks the callback and reloads the verified external account", async () => {
  const redirect = "com.paytin.budget://sso-callback";
  const google = {
    id: "a",
    provider: "google",
    reauthorize: async (options) => {
      assert.deepEqual(options.additionalScopes, [driveScope]);
      assert.equal(options.redirectUrl, redirect);
      return {
        id: "a",
        verification: {
          externalVerificationRedirectURL: "https://example.org",
        },
      };
    },
  };
  const user = {
    externalAccounts: [google],
    reload: async () => ({
      externalAccounts: [{ ...google, verification: { status: "verified" } }],
    }),
  };
  assert.equal(
    await authorizeDrive(user, redirect, async () => ({ type: "cancel" })),
    null,
  );
  assert.equal(
    await authorizeDrive(user, redirect, async () => ({ type: "success" })),
    "a",
  );
  await assert.rejects(
    authorizeDrive(
      { ...user, reload: async () => ({ externalAccounts: [] }) },
      redirect,
      async () => ({ type: "success" }),
    ),
  );
});
test("Drive API disabled is distinct from a missing account", async () => {
  await assert.rejects(
    driveBackup("private", "abc", { action: "check" }, async () =>
      Response.json(
        { error: { details: [{ reason: "SERVICE_DISABLED" }] } },
        { status: 403 },
      ),
    ),
    { status: 403, disabled: true },
  );
});
