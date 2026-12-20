import { asDate, shift, stamp, short, monthName, sum } from "./data.js";
import { later } from "./projections.js";

export function period(day, unit, step = 0) {
  const m = day.slice(0, 7);
  if (unit === "Week") {
    const start = later(day, step * 7 - asDate(day).getDay()),
      end = later(start, 6);
    return {
      start,
      end,
      label: short(start) + " – " + short(end) + ", " + end.slice(0, 4),
    };
  }
  const quarter = unit === "Quarter";
  const first = shift(m, quarter ? 3 * step - ((+m.slice(5) - 1) % 3) : step);
  return {
    start: first + "-01",
    end: stamp(shift(first, quarter ? 2 : 0), 31),
    label: quarter
      ? "Q" + Math.ceil(+first.slice(5) / 3) + " " + first.slice(0, 4)
      : monthName(first, true),
  };
}

export function breakdown(db, range, income, account) {
  const rows = db.rows
    .filter(
      (t) =>
        !t.to &&
        t.day >= range.start &&
        t.day <= range.end &&
        (!account || t.method === account) &&
        (income ? t.cat === -1 : t.cat >= 0),
    )
    .sort((a, b) => b.day.localeCompare(a.day));
  const labels = income
    ? [
        ...new Set([
          ...db.accounts,
          ...db.rows
            .filter((t) => t.cat === -1)
            .map((t) => t.method || "Unassigned"),
        ]),
      ]
    : db.names.slice(0, -1);
  const groups = labels.map((name, i) => {
    const items = rows.filter((t) =>
      income ? (t.method || "Unassigned") === name : t.cat === i,
    );
    return {
      name,
      items,
      value: sum(items.map((t) => (t.refund ? -t.amount : t.amount))),
    };
  });
  return { groups, rows, total: sum(groups.map((g) => g.value)) };
}

// Leave room for the round caps. Very small categories become smaller dots.
export function segments(values) {
  const positive = values.map((v) => Math.max(0, v)),
    total = positive.reduce((a, b) => a + b, 0);
  let angle = -Math.PI / 2;
  return positive.map((value) => {
    if (!value) return null;
    const span = (2 * Math.PI * value) / total;
    const width = Math.min(
      28,
      184 * Math.sin(Math.min(Math.PI, span) / 2) * 0.84,
    );
    const inset = Math.min(span * 0.499, Math.asin((width + 4) / 184));
    const point = (a) =>
      [120 + 92 * Math.cos(a), 120 + 92 * Math.sin(a)].join(" ");
    const path =
      "M" +
      point(angle + inset) +
      " A92 92 0 " +
      (span - 2 * inset > Math.PI ? 1 : 0) +
      " 1 " +
      point(angle + span - inset);
    angle += span;
    return { path, width };
  });
}
