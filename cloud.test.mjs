import test from "node:test";
import assert from "node:assert/strict";
import { pennyServer } from "./server.mjs";
function example() {
  return {
    name: "Test",
    email: "",
    currency: "USD",
    started: "2026-01",
    payday: 15,
    frequency: "monthly",
    names: ["A", "B", "C", "D", "E", "F"],
    accounts: ["Cash"],
    alerts: [],
    base: [1, 2, 3, 4, 5, 6],
    plans: {},
    rows: [],
    bills: [],
    goals: [],
  };
}
import { request, endpoint } from "./cloud.js";
// Never select a deployment database implicitly. These tests write disposable users.
const testDatabase = process.env.PENNY_TEST_DATABASE_URL || ":memory:";
if (
  testDatabase !== ":memory:" &&
  !/^\/penny_test[_a-z0-9]*$/.test(new URL(testDatabase).pathname)
)
  throw Error("Use a disposable database named penny_test or penny_test_*");
test("real account sessions isolate budgets, prevent stale writes and revoke on logout", async (t) => {
  const inbox = {};
  const server = pennyServer(
    testDatabase,
    null,
    (email, code) => (inbox[email] = code),
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const api = (...args) =>
    request("http://127.0.0.1:" + server.address().port, ...args);
  const a = { email: "a@example.com", password: "test phrase 123" };
  const register = async (user) => {
    await api("register", user);
    return api("verify", { email: user.email, code: inbox[user.email] });
  };
  const { token } = await register(a);
  await assert.rejects(api("login", { ...a, password: "wrong password" }), {
    status: 401,
  });
  await assert.rejects(api("register", a), { status: 409 });
  const device = await api("login", a);
  const other = await register({ ...a, email: "b@example.com" });
  const body = { budget: example(), revision: 0 };
  await assert.rejects(api("budget", body), { status: 401 });
  await assert.rejects(api("budget", { budget: {}, revision: 0 }, token), {
    status: 400,
  });
  assert.equal((await api("budget", body, token)).revision, 1);
  assert.deepEqual(
    (await api("budget", null, device.token)).budget,
    body.budget,
  );
  assert.equal((await api("budget", null, other.token)).budget, null);
  await assert.rejects(api("budget", body, device.token), { status: 409 });
  const household = (data, t = other.token) =>
    api("household", { owner: a.email, ...data }, t);
  await household({ action: "create", limit: 20000, currency: "USD" }, token);
  await assert.rejects(household({ action: "read" }), { status: 403 });
  await household({ action: "add", email: "b@example.com" }, token);
  const shared = await household({
    action: "spend",
    amount: 425,
    label: "Milk",
    day: "2026-12-13",
  });
  assert.equal(shared.entries[0].amount, 425);
  assert.equal(shared.budget, undefined);
  const purchase = {
    action: "spend",
    amount: 701,
    day: "2026-12-13",
    label: "Dinner",
  };
  await assert.rejects(
    household({
      ...purchase,
      people: ["b@example.com", "unknown@example.com"],
    }),
    { status: 400 },
  );
  const people = [a.email, "b@example.com"];
  const split = await household({ ...purchase, people });
  assert.deepEqual(split.entries[0].people, people);
  assert.equal(split.entries[1].people, null);
  await assert.rejects(household({ action: "remove", email: a.email }), {
    status: 403,
  });
  await household({ action: "remove", email: "b@example.com" }, token);
  await assert.rejects(household({ action: "read" }), { status: 403 });
  assert.deepEqual(
    (await household({ action: "read" }, token)).entries[0].people,
    people,
  );
  await api("logout", {}, token);
  await assert.rejects(api("budget", null, token), { status: 401 });
  await api("forgot", { email: a.email });
  const reset = await api("recover", {
    ...a,
    code: inbox[a.email],
    password: "new password 123",
  });
  await assert.rejects(api("budget", null, device.token), { status: 401 });
  await api("delete", { password: "new password 123" }, reset.token);
  await assert.rejects(api("budget", null, reset.token), { status: 401 });
  assert.throws(() => endpoint("http://example.com"));
});
test("Clerk sessions isolate budgets and never claim an existing email", async (t) => {
  let removed, code;
  const identities = {
    "test.one.jwt": {
      id: "issuer|one",
      subject: "one",
      email: "one@example.com",
    },
    "test.two.jwt": {
      id: "issuer|two",
      subject: "two",
      email: "two@example.com",
    },
    "test.bad.jwt": {
      id: "issuer|bad",
      subject: "bad",
      email: "old@example.com",
    },
  };
  const server = pennyServer(testDatabase, null, (_, c) => (code = c), {
    identify(token) {
      if (!identities[token]) throw Error();
      return identities[token];
    },
    remove(id) {
      removed = id;
    },
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const api = (...args) =>
    request("http://127.0.0.1:" + server.address().port, ...args);
  const email = "old@example.com",
    password = "test password phrase";
  await api("register", { email, password });
  const old = await api("verify", { email, code });
  await assert.rejects(api("budget", null, "test.bad.jwt"), { status: 409 });
  await assert.rejects(api("budget", null, "test.expired.jwt"), {
    status: 401,
  });
  await api("budget", { budget: example(), revision: 0 }, "test.one.jwt");
  assert.equal((await api("budget", null, "test.one.jwt")).revision, 1);
  for (const token of [old.token, "test.two.jwt"])
    assert.equal((await api("budget", null, token)).revision, 0);
  await assert.rejects(api("forgot", { email: "one@example.com" }), {
    status: 403,
  });
  await assert.rejects(api("delete", {}, "test.two.jwt"), { status: 400 });
  await api("delete", { confirm: true }, "test.two.jwt");
  assert.equal(removed, "two");
});

import { clerkAuth } from "./clerkAuth.js";
test("Clerk signup activates only after email verification", async () => {
  const calls = [];
  const signup = {
    isLoaded: true,
    signUp: {
      create: async () => ({ status: "missing_requirements" }),
      prepareEmailAddressVerification: async ({ strategy }) =>
        calls.push(strategy),
      attemptEmailAddressVerification: async () => ({
        status: "complete",
        createdSessionId: "verified",
      }),
    },
    setActive: async ({ session }) => calls.push(session),
  };
  const submit = clerkAuth({ isLoaded: true }, signup);
  assert.equal(
    await submit("register", "test@example.com", "synthetic"),
    "verify",
  );
  assert.deepEqual(calls, ["email_code"]);
  await submit("verify", null, null, "123456");
  assert.deepEqual(calls, ["email_code", "verified"]);
});
