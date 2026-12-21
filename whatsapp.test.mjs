import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { database } from "./database.mjs";
import { whatsapp } from "./whatsapp.mjs";
import { example } from "./data.js";
import { capturePoint, stampNew } from "./purchaseCapture.js";
test("current payments stamp time including income without changing existing or historical rows", () => {
  const t = { id: "a", cat: 1, day: "2026-02-02" };
  const { rows, ids } = stampNew(
    [t],
    [
      t,
      { ...t, id: "b" },
      { ...t, id: "c", cat: -1 },
      { ...t, id: "d", day: "2026-01-01" },
    ],
    new Date(2026, 1, 2, 9, 2),
  );
  assert.deepEqual([...ids], ["b", "c"]);
  assert.deepEqual(
    rows.map((r) => r.purchaseTime),
    [undefined, "09:02", "09:02", undefined],
  );
});
test("no offline, stale or denied pin and no location calls offline", async () => {
  let calls = 0;
  const location = {
    Accuracy: { High: 4 },
    getForegroundPermissionsAsync: async () => ({ granted: true }),
    hasServicesEnabledAsync: async () => true,
    getCurrentPositionAsync: async () => {
      calls++;
      return {
        coords: { latitude: -1.29212, longitude: 36.8 },
        timestamp: Date.now(),
      };
    },
  };
  const net = (connected) => ({
    getNetworkStateAsync: async () => ({
      isConnected: connected,
      isInternetReachable: connected,
    }),
  });
  assert.equal(await capturePoint(net(false), location), null);
  assert.equal(calls, 0);
  assert.deepEqual(await capturePoint(net(true), location), [-1.2921, 36.8]);
  assert.equal(
    await capturePoint(net(true), {
      ...location,
      getForegroundPermissionsAsync: async () => ({ granted: false }),
    }),
    null,
  );
  assert.equal(
    await capturePoint(net(true), {
      ...location,
      getCurrentPositionAsync: async () => ({ timestamp: 1 }),
    }),
    null,
  );
});
test("signed WhatsApp pairing, account binding, direct recording, replay protection and revocation", async (t) => {
  const db = database(":memory:");
  t.after(() => db.close());
  const budget = {
    ...example(),
    accounts: ["Checking"],
    wallets: [
      {
        name: "Checking",
        id: "w",
        kind: "Bank",
        opening: 50000,
        spendable: true,
      },
    ],
    rows: [],
  };
  const email = "person@example.org";
  await db.run(
    "INSERT INTO users(email,budget) VALUES(?,?)",
    email,
    JSON.stringify(budget),
  );
  const phone = "254712345678",
    env = {
      WA_APP_SECRET: "test",
      WA_ACCESS_TOKEN: "test",
      WA_VERIFY_TOKEN: "check",
      WA_PHONE_ID: "123",
      WA_NUMBER: "254711111111",
    };
  const replies = [];
  const wa = whatsapp(db, env, async (url, o) => {
    replies.push(JSON.parse(o.body).text.body);
    return { ok: true };
  });
  const pair = await wa.account(email, {
    action: "pair",
    zone: "Africa/Nairobi",
    phone,
  });
  assert.ok(pair.code, pair.error);
  assert.equal(
    wa.challenge(
      new URLSearchParams(
        "hub.mode=subscribe&hub.verify_token=check&hub.challenge=xyz",
      ),
    ),
    "xyz",
  );
  async function send(body, id, from = phone, invalid = false) {
    const raw = Buffer.from(
      JSON.stringify({
        object: "whatsapp_business_account",
        entry: [
          {
            changes: [
              {
                field: "messages",
                value: {
                  metadata: { phone_number_id: "123" },
                  messages: [
                    {
                      from,
                      id,
                      timestamp: Math.floor(Date.now() / 1000),
                      text: { body },
                    },
                  ],
                },
              },
            ],
          },
        ],
      }),
    );
    return wa.webhook(
      raw,
      invalid
        ? "invalid"
        : "sha256=" + createHmac("sha256", "test").update(raw).digest("hex"),
    );
  }
  assert.equal(await send(pair.code, "1", phone, true), false);
  await send(pair.code, "2", "254700000001");
  assert.equal((await wa.account(email, {})).linked, false);
  await send(pair.code, "3");
  assert.equal((await wa.account(email, {})).linked, true);
  const spend = "Spend 350 at Market for Groceries from Checking";
  await Promise.all([send(spend, "4"), send(spend, "4")]);
  await send(spend, "5");
  assert.match(replies.at(-1), /Insufficient/);
  await send("Income 2000 from Client to Checking", "6");
  await send("STOP", "7");
  await send(spend, "8");
  const result = await db.get(
    "SELECT revision,budget FROM users WHERE email=?",
    email,
  );
  assert.equal(result.revision, 2);
  const rows = JSON.parse(result.budget).rows;
  assert.deepEqual(
    rows.map((r) => r.name),
    ["Client", "Market"],
  );
  assert.match(rows[1].purchaseTime, /^\d\d:\d\d$/);
  assert.equal((await wa.account(email, {})).linked, false);
  await db.run("DELETE FROM users WHERE email=?", email);
  assert.equal((await db.all("SELECT * FROM wa_receipts")).length, 0);
});
