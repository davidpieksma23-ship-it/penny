import { days, forecast, ledger, stamp, shift, asDate, saved } from "./data.js";
import { later } from "./projections.js";
import { cents, major } from "./wallet.js";
export function week(db, start) {
  const daily = Array(7).fill(0),
    categories = db.names.slice(0, -1).map(() => 0);
  const dates = daily.map((_, i) => later(start, i));
  for (const t of db.rows) {
    const i = dates.indexOf(t.day);
    if (i < 0 || t.to || t.cat < 0 || t.cat >= categories.length) continue;
    const n = cents(t.amount) * (t.refund ? -1 : 1);
    daily[i] += n;
    categories[t.cat] += n;
  }
  return { daily, categories, dates, total: daily.reduce((a, b) => a + b, 0) };
}
export function divide(n, count) {
  return Array.from(
    { length: count },
    (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0),
  );
}
export function cashWeek(db, today) {
  const f = forecast(db, today);
  if (!f?.flexible) return null;
  const p = db.weekPlan;
  const active = !!p && p.start <= today && later(p.start, 6) >= today;
  const start = active ? p.start : today;
  const spent = week(db, start);
  const guide = cents(f.perDay) * 7;
  // The balance already reflects today's expenses. Add them back only to
  // express a total target that includes what was spent earlier today.
  const amounts = active
    ? p.amounts
    : divide(guide, spent.categories.length).map(
        (v, i) => v + Math.max(0, spent.categories[i]),
      );
  const daysLeft = 7 - spent.dates.indexOf(today);
  const available = Math.max(0, cents(f.free));
  const suggested = cents(f.perDay) * daysLeft;
  return {
    active,
    start,
    guide,
    amounts,
    spent,
    available,
    suggested,
    daysLeft,
  };
}
// Money already spent has left the accounts. Only unused category limits
// need funding. Overspending one category cannot fund another.
export function weeklyFunding(cash, amounts, savingMinor = 0) {
  const unused = amounts.reduce(
    (n, cap, i) =>
      n + Math.max(0, cap - Math.max(0, cash.spent.categories[i] || 0)),
    0,
  );
  return { unused, unassigned: cash.available - unused - savingMinor };
}
export function splitCash(cash, total) {
  return divide(total, cash.spent.categories.length).map(
    (part, i) => part + Math.max(0, cash.spent.categories[i]),
  );
}
export function monthFromCash(db, today) {
  const m = today.slice(0, 7),
    l = ledger(db, m, today);
  const f = forecast(db, today);
  if (!f?.flexible) return null;
  // Protect the entire month's unpaid bills even with a one-week horizon.
  const included = new Set(
    f.dueBills.filter((b) => b.date.startsWith(m)).map((b) => b.id),
  );
  const outstanding = l.pending
    .filter((b) => !included.has(b.id))
    .reduce((n, b) => n + cents(b.price), 0);
  const discretionary = Math.max(
    0,
    Math.min(
      cents(f.free) - outstanding,
      cents(f.perDay) * (days(m) - l.until + 1),
    ),
  );
  const parts = divide(discretionary, db.names.length - 2);
  const limits = l.used.map((used, i) =>
    major(
      Math.max(
        0,
        cents(used) +
          (i === 3 ? cents(l.due) : parts.shift()) -
          cents(l.carry[i]),
      ),
    ),
  );
  return [...limits, Math.max(0, major(cents(l.reserve) - cents(l.available)))];
}
export function subscriptions(db, today) {
  const m = today.slice(0, 7);
  return db.bills
    .filter((b) => b.subscription && !b.paused)
    .map((b) => {
      let period = b.start > m ? b.start : m;
      while (
        stamp(period, b.day) < today ||
        db.rows.some(
          (t) => t.bill === b.id && (t.period || t.day.slice(0, 7)) === period,
        )
      )
        period = shift(period, 1);
      return { ...b, date: stamp(period, b.day) };
    })
    .filter((b) => !b.end || b.date.slice(0, 7) < b.end)
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function limitEvents(db, today) {
  const month = today.slice(0, 7),
    L = ledger(db, month, today);
  return Object.entries(db.limitAlerts || {}).flatMap(([i, a]) => {
    const cap = cents(L.limits[i]),
      used = cents(L.used[i]);
    if (!cap || !(used >= Math.round((cap * a.percent) / 100))) return [];
    return [
      { ...a, i, key: [month, i, a.percent, a.once ? "once" : used].join("-") },
    ];
  });
}
export function savingDates(g) {
  if (!g.schedule || saved(g) >= g.target) return [];
  return g.schedule.filter((d) => !g.deposits.some((t) => t.date === d));
}
export function nextWeekday(today, day) {
  return later(today, (day - asDate(today).getDay() + 7) % 7 || 7);
}
