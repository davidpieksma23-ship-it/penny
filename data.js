export const names = [
  "Housing",
  "Groceries",
  "Transport",
  "Bills",
  "Fun",
  "Savings",
];
export const defaults = [1200, 500, 250, 350, 300, 600];
export const pad = (n) => String(n).padStart(2, "0");
export function iso(d = new Date()) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
export const asDate = (d) =>
  new Date((d.length === 7 ? d + "-01" : d) + "T12:00:00");
export const shift = (m, n) => {
  const d = asDate(m);
  d.setMonth(d.getMonth() + n);
  return iso(d).slice(0, 7);
};
export const days = (m) =>
  new Date(asDate(m).getFullYear(), asDate(m).getMonth() + 1, 0).getDate();
export const stamp = (m, day) => m + "-" + pad(Math.min(days(m), Number(day)));
export const monthName = (m, year = false) =>
  asDate(m).toLocaleDateString("en-US", {
    month: "long",
    year: year ? "numeric" : undefined,
  });
export const short = (d) =>
  asDate(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const ordinal = (n) =>
  n +
  ([11, 12, 13].includes(+n)
    ? "th"
    : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
export const round = (n) => Math.round(n * 100) / 100;
export const sum = (arr) =>
  arr.reduce((v, n) => v + Math.round(n * 100), 0) / 100;
export const valid = (v, zero = false) =>
  /^\d{1,9}(\.\d{1,2})?$/.test(v) && (zero || Number(v) > 0);
export const fmt = (v, currency = "USD", full = false) =>
  Number(v).toLocaleString("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: full || round(v) % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export const uid = () =>
  Date.now() + "-" + Math.random().toString(36).slice(2, 8);
export const blank = () => ({
  name: "Stalon",
  email: "",
  currency: "USD",
  frequency: "Monthly",
  payday: 1,
  accounts: ["Cash", "Debit card", "Credit card", "Bank transfer"],
  names,
  bills: [],
  goals: [],
  rows: [],
  plans: {},
  base: defaults,
  alerts: [true, true, true],
  started: iso().slice(0, 7),
});
export function example() {
  const m = "2026-12";
  const rows = [
    [13, "Fresh Market", 1, 42],
    [11, "Corner Café", 4, 28.5],
    [10, "City Transit", 2, 15],
    [10, "SuperMart", 1, 58.2],
    [7, "FreshMarket", 1, 32.8],
    [6, "Train pass", 2, 75],
    [5, "GreenGrocer", 1, 21.4],
    [4, "Movie tickets", 4, 21.5],
    [3, "Farmers market", 1, 85.6],
    [2, "Phone plan", 3, 100],
    [1, "Rent", 0, 1200],
  ].map(([d, name, cat, amount], i) => ({
    day: stamp(m, d),
    name,
    cat,
    amount,
    id: "t" + i,
    method: i === 0 ? "Cash" : "Debit card",
    note: i === 0 ? "Weekly shop" : "",
  }));
  const bills = ["Internet", "Electricity", "Water"].map((name, i) => ({
    id: "b" + i,
    name,
    price: [60, 110, 80][i],
    day: [15, 18, 22][i],
    start: m,
  }));
  const goals = [
    {
      id: "fund",
      name: "Emergency fund",
      target: 3000,
      deadline: "2027-06",
      monthly: 250,
      initial: 1000,
      deposits: [
        { date: "2026-11-30", amount: 250 },
        { date: "2026-11-21", amount: 300 },
        { date: "2026-11-05", amount: 250 },
      ],
    },
    {
      id: "trip",
      name: "Trip",
      initial: 600,
      deposits: [],
      deadline: "2027-05",
      target: 1200,
      monthly: 120,
    },
  ];
  return {
    ...blank(),
    name: "Maya Chen",
    email: "maya.chen@penny.app",
    started: "2026-10",
    rows,
    bills,
    goals,
    planned: true,
  };
}
export function migrate(old) {
  const base = blank();
  return {
    ...base,
    base: [...old.base, 0],
    plans: Object.fromEntries(
      Object.entries(old.budgets).map(([m, values]) => [m, [...values, 0]]),
    ),
    names: [
      "Housing",
      "Food & dining",
      "Transport",
      "Shopping",
      "Entertainment",
      "Utilities",
      "Savings",
    ],
    rows: old.rows.map((t) => ({ ...t, cat: t.cat === 6 ? -1 : t.cat })),
    planned: false,
    started: "0001-01",
  };
}
export const saved = (g) =>
  sum([g.initial || 0, ...g.deposits.map((d) => d.amount)]);
export function ledger(db, m, today) {
  const limits = db.plans[m] || db.base,
    reserve = limits.at(-1),
    budget = sum(limits.slice(0, -1)),
    planned = sum(limits);
  const expenses = db.rows.filter((t) => t.day.startsWith(m));
  const pay = db.planned && m >= db.started ? planned : 0;
  const rows = [
    ...expenses,
    ...(pay
      ? [
          {
            name: "Salary",
            id: "salary",
            day: stamp(m, db.payday),
            amount: pay,
            cat: -1,
            method: "Bank transfer",
          },
        ]
      : []),
  ].sort((a, b) => b.day.localeCompare(a.day));
  const spentRows = rows.filter((r) => r.cat >= 0),
    spent = sum(spentRows.map((t) => t.amount));
  const used = limits
    .slice(0, -1)
    .map((_, i) =>
      sum(spentRows.filter((t) => t.cat === i).map((t) => t.amount)),
    );
  const income = sum(rows.filter((t) => t.cat < 0).map((t) => t.amount));
  const remaining = round(budget - spent);
  const pending = db.bills
    .filter(
      (b) =>
        b.start <= m &&
        (!b.end || m < b.end) &&
        !rows.some((t) => t.bill === b.id),
    )
    .sort((a, b) => a.day - b.day);
  const due = sum(pending.map((b) => b.price));
  const deposits = db.goals
    .flatMap((g) => g.deposits)
    .filter((d) => d.date.startsWith(m));
  const available = round(reserve - sum(deposits.map((d) => d.amount)));
  const until =
    m === today.slice(0, 7) ? Number(today.slice(-2)) : m < today ? days(m) : 0;
  return {
    limits,
    reserve,
    budget,
    planned,
    rows,
    spentRows,
    spent,
    used,
    income,
    remaining,
    pending,
    due,
    available,
    until,
  };
}
export function weekly(rows, until) {
  return Array.from({ length: Math.ceil(until / 7) }, (_, i) => {
    const start = i * 7 + 1,
      end = Math.min(until, start + 6);
    return {
      start,
      end,
      total: sum(
        rows
          .filter((t) => +t.day.slice(-2) >= start && +t.day.slice(-2) <= end)
          .map((t) => t.amount),
      ),
    };
  });
}
export function allocate(income) {
  const out = defaults.map((v) => Math.floor((v * income) / 3200));
  out[0] = round(out[0] + income - sum(out));
  return out;
}
