import { balance, cents, effect, major, reconcile } from "./wallet.js";
import { valid } from "./data.js";
import { later } from "./projections.js";

export const assetTypes = [
  "Money market fund",
  "Shares",
  "Treasury bill",
  "Bond",
  "Other",
];
export function investmentWallets(db) {
  return (db.wallets || []).filter(
    (w) =>
      !w.archived &&
      !w.spendable &&
      (w.investment === true ||
        (w.investment !== false &&
          (w.id === db.mobileLedger?.ziidi || /\bziidi\b/i.test(w.name)))),
  );
}
export function addHolding(db, raw, value, type) {
  const name = raw.trim();
  if (
    !name ||
    !valid(value, true) ||
    !assetTypes.includes(type) ||
    [...db.accounts, ...(db.wallets || []).map((w) => w.name)].some(
      (n) => n.toLowerCase() === name.toLowerCase(),
    ) ||
    db.rows.some((t) => t.method === name || t.to === name) ||
    db.wallets?.some((w) => w.id === "wallet-" + name)
  )
    return null;
  const wallets = reconcile(db, name, +value, false, "Savings");
  Object.assign(wallets.at(-1), { investment: true, assetType: type });
  return { wallets, accounts: [...db.accounts, name] };
}
export function portfolio(db, today, id, days = 30) {
  const holdings = investmentWallets(db)
    .filter((w) => !id || id === w.id)
    .map((w) => ({ ...w, value: balance(db, w.name) }))
    .sort((a, b) => b.value - a.value);
  const names = new Set(holdings.map((w) => w.name));
  const value = holdings.reduce((n, w) => n + w.value, 0);
  const rows = db.rows
    .filter((t) => names.has(t.method) || names.has(t.to))
    .map((t) => {
      const delta =
        (names.has(t.method) ? effect(t, t.method) : 0) +
        (t.to && names.has(t.to) ? effect(t, t.to) : 0);
      const kind = t.to
        ? delta === 0
          ? "Internal transfer"
          : delta > 0
            ? "Deposit"
            : "Withdrawal"
        : t.refund
          ? "Refund"
          : t.cat === -1
            ? "Income"
            : "Expense";
      return { ...t, delta, kind };
    })
    .sort((a, b) => b.day.localeCompare(a.day));
  const start = later(today, 1 - days);
  const period = rows.filter((t) => t.day >= start && t.day <= today);
  const end =
    value - rows.filter((t) => t.day > today).reduce((n, t) => n + t.delta, 0);
  const opening = end - period.reduce((n, t) => n + t.delta, 0);
  const income = period
    .filter((t) => t.kind === "Income")
    .reduce((n, t) => n + t.delta, 0);
  const flow = end - opening - income;
  const points = [{ day: later(start, -1), amount: opening }];
  let amount = opening;
  for (const t of [...period].reverse()) {
    amount += t.delta;
    if (points.at(-1).day === t.day) points.at(-1).amount = amount;
    else points.push({ day: t.day, amount });
  }
  if (points.at(-1).day !== today) points.push({ day: today, amount: end });
  return { holdings, rows, period, opening, income, flow, end, start, points };
}
export function projection(initial, monthly, rate, years) {
  const r = rate / 1200;
  let v = initial;
  for (let i = 0; i < years * 12; i++) v = v * (1 + r) + monthly;
  return major(cents(v));
}
