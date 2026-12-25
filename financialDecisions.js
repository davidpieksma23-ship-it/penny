import { sum, forecast, ledger, shift, stamp, round } from "./data.js";
import { cents, major, totals, reserveChange } from "./wallet.js";
import { later } from "./projections.js";

// Never apply an estimate to the ledger.
export function stress(db, today, delay, monthly) {
  const f = forecast(db, today);
  if (!f || monthly <= 0) return null;
  const end = later(f.next.day, delay);
  const obligations = new Map(f.bills.map((b) => [b.id + b.date, b]));
  for (let m = today.slice(0, 7); m <= end.slice(0, 7); m = shift(m, 1)) {
    for (const b of ledger(db, m, today).pending) {
      const date = stamp(m, b.day);
      if (date < end) obligations.set(b.id + date, b);
    }
  }
  const committed = sum([...obligations.values()].map((b) => b.price));
  const left = cents(f.balances) - cents(f.protected) - cents(committed);
  return {
    end,
    committed,
    days: Math.max(0, Math.floor((left * 30) / cents(monthly))),
    gap: major(
      Math.max(0, Math.ceil((cents(monthly) * (delay + f.count)) / 30) - left),
    ),
  };
}
export function recovery(db, m, today) {
  const l = ledger(db, m, today),
    room = l.used.map((v, i) => ({ i, room: cents(l.limits[i]) - cents(v) }));
  const need = room.sort((a, b) => a.room - b.room)[0];
  if (!need || need.room >= 0) return null;
  // No borrowing from protected categories, savings, rollover or scheduled bills.
  const base = db.plans[m] || db.base;
  const source = room.find((r) => r.i === 4 && r.room > 0 && base[r.i] > 0);
  if (!source) return { to: need.i, over: major(-need.room) };
  const amount = Math.min(source.room, -need.room, cents(base[source.i]));
  const limits = [...base];
  limits[source.i] = major(cents(limits[source.i]) - amount);
  limits[need.i] = major(cents(limits[need.i]) + amount);
  return {
    from: source.i,
    to: need.i,
    over: major(-need.room),
    amount: major(amount),
    limits,
  };
}
export function funding(db, m, today, percent) {
  const l = ledger(db, m, today);
  const income = l.rows.filter(
    (t) => t.day <= today && t.cat === -1 && !t.to && !t.refund,
  );
  const received = sum(income.map((t) => t.amount));
  const already = sum(
    income.map((t) =>
      major(Math.min(cents(t.amount), db.allocations?.[t.id]?.total || 0)),
    ),
  );
  const left = cents(received) - cents(already);
  const target = Math.round((left * percent) / 100);
  const bills = Math.min(left - target, cents(l.due));
  return {
    received,
    already,
    left: major(left),
    savings: major(target),
    bills: major(bills),
    other: major(left - target - bills),
    income,
  };
}
export function approveFunding(db, proposal) {
  const allocations = { ...db.allocations };
  let goal = cents(proposal.savings),
    bills = cents(proposal.bills);
  for (const t of proposal.income) {
    const prev = allocations[t.id] || { total: 0, savings: 0, bills: 0 },
      gap = cents(t.amount) - prev.total;
    if (gap <= 0) continue;
    const g = Math.min(goal, gap),
      b = Math.min(bills, gap - g);
    allocations[t.id] = {
      total: cents(t.amount),
      savings: prev.savings + g,
      bills: prev.bills + b,
    };
    goal -= g;
    bills -= b;
  }
  return allocations;
}
export function worth(db) {
  const accounts = totals(db);
  if (!accounts) return null;
  const assets =
    accounts.values.reduce((n, w) => n + Math.max(0, w.value), 0) +
    (db.assets || []).reduce((n, a) => n + a.value, 0);
  const debts =
    (db.debts || []).reduce((n, d) => n + d.balance, 0) -
    accounts.values.reduce((n, w) => n + Math.min(0, w.value), 0);
  return {
    assets: major(assets),
    debts: major(debts),
    net: major(assets - debts),
  };
}

// The preview and final write must cover the same income and rule.
export function applySplit(db, today, preview, walletId, skip = false) {
  const a = funding(
    db,
    today.slice(0, 7),
    today,
    skip ? 0 : db.suggestPercent || 0,
  );
  if (!a.left || JSON.stringify(a) !== JSON.stringify(preview)) return null;
  const allocations = approveFunding(db, a);
  if (!a.savings) return { allocations };
  const free = forecast(db, today)?.free;
  if (free == null || cents(free) < cents(a.savings)) return null;
  const patch = reserveChange(db, walletId, cents(a.savings), "Protect");
  return patch ? { ...patch, allocations } : null;
}
