import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { insufficientFunds, balance } from "./wallet.js";
import { forecast } from "./data.js";
import { isBudget } from "./cloud.js";

const help =
  "Send Spend 350 at Market for Groceries from Checking or Income 2000 from Client to Checking. Use your exact category and account names. Send LIST, SAFE, HELP or STOP.";
const equal = (a, b) =>
  typeof a === "string" &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
const digits = /^[1-9]\d{6,14}$/;
function localStamp(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ms);
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    day: p.year + "-" + p.month + "-" + p.day,
    purchaseTime: p.hour + ":" + p.minute,
  };
}
export function command(db, input, stamp, id) {
  const spend =
    /^(?:spend|spent|paid) (\d{1,9}(?:\.\d{1,2})?) (?:at (.{1,90}) for |(?:on |for )?)(.{1,60}?) from (.{1,60})$/i.exec(
      input,
    );
  const income =
    /^(?:income|received) (\d{1,9}(?:\.\d{1,2})?) from (.{1,90}) (?:to|into) (.{1,60})$/i.exec(
      input,
    );
  if (/^list$/i.test(input))
    return {
      reply:
        "Accounts · " +
        db.accounts.join(", ") +
        "\nCategories · " +
        db.names.slice(0, -1).join(", "),
    };
  if (/^safe$/i.test(input)) {
    const f = forecast(db, stamp.day);
    return {
      reply: f
        ? "Safe to spend · " +
          db.currency +
          " " +
          f.free +
          "\nDaily guide · " +
          db.currency +
          " " +
          f.perDay
        : "Complete your plan in Penny first.",
    };
  }
  const match = spend || income;
  if (!match || +match[1] <= 0) return { reply: help };
  const idx = (list, value) =>
    list.findIndex((s) => s.toLowerCase() === value.toLowerCase());
  const method = db.accounts[idx(db.accounts, match.at(-1))];
  if (!method || balance(db, method) === null)
    return {
      reply:
        "No change. Check the account and its opening balance. Send LIST for names.",
    };
  const cat = income ? -1 : idx(db.names.slice(0, -1), spend[3]);
  if (!income && cat < 0)
    return {
      reply: "No change. Unknown category. Send LIST for your categories.",
    };
  const t = {
    id,
    ...stamp,
    amount: +match[1],
    name: match[2] || db.names[cat],
    cat,
    method,
    channel: "WhatsApp",
  };
  const rows = [t, ...db.rows];
  if (insufficientFunds(db, { rows }))
    return { reply: "No change. Insufficient funds in " + method + "." };
  return {
    rows,
    reply:
      "Saved " +
      (income ? "income" : "expense") +
      " · " +
      db.currency +
      " " +
      t.amount.toFixed(2) +
      " · " +
      t.name +
      " · " +
      method,
  };
}

