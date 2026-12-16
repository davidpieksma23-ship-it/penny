import { ledger, stamp, shift, asDate, saved } from "./data.js";
import { later } from "./projections.js";
import { cents } from "./wallet.js";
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
export function subscriptions(db, today) {
  const m = today.slice(0, 7);
  return db.bills
    .filter((b) => b.subscription)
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
