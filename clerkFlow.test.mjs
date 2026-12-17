import test from "node:test";
import assert from "node:assert/strict";
import { clerkFlow } from "./clerkFlow.js";
const email = "test@example.com";
function setup(signIn = {}, signUp = {}) {
  const sessions = [];
  const adapter = {
    isLoaded: true,
    setActive: ({ session }) => sessions.push(session),
  };
  return {
    ...clerkFlow({ ...adapter, signIn }, { ...adapter, signUp }),
    sessions,
  };
}
test("registration and resend wait for a verified Clerk session", async () => {
  const codes = [];
  const f = setup(
    {},
    {
      create: () => ({ status: "missing_requirements" }),
      prepareEmailAddressVerification: ({ strategy }) => codes.push(strategy),
      attemptEmailAddressVerification: ({ code }) =>
        code === "123456"
          ? { status: "complete", createdSessionId: "verified" }
          : { status: "missing_requirements" },
    },
  );
  assert.equal(await f.submit("register", email, "example"), "verify");
  await f.resend("verify", email);
  assert.deepEqual(codes, ["email_code", "email_code"]);
  await assert.rejects(f.submit("verify", email, "", "000000"));
  assert.deepEqual(f.sessions, []);
  await f.submit("verify", email, "", "123456");
  assert.deepEqual(f.sessions, ["verified"]);
});
test("sign in never activates a session before the required second factor", async () => {
  const f = setup({
    create: () => ({
      status: "needs_second_factor",
      supportedSecondFactors: [{ strategy: "email_code" }],
    }),
    prepareSecondFactor: () => {},
    attemptSecondFactor: () => ({
      status: "complete",
      createdSessionId: "second",
    }),
  });
  assert.equal(await f.submit("login", email, "example"), "second");
  assert.equal(f.sessions.length, 0);
  await f.submit("second", email, "", "123456");
  assert.deepEqual(f.sessions, ["second"]);
});
test("password recovery retries a rejected new password without reusing the consumed code", async () => {
  let attempts = 0;
  const signIn = {
    create: ({ strategy }) =>
      assert.equal(strategy, "reset_password_email_code"),
    attemptFirstFactor: () => {
      attempts++;
      signIn.status = "needs_new_password";
      return signIn;
    },
    resetPassword: ({ password, signOutOfOtherSessions }) => {
      assert.equal(signOutOfOtherSessions, true);
      if (!password) throw Error("retry");
      return { status: "complete", createdSessionId: "reset" };
    },
  };
  const f = setup(signIn);
  assert.equal(await f.submit("forgot", email), "recover");
  await assert.rejects(f.submit("recover", email, "", "123456"), /retry/);
  await f.submit("recover", email, "replacement", "123456");
  assert.equal(attempts, 1);
  assert.deepEqual(f.sessions, ["reset"]);
});
test("missing session identifiers fail closed", async () => {
  const f = setup({ create: () => ({ status: "complete" }) });
  await assert.rejects(f.submit("login", email, "example"));
  assert.deepEqual(f.sessions, []);
});

import { socialLogin } from "./clerkFlow.js";
test("social login activates only a completed session", async () => {
  for (const strategy of ["oauth_google", "oauth_apple"]) {
    let active;
    const redirectUrl = "com.paytin.budget://sso-callback";
    assert.equal(
      await socialLogin(
        async (options) => {
          assert.deepEqual(options, { strategy, redirectUrl });
          return {
            createdSessionId: "session",
            setActive: (value) => (active = value),
          };
        },
        strategy,
        redirectUrl,
      ),
      true,
    );
    assert.deepEqual(active, { session: "session" });
    assert.equal(
      await socialLogin(
        async () => ({ authSessionResult: { type: "cancel" } }),
        strategy,
        redirectUrl,
      ),
      false,
    );
    await assert.rejects(socialLogin(async () => ({}), strategy, redirectUrl));
  }
});
