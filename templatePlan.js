import { ledger, forecast, stamp, valid, round } from "./data.js";
import { week } from "./depthLogic.js";
import { later } from "./projections.js";
import { major, cents } from "./wallet.js";

// A largest-remainder split keeps category totals exact in minor units.
export function distribute(total, percent) {
  if (
    !Number.isSafeInteger(total) ||
    total <= 0 ||
    !Array.isArray(percent) ||
    !percent.every((n) => Number.isInteger(n) && n >= 0 && n <= 100) ||
    percent.reduce((a, b) => a + b, 0) !== 100
  )
    return null;
  const values = percent.map((p) => Math.floor((total * p) / 100));
  const rank = percent
    .map((p, i) => ({ i, r: (total * p) % 100 }))
    .sort((a, b) => b.r - a.r);
  const left = total - values.reduce((a, b) => a + b, 0);
  for (const { i } of rank.slice(0, left)) values[i]++;
  return values;
}
export function templateContext(db, today, m, weekly) {
  const f = forecast(db, today),
    l = ledger(db, m, today);
  const old = db.weekPlan;
  const active =
    old && old.start <= today && later(old.start, 6) >= today ? old : null;
  const start = weekly ? active?.start || today : m + "-01";
  const end = weekly ? later(start, 6) : stamp(m, 31);
  const spent = weekly
    ? [...week(db, start).categories.map(major), 0]
    : [...l.used, round(l.reserve - l.available)];
  const limits = weekly
    ? db.names.map((_, i) =>
        major(
          i === db.names.length - 1
            ? active?.savingMinor || 0
            : active?.amounts[i] || 0,
        ),
      )
    : l.limits;
  const months = [...new Set([start.slice(0, 7), end.slice(0, 7)])];
  const unpaid = months
    .flatMap((k) =>
      ledger(db, k, today).pending.filter(
        (b) => stamp(k, b.day) >= start && stamp(k, b.day) <= end,
      ),
    )
    .reduce((n, b) => n + cents(b.price), 0);
  const categories = db.names.map((name, i) => ({
    name: name.slice(0, 60),
    spent: Math.max(0, spent[i]),
    limit: limits[i],
  }));
  const initial = weekly
    ? active
      ? limits.reduce((n, a) => n + cents(a), 0)
      : cents(f?.perDay || 0) * 7 +
        spent.reduce((n, a) => n + Math.max(0, cents(a)), 0)
    : cents(l.planned || l.income || l.expected || Math.max(0, f?.free || 0));
  return {
    start,
    end,
    initial,
    weekly,
    period: weekly ? "week" : "month",
    categories,
    unpaid: major(unpaid),
    currency: db.currency,
    flexible: !!f?.flexible,
    free: f?.free,
  };
}
export function applyTemplate(db, today, m, preview, amount, fields) {
  if (
    !valid(amount) ||
    fields.length !== db.names.length ||
    !fields.every((v) => valid(v, true))
  )
    return null;
  const values = fields.map((v) => cents(+v));
  if (values.reduce((a, b) => a + b, 0) !== cents(+amount)) return null;
  const current = templateContext(db, today, m, preview.weekly);
  if (JSON.stringify(current) !== JSON.stringify(preview)) return null;
  if (preview.weekly)
    return {
      weekPlan: {
        start: preview.start,
        amounts: values.slice(0, -1),
        savingMinor: values.at(-1),
      },
    };
  return { plans: { ...db.plans, [m]: values.map(major) } };
}
