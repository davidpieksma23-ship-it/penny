export const cents = (n) => Math.round(n * 100);
export const major = (n) => n / 100;
export function effect(t, account) {
  if (t.to === account) return cents(t.amount);
  if (t.method !== account) return 0;
  return cents(t.amount) * (t.cat === -1 || t.refund ? 1 : -1);
}
export function balance(db, method) {
  const wallet = db.wallets?.find((a) => a.name === method);
  if (!wallet) return null;
  return db.rows.reduce(
    (total, t) => total + effect(t, method),
    wallet.opening,
  );
}
export function reconcile(db, name, current, spendable = true, kind = "Bank") {
  const old = db.wallets?.find((w) => w.name === name);
  const opening =
    cents(current) - db.rows.reduce((n, t) => n + effect(t, name), 0);
  return [
    ...(db.wallets || []).filter((w) => w.name !== name),
    { name, kind, spendable, opening, id: old?.id || "wallet-" + name },
  ];
}
export function totals(db) {
  if (!db.wallets?.length) return null;
  const values = db.wallets.map((w) => ({ ...w, value: balance(db, w.name) }));
  return {
    values,
    net: values.reduce((a, w) => a + w.value, 0),
    spendable: values.reduce((a, w) => a + (w.spendable ? w.value : 0), 0),
  };
}

// Existing screens take decimal amounts. Persist integer minor units at the
// storage boundary so reading and re-saving cannot accumulate fractional drift.
function convert(db, unit) {
  const convertPlan = (limits) => limits.map(unit);
  const transaction = (t) => ({ ...t, amount: unit(t.amount) });
  return {
    ...db,
    base: convertPlan(db.base),
    plans: Object.fromEntries(
      Object.entries(db.plans).map(([k, v]) => [k, convertPlan(v)]),
    ),
    rows: db.rows.map(transaction),
    bills: db.bills.map((b) => ({ ...b, price: unit(b.price) })),
    goals: db.goals.map((g) => ({
      ...g,
      initial: unit(g.initial || 0),
      target: unit(g.target),
      monthly: unit(g.monthly),
      deposits: g.deposits.map(transaction),
    })),
  };
}
export const encode = (db) => ({ schema: 3, budget: convert(db, cents) });
export const decode = (record) => {
  if (record.schema !== 3) throw Error("Unsupported budget");
  return convert(record.budget, major);
};

// Validate the complete proposed ledger so edits replace their previous effect,
// split purchases include every part, and transfers check both accounts.
export function insufficientFunds(db, changes) {
  if (!changes.rows) return null;
  const next = { ...db, ...changes };
  const names = new Set([...db.accounts, ...next.accounts]);
  for (const name of names) {
    // An imported receipt can create a wallet with an opening balance.
    const before =
      balance(db, name) ?? balance({ ...next, rows: db.rows }, name);
    const after = balance(next, name);
    if (after === null) {
      const net = (rows) => rows.reduce((sum, t) => sum + effect(t, name), 0);
      if (net(next.rows) < net(db.rows)) return { name, available: null };
    } else if (after < 0 && after < before) {
      return { name, available: major(before), short: major(-after) };
    }
  }
  return null;
}

// Test the same proposed ledger with only the draft payment source changed.
export function fundedAlternatives(db, entry) {
  if (!entry || entry.cat === -1 || entry.refund) return [];
  const rest = db.rows.filter((r) => r.id !== entry.id);
  return db.accounts.filter(
    (name) =>
      name !== entry.method &&
      name !== entry.to &&
      balance(db, name) !== null &&
      !insufficientFunds(db, { rows: [{ ...entry, method: name }, ...rest] }),
  );
}
