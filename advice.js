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
  const pace = round(recap(db, later(today, -6), today).spent / 7);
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
