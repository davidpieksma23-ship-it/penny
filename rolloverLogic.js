import { ledger, shift, forecast, valid, stamp, uid } from "./data.js";
import { cents, totals } from "./wallet.js";

export function pendingRollover(db, today) {
  if (!db.rollFrom || !db.planned) return null;
  const month = shift(today.slice(0, 7), -1);
  return month >= db.rollFrom && month >= db.started && !db.rollReviews?.[month]
    ? month
    : null;
}

export function rolloverReview(db, today) {
  const due = pendingRollover(db, today);
  const month = due || today.slice(0, 7);
  const l = ledger(db, month, today);
  // Keep overspending and unpaid commitments in the net calculation.
  const unused = Math.max(
    0,
    Math.min(cents(l.budget), cents(l.remaining) - cents(l.due)),
  );
  const f = forecast(db, today);
  const available = Math.max(0, cents(f?.free || 0));
  const accounts = (totals(db)?.values || []).filter((w) => w.spendable);
  return {
    month,
    due,
    unused,
    available,
    accounts,
    limit: accounts.length ? Math.min(unused, available) : 0,
    ledger: l,
  };
}

export function checkBalances(review, entries) {
  const gaps = [];
  if (!review.accounts.length) return null;
  for (const { id, name, value } of review.accounts) {
    const input = entries[id];
    if (typeof input !== "string" || !valid(input.replace(/^-/, ""), true))
      return null;
    const difference = value - cents(+input);
    if (difference) gaps.push({ id, name, difference });
  }
  return gaps;
}

export function missingExpense(
  db,
  today,
  entries,
  id,
  proof,
  description,
  category,
  date,
) {
  const review = rolloverReview(db, today);
  const gap = checkBalances(review, entries)?.find((x) => x.id === id);
  if (
    !review.due ||
    !gap ||
    gap.difference <= 0 ||
    !proof ||
    !description.trim() ||
    !Number.isInteger(category) ||
    category < 0 ||
    category >= db.names.length - 1 ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    date < review.month + "-01" ||
    date > today ||
    +date.slice(-2) < 1 ||
    stamp(date.slice(0, 7), +date.slice(-2)) !== date
  )
    return null;
  return {
    rows: [
      {
        id: uid(),
        name: description.trim(),
        cat: category,
        amount: gap.difference / 100,
        method: gap.name,
        day: date,
      },
      ...db.rows,
    ],
  };
}

// Recalculate at confirmation. Never trust a preview after a sync or a second tap.
export function finishRollover(db, today, month, entries, amount) {
  const r = rolloverReview(db, today);
  if (!r.due || r.due !== month || !valid(amount, true)) return null;
  const value = cents(+amount);
  if (value > r.limit || (value > 0 && checkBalances(r, entries)?.length !== 0))
    return null;
  return {
    protectedMinor: (db.protectedMinor || 0) + value,
    rollReviews: { ...db.rollReviews, [month]: { saved: value, date: today } },
  };
}
