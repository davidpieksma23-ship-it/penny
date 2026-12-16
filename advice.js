import { forecast, round, sum } from "./data.js";
import { later, recap, outlook } from "./projections.js";
import { cents, major } from "./wallet.js";
export function detect(rows, today) {
  const groups = new Map();
  for (const r of rows) {
    if (
      r.cat < 0 ||
      r.to ||
      r.refund ||
      r.day > today ||
      r.day < later(today, -365)
    )
      continue;
    const k = r.name.trim().toLowerCase();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  return Array.from(groups.values())
    .filter((g) => g.length >= 2)
    .map((g) => {
      g.sort((a, b) => b.day.localeCompare(a.day));
      const [a, b, c] = g;
      const interval = (x, y) =>
        Math.round((Date.parse(x.day) - Date.parse(y.day)) / 86400000);
      const recurring =
        c &&
        [7, 14, 30].find(
          (n) =>
            [interval(a, b), interval(b, c)].every(
              (i) => Math.abs(i - n) <= (n === 30 ? 3 : 1),
            ) &&
            [b, c].every(
              (t) => Math.abs(t.amount - a.amount) <= a.amount * 0.1,
            ),
        );
      return {
        name: a.name,
        recent: g.slice(0, 3),
        total: sum(g.map((t) => t.amount)),
        count: g.length,
        recurring,
        latest: a,
        spike: a.amount >= 2 * b.amount,
      };
    })
    .sort((a, b) => b.total - a.total);
}
export function weather(db, today, cut = 0) {
  const f = forecast(db, today);
  if (!f) return null;
  const pace = round(
    recap(
      { ...db, rows: db.rows.filter((t) => !t.bill) },
      later(today, -6),
      today,
    ).spent / 7,
  );
  const daily = Math.max(0, pace);
  const days = outlook(db, today, 30, daily);
  return {
    ...f,
    daily,
    sky: f.free < 0 ? "Stormy" : daily > f.perDay ? "Cloudy" : "Clear",
    tomorrow: days[0].baseline,
    end: days.at(-1).baseline,
    twin: outlook(db, today, 30, Math.max(0, round(daily - cut))).at(-1)
      .baseline,
  };
}
export function reserve(db, today, amount) {
  const f = forecast(db, today);
  if (!f || amount <= 0 || amount > f.free) return null;
  return { protectedMinor: (db.protectedMinor || 0) + cents(amount) };
}
export function compareSpending(db, today, length) {
  const start = later(today, 1 - length),
    prior = later(start, -length);
  const current = recap(db, start, today),
    previous = recap(db, prior, later(start, -1));
  const categories = db.names
    .slice(0, -1)
    .map((name, i) => ({ name, i, current: 0, previous: 0, rows: [] }));
  for (const t of db.rows) {
    if (t.to || t.cat < 0 || t.day < prior || t.day > today) continue;
    const group = categories[t.cat];
    const key = t.day < start ? "previous" : "current";
    group[key] = round(group[key] + (t.refund ? -t.amount : t.amount));
    if (key === "current") group.rows.push(t);
  }
  return {
    start,
    prior,
    current,
    previous,
    categories: categories.sort((a, b) => b.current - a.current),
  };
}
export function recoveryPlan(f, today, essential) {
  const net = cents(f.free) - cents(essential);
  const weekly = [];
  for (let i = 0; i < f.count; i += 7) {
    const end = Math.min(i + 7, f.count);
    const budgetAt = (n) => Math.floor((Math.max(0, net) * n) / f.count);
    weekly.push({
      start: later(today, i),
      end: later(today, end - 1),
      limit: major(budgetAt(end) - budgetAt(i)),
    });
  }
  return {
    weekly,
    gap: major(Math.max(0, -net)),
    daily: major(Math.floor(Math.max(0, net) / f.count)),
  };
}
export function renewals(rows, today) {
  return detect(rows, today).flatMap((r) => {
    const [a, b, c] = r.recent;
    if (!c) return [];
    const monthly = [a, b].every((x, i) => {
      const y = i ? c : b;
      const gap = (Date.parse(x.day) - Date.parse(y.day)) / 86400000;
      return gap >= 27 && gap <= 33;
    });
    if (!monthly || a.day < later(today, -40)) return [];
    return [
      {
        ...r,
        annual: round(a.amount * 12),
        change: round(a.amount - b.amount),
      },
    ];
  });
}

// Partition the entire range, including short final intervals and days without entries.
export function spendingBars(days, start, length) {
  const width = length === 7 ? 1 : length === 30 ? 3 : length === 90 ? 7 : 31;
  const totals = new Map(days);
  const bars = [];
  for (let i = 0; i < length; i += width) {
    const end = Math.min(i + width, length);
    let amount = 0;
    for (let j = i; j < end; j++)
      amount += cents(totals.get(later(start, j)) || 0);
    bars.push({
      start: later(start, i),
      end: later(start, end - 1),
      value: major(amount),
    });
  }
  return bars;
}
