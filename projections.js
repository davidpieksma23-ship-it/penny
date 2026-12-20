import {
  iso,
  asDate,
  shift,
  ledger,
  paychecks,
  forecast,
  stamp,
  sum,
  round,
  valid,
} from "./data.js";
import { cents, major } from "./wallet.js";
export function later(day, n) {
  const d = asDate(day);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function outlook(db, today, days, daily, purchase = 0, monthly = 0) {
  const f = forecast(db, today);
  if (!f) return [];
  const start = today.slice(0, 7),
    end = later(today, days - 1);
  let base =
    cents(f.balances) -
    cents(f.protected) -
    cents(sum(f.bills.filter((b) => b.date < today).map((b) => b.price)));
  const events = new Map();
  function event(day, label, value) {
    if (day < today || day > end) return;
    if (!events.has(day)) events.set(day, []);
    events.get(day).push({ label, value });
  }
  for (let m = start; m <= end.slice(0, 7); m = shift(m, 1)) {
    for (const t of paychecks(db, m))
      if (t.day > today && t.amount) event(t.day, "Expected pay", t.amount);
    for (const b of ledger(db, m, today).pending)
      event(stamp(m, b.day), b.name, -b.price);
  }
  let delta = -cents(purchase);
  return Array.from({ length: days }, (_, i) => {
    const date = later(today, i),
      items = events.get(date) || [];
    base += cents(sum(items.map((t) => t.value))) - cents(daily);
    if (date.endsWith("-01") && i) delta += cents(monthly);
    return {
      date,
      items,
      baseline: major(base),
      scenario: major(base + delta),
    };
  });
}
export function recap(db, start, end) {
  const rows = db.rows.filter((t) => t.day >= start && t.day <= end && !t.to);
  const purchases = rows.filter((t) => t.cat >= 0);
  const net = (t) => (t.refund ? -t.amount : t.amount);
  const groups = new Map(),
    days = new Map();
  for (const t of purchases) {
    groups.set(t.name, round((groups.get(t.name) || 0) + net(t)));
    days.set(t.day, round((days.get(t.day) || 0) + net(t)));
  }
  const ranked = (m) => Array.from(m).sort((a, b) => b[1] - a[1]);
  return {
    spent: sum(purchases.map(net)),
    income: sum(rows.filter((t) => t.cat === -1).map((t) => t.amount)),
    count: rows.length,
    merchants: ranked(groups),
    days: ranked(days),
    saved: sum(
      db.goals.flatMap((g) =>
        g.deposits
          .filter((d) => d.date >= start && d.date <= end)
          .map((d) => (d.withdrawal ? -d.amount : d.amount)),
      ),
    ),
  };
}
export function parseEntry(line) {
  const match = line
    .trim()
    .match(/^(spent|received)\s+\$?([\d.]+)\s+(?:on |from )?(.+)$/i);
  return match && valid(match[2])
    ? {
        income: match[1].toLowerCase() === "received",
        amount: match[2],
        name: match[3],
      }
    : null;
}
