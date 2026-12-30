import { later, recap } from "./projections.js";
import { short, round } from "./data.js";
export function wrappedStory(db, today, period) {
  const start = [
    later(today, -6),
    today.slice(0, 7) + "-01",
    today.slice(0, 4) + "-01-01",
  ][period];
  const data = recap(db, start, today);
  const span =
    short(start) +
    (start === today ? "" : " – " + short(today)) +
    ", " +
    today.slice(0, 4);
  const entries = data.count === 1 ? "1 entry" : data.count + " entries";
  const pages = ["intro", "flow"];
  const merchants = data.merchants.filter(([, v]) => v > 0).slice(0, 5);
  const days = data.days.filter(([, v]) => v > 0).slice(0, 5);
  if (merchants.length) pages.push("shops");
  if (days.length) pages.push("days");
  if (
    db.goals.some((g) =>
      g.deposits.some((d) => d.date >= start && d.date <= today),
    )
  )
    pages.push("goals");
  pages.push("summary");
  return {
    ...data,
    span,
    entries,
    pages,
    merchants,
    days,
    net: round(data.income - data.spent),
    share:
      "My Penny Wrapped · " +
      span +
      " · " +
      entries +
      " recorded. Transfers excluded.",
  };
}
