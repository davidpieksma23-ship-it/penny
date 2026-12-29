import { ledger, forecast } from "./data.js";
import { cents, major } from "./wallet.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hour = 3600000;
export function activeLock(db, now = Date.now()) {
  const g = db?.guardLock;
  return g && (g.cloud || g.end > now) ? g : null;
}
export function room(db, day) {
  const l = ledger(db, day.slice(0, 7), day);
  return l.used.map(
    (spent, i) =>
      cents(l.limits[i]) -
      cents(spent) -
      l.pending
        .filter((b) => (b.cat ?? 3) === i)
        .reduce((s, b) => s + cents(b.price), 0),
  );
}
export function assess(db, day, cat, amount) {
  const free = room(db, day),
    available = forecast(db, day)?.free;
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Number.isInteger(cat) ||
    cat < 0 ||
    cat >= free.length
  )
    throw Error("Choose a category and a positive payment amount.");
  const gap = Math.max(0, amount - free[cat]);
  const cashGap =
    available == null ? null : Math.max(0, amount - cents(available));
  return {
    gap,
    cashGap,
    cashAvailable: available == null ? null : cents(available),
    free,
    ok: !gap && cashGap === 0,
  };
}
export function redistribute(db, day, from, to, amount) {
  const free = room(db, day),
    m = day.slice(0, 7);
  if (
    ![from, to].every(
      (i) => Number.isInteger(i) && i >= 0 && i < free.length,
    ) ||
    from === to ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > free[from]
  )
    throw Error("Choose free money from another spending category.");
  const limits = (db.plans[m] || db.base).map(cents);
  if (limits[from] < amount) throw Error("Choose a smaller amount.");
  limits[from] -= amount;
  limits[to] += amount;
  return { plans: { ...db.plans, [m]: limits.map(major) } };
}
export function blocked(db, next, now = Date.now()) {
  const g = activeLock(db, now);
  if (!g) return false;
  const plan = (b) => b.plans[g.month] || b.base;
  return (
    !same(g, next.guardLock) ||
    !same(db.names, next.names) ||
    db.currency !== next.currency ||
    !same(plan(db), plan(next)) ||
    (next.protectedMinor || 0) < (db.protectedMinor || 0)
  );
}
export function emergency(db, reason, now = Date.now()) {
  const g = db.guardLock;
  if (
    !g ||
    typeof reason !== "string" ||
    reason.trim().length < 5 ||
    reason.length > 240
  )
    throw Error("Give a short reason for the emergency (5–240 characters).");
  return {
    guardLock: null,
    guardHistory: [
      { id: g.id, month: g.month, at: now, reason: reason.trim() },
      ...(db.guardHistory || []),
    ].slice(0, 24),
  };
}
export function guardAction(
  db,
  a,
  now = Date.now(),
  owner = "",
  id = String(now),
) {
  const g = db.guardLock;
  if (a.op === "lock") {
    if (g && g.end > now) throw Error("This plan is already locked.");
    if (!Number.isInteger(a.offset) || Math.abs(a.offset) > 840)
      throw Error("Check your time zone.");
    const local = new Date(now - a.offset * 60000),
      month = local.toISOString().slice(0, 7);
    if (
      a.month !== month ||
      !db.confirmed ||
      !(db.plans[month] || db.base).some((v) => v > 0)
    )
      throw Error("Set this month’s category limits first.");
    const end =
      Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1) +
      a.offset * 60000;
    const partner = String(a.partner || "")
      .trim()
      .toLowerCase();
    if (
      partner &&
      (!owner ||
        partner === owner.toLowerCase() ||
        partner.length > 254 ||
        !/^\S+@\S+\.\S+$/.test(partner))
    )
      throw Error(
        "Use another Penny account’s email. Both accounts must be signed in.",
      );
    const maximum = a.mode === "Maximum";
    if (maximum && !a.cool && !a.untilEnd && !partner)
      throw Error("Choose a waiting period, partner or month-end lock.");
    return {
      guardLock: {
        id,
        month,
        end,
        offset: a.offset,
        cloud: !!owner,
        partner,
        mode: maximum ? "Maximum" : "Strict",
        hours: maximum ? (a.cool ? 72 : 0) : 24,
        untilEnd: maximum && !!a.untilEnd,
        started: now,
      },
    };
  }
  if (!g || g.id !== a.id) throw Error("Refresh the commitment first.");
  if (now >= g.end) return { guardLock: null };
  if (a.op === "emergency") return emergency(db, a.reason, now);
  if (a.op === "move") {
    const day = new Date(now - g.offset * 60000).toISOString().slice(0, 10);
    if (day.slice(0, 7) !== g.month) throw Error("Check your calendar.");
    return redistribute(db, day, a.from, a.to, a.amount);
  }
  if (a.op === "expiry") throw Error("This month has not ended yet.");
  if (g.untilEnd) throw Error("This plan is locked until next month.");
  if (a.op === "request") {
    if (g.requested) throw Error("Unlock already requested.");
    return { guardLock: { ...g, requested: now } };
  }
  if (!g.requested) throw Error("Request an unlock first.");
  if (a.op === "approve" && owner && owner === g.partner)
    return { guardLock: { ...g, approved: now } };
  if (
    a.op !== "finish" ||
    now < g.requested + g.hours * hour ||
    (g.partner && !g.approved)
  )
    throw Error("Waiting for the cooldown or partner approval.");
  return { guardLock: null };
}

// Pre-payment checks have no confirmed category. Only warn if none can cover it.
export function popupPlan(db, day) {
  const available = forecast(db, day)?.free;
  return {
    day,
    currency: db.currency,
    category: Math.max(0, ...room(db, day)),
    cash: available == null ? null : Math.max(0, cents(available)),
  };
}
