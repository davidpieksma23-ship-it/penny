import { placeCategory } from "./placeCategory.js";
import { services, serviceKey } from "./mobileServices.js";
import { balance, cents, insufficientFunds, reconcile } from "./wallet.js";
import { valid, iso } from "./data.js";
import { receiptProposal } from "./receiptLogic.js";

export function setupMobile(
  db,
  device,
  accounts,
  values,
  category,
  now = Date.now(),
  keys = ["mpesa", "ziidi"],
) {
  if (!device || db.currency !== "KES" || !db.confirmed)
    return { error: "Confirm your KES accounts first." };
  if (
    !Number.isInteger(category) ||
    category < 0 ||
    category >= db.names.length - 1
  )
    return { error: "Choose a category for automatic expenses." };
  if (
    keys[0] !== "mpesa" ||
    keys.length !== accounts.length ||
    new Set(keys).size !== keys.length ||
    keys.some((k) => !Object.keys(services).includes(k)) ||
    new Set(accounts).size !== accounts.length
  )
    return { error: "Choose a different account for each service." };
  let wallets = db.wallets;
  const ids = [];
  for (const [index, name] of accounts.entries()) {
    const old = wallets.find((w) => w.name === name);
    if (old?.archived || (!old && name !== services[keys[index]]))
      return { error: "Choose an active account." };
    if (!valid(values[index], true))
      return { error: "Enter each current balance, including zero." };
    if (cents(+values[index]) < (old?.held || 0))
      return { error: name + " has more protected savings than its balance." };
    wallets = reconcile(
      { ...db, wallets },
      name,
      +values[index],
      old?.spendable ?? index === 0,
      old?.kind ?? (index ? "Savings" : "Mobile money"),
    );
    ids.push(wallets.at(-1).id);
  }
  return {
    change: {
      wallets,
      accounts: [...new Set([...db.accounts, ...accounts])],
      mobileLedger: {
        device,
        ...Object.fromEntries(keys.map((key, i) => [key, ids[i]])),
        category,
        since: now,
      },
    },
  };
}
export function checkReceipt(db, item, device, now = Date.now()) {
  const plan = db.mobileLedger;
  if (
    !plan ||
    !device ||
    plan.device !== device ||
    db.currency !== "KES" ||
    !db.confirmed
  )
    return {};
  const wallet = (id) => db.wallets.find((w) => w.id === id && !w.archived);
  const move = ["withdraw", "invest"].includes(item.kind);
  const key = serviceKey(item.provider);
  if (move && (!key || key === "mpesa")) return {};
  const cash = wallet(plan.mpesa),
    fund = move && plan[key] ? wallet(plan[key]) : null;
  if (!cash || (move && (!fund || cash === fund)))
    return { reason: "Check your linked accounts in Transaction alerts." };
  if (item.conflict)
    return { reason: "The messages disagree. Check the original receipt." };
  if (
    !item.direct ||
    !item.link ||
    item.edited ||
    item.currency !== "KES" ||
    !Number.isFinite(item.time) ||
    !(
      item.receivedAt > plan.since &&
      item.delivery >= plan.since &&
      item.time >= Math.floor(plan.since / 60000) * 60000 &&
      item.time <= now + 60000
    )
  )
    return {};
  if (
    (item.pinState === "locating" && now - item.pinUpdated < 10000) ||
    now - item.receivedAt < 2500
  )
    return {};
  if (
    db.rows.some(
      (r) =>
        r.receiptTime > item.time &&
        (r.method === cash.name ||
          r.to === cash.name ||
          (fund && (r.method === fund.name || r.to === fund.name))),
    )
  )
    return {
      reason:
        "A newer receipt is already recorded. Check Activity before adding this one.",
    };
  if (
    !move &&
    (item.savingsBalance != null ||
      item.provider !== "M-PESA" ||
      !["income", "expense"].includes(item.kind) ||
      item.channel === "Pochi la Biashara")
  )
    return {};
  const reports = [
    [cash, item.mpesaBalance],
    [fund, item.savingsBalance],
  ].filter(([, v]) => v != null);
  if (!reports.length || (!move && item.mpesaBalance == null))
    return {
      reason:
        "The message has no matching account balance. Review the entry manually.",
    };
  if (db.rows.some((r) => r.sourceId === item.id || r.link === item.link))
    return {};
  const place = placeCategory(db, item, now);
  if (place?.reason) return place;
  const proposed = receiptProposal(
    db,
    iso(new Date(now)),
    item,
    cash.name,
    place?.category ?? plan.category,
    "",
  );
  if (!proposed.change) return {};
  const next = { ...db, ...proposed.change };
  for (const [w, reported] of reports) {
    if (
      !Number.isFinite(reported) ||
      reported < 0 ||
      !Number.isSafeInteger(cents(reported))
    )
      return {};
    const delta = balance(next, w.name) - cents(reported);
    if (delta)
      return {
        reason:
          w.name +
          " would be KES " +
          (Math.abs(delta) / 100).toFixed(2) +
          (delta > 0 ? " above" : " below") +
          " the receipt balance. Check fees or missing entries.",
      };
  }
  if (insufficientFunds(db, proposed.change))
    return { reason: "This payment would use unavailable or protected money." };
  const entry = next.rows[0];
  if (
    db.rows.some(
      (r) =>
        !r.sourceId &&
        !r.feeFor &&
        r.day === entry.day &&
        r.method === entry.method &&
        r.to === entry.to &&
        cents(r.amount) === cents(entry.amount) &&
        (r.cat === -1) === (entry.cat === -1),
    )
  )
    return { reason: "A similar manual entry exists. Check Activity first." };
  entry.automatic = true;
  return { change: proposed.change };
}
export function processInbox(db, state, now = Date.now()) {
  if (
    !state?.enabled ||
    !db.mobileLedger ||
    state.device !== db.mobileLedger.device
  )
    return null;
  let current = db;
  const pending = JSON.parse(state.queue).sort(
    (a, b) => a.time - b.time || a.receivedAt - b.receivedAt,
  );
  for (const draft of pending) {
    if (draft.smartPlace && (!state.smartPlaces || db.autoPins === false))
      continue;
    const result = checkReceipt(current, draft, state.device, now);
    if (result.change) current = { ...current, ...result.change };
  }
  return current === db ? null : { rows: current.rows };
}