export function whatsapp(db, env = process.env, send = fetch) {
  const {
    WA_APP_SECRET: secret,
    WA_ACCESS_TOKEN: token,
    WA_VERIFY_TOKEN: verify,
    WA_PHONE_ID: line,
    WA_NUMBER: number,
  } = env;
  const enabled = !!(
    secret &&
    token &&
    verify &&
    line &&
    number &&
    digits.test(number) &&
    /^\d+$/.test(line)
  );
  const digest = (s) => createHmac("sha256", secret).update(s).digest("hex");
  let init;
  const ready = () =>
    (init ??= (async () => {
      await db.run(
        "CREATE TABLE IF NOT EXISTS wa_links (email TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE, phone TEXT UNIQUE, challenge TEXT, expires BIGINT, zone TEXT, since BIGINT)",
      );
      await db.run(
        "CREATE TABLE IF NOT EXISTS wa_receipts (event TEXT PRIMARY KEY,email TEXT REFERENCES users(email) ON DELETE CASCADE,expires BIGINT)",
      );
    })().catch((e) => {
      init = null;
      throw e;
    }));
  async function account(email, data) {
    if (!enabled) return { enabled: false };
    await ready();
    const now = Date.now();
    await db.run("DELETE FROM wa_links WHERE expires<=?", now);
    if (data.action === "unlink")
      await db.run("DELETE FROM wa_links WHERE email=?", email);
    const linked = await db.get(
      "SELECT phone FROM wa_links WHERE email=? AND challenge IS NULL",
      email,
    );
    if (linked || data.action !== "pair")
      return { enabled: true, number, linked: !!linked };
    const user = await db.get("SELECT budget FROM users WHERE email=?", email);
    if (!isBudget(JSON.parse(user?.budget || "null")))
      return { error: "Sync your budget before linking WhatsApp." };
    if (!digits.test(data.phone) || typeof data.zone !== "string")
      return { error: "Enter your own international number." };
    try {
      localStamp(now, data.zone);
    } catch {
      return { error: "Check your device time zone." };
    }
    const nonce = randomBytes(16).toString("hex");
    // Do not reserve a phone until its owner proves control via a signed inbound message.
    await db.run(
      "INSERT INTO wa_links(email,challenge,expires,zone,since) VALUES(?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET challenge=excluded.challenge,expires=excluded.expires,zone=excluded.zone,since=excluded.since WHERE wa_links.phone IS NULL",
      email,
      digest(data.phone + ":" + nonce),
      now + 600000,
      data.zone,
      now,
    );
    return { enabled: true, number, code: "LINK " + nonce };
  }
  async function receive(m) {
    const now = Date.now(),
      ms = Number(m.timestamp) * 1000;
    if (
      !digits.test(m.from) ||
      !m.id ||
      !Number.isFinite(ms) ||
      ms > now + 60000 ||
      ms < now - 86400000
    )
      return;
    const phone = digest(m.from);
    const text = (m.text?.body || "").trim().replace(/\s+/g, " ");
    if (/^LINK [a-f0-9]{32}$/.test(text)) {
      const challenge = digest(m.from + ":" + text.slice(5));
      if (
        await db.get(
          "SELECT 1 FROM wa_links WHERE phone=? AND expires>?",
          phone,
          now,
        )
      )
        return "This number is already linked. Send STOP to disconnect first.";
      await db.run("DELETE FROM wa_links WHERE expires<=?", now);
      const result = await db.run(
        "UPDATE wa_links SET phone=?,challenge=NULL,expires=?,since=? WHERE challenge=? AND expires>?",
        phone,
        now + 90 * 86400000,
        ms,
        challenge,
        now,
      );
      return result.changes
        ? "Penny linked for 90 days. " + help
        : "Link expired or number mismatch. Start again in Penny.";
    }
    const link = await db.get(
      "SELECT email,zone,since FROM wa_links WHERE phone=? AND expires>?",
      phone,
      now,
    );
    if (!link || ms < Number(link.since))
      return "Link your number in Penny under Account & privacy → WhatsApp.";
    if (/^stop$/i.test(text)) {
      await db.run("DELETE FROM wa_links WHERE phone=?", phone);
      return "Penny disconnected.";
    }
    const event = digest(m.id);
    await db.run("DELETE FROM wa_receipts WHERE expires<=?", now);
    for (let i = 0; i < 3; i++) {
      if (await db.get("SELECT 1 FROM wa_receipts WHERE event=?", event))
        return;
      const row = await db.get(
        "SELECT budget,revision FROM users WHERE email=?",
        link.email,
      );
      const budget = JSON.parse(row?.budget || "null");
      if (!isBudget(budget)) return "Sync your budget first.";
      const result = command(
        budget,
        text,
        localStamp(ms, link.zone),
        "wa-" + event,
      );
      if (!result.rows) return result.reply;
      const body = JSON.stringify({ ...budget, rows: result.rows });
      if (Buffer.byteLength(body) > 4000000)
        return "No change. Your budget is too large to sync.";
      try {
        await db.batch(
          [
            [
              "INSERT INTO wa_receipts(event,email,expires) VALUES(?,?,?)",
              event,
              link.email,
              now + 2 * 86400000,
            ],
            [
              "UPDATE users SET revision=revision+1,budget=?,updated=? WHERE email=? AND revision=? AND EXISTS(SELECT 1 FROM wa_links WHERE email=? AND phone=? AND expires>?)",
              body,
              Date.now(),
              link.email,
              row.revision,
              link.email,
              phone,
              Date.now(),
            ],
          ],
          null,
          true,
        );
        return result.reply;
      } catch (error) {
        if (await db.get("SELECT 1 FROM wa_receipts WHERE event=?", event))
          return;
        if (error.message !== "Concurrent write") throw error;
      }
    }
    return "No change. Budget changed during save. Please try again.";
  }
  async function webhook(raw, signature) {
    if (!enabled || !equal(signature, "sha256=" + digest(raw))) return false;
    const body = JSON.parse(raw);
    if (body.object !== "whatsapp_business_account") return false;
    await ready();
    for (const e of body.entry || [])
      for (const change of e.changes || []) {
        const value = change.value;
        if (
          change.field !== "messages" ||
          value?.metadata?.phone_number_id !== line
        )
          continue;
        for (const m of value.messages || []) {
          const answer = await receive(m);
          if (!answer) continue;
          const response = await send(
            "https://graph.facebook.com/v23.0/" + line + "/messages",
            {
              method: "POST",
              headers: {
                Authorization: "Bearer " + token,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to: m.from,
                type: "text",
                text: { body: answer.slice(0, 4000) },
              }),
              signal: AbortSignal.timeout(8000),
            },
          );
          if (!response.ok) throw Error("Message delivery failed");
        }
      }
    return true;
  }
  return {
    enabled,
    account,
    webhook,
    challenge: (q) =>
      enabled &&
      q.get("hub.mode") === "subscribe" &&
      equal(q.get("hub.verify_token"), verify)
        ? q.get("hub.challenge")
        : null,
  };
}
