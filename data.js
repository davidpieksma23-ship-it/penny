import { assigned, reconcile, totals, cents, major } from "./wallet.js";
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
  return String(d.getFullYear()).padStart(4, "0") + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
export const asDate = (d) =>
  new Date((d.length === 7 ? d + "-01" : d) + "T12:00:00");
export const shift = (m, n) => {
  const d = asDate(m);
  d.setMonth(d.getMonth() + n);
  return iso(d).slice(0, 7);
};
export const days = (m) => {
  const date = asDate(m);
  date.setMonth(date.getMonth() + 1, 0);
  return date.getDate();
};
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
export const fmt = (v, currency = "USD", full = false, locale = "en-US") =>
  Number(v).toLocaleString(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: full || round(v) % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export const uid = () =>
  Date.now() + "-" + Math.random().toString(36).slice(2, 8);
export const blank = () => ({
  name: "Friend",
  personality: "Warm",
  focus: "Spend less",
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
export function example(interactive = false) {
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
  const demo = {
    ...blank(),
    name: "Maya Chen",
    email: "maya.chen@penny.app",
    started: "2026-10",
    rows,
    bills,
    goals,
    planned: true,
    protectedMinor: 60000,
    confirmed: true,
    accounts: ["Cash", "Debit card"],
  };
  if (interactive) {
    demo.rows.push({
      id: "demo-income",
      cat: -1,
      name: "Paycheck",
      amount: 3200,
      day: "2026-12-01",
      method: "Debit card",
      note: "",
    });
    demo.suggestPercent = 10;
    demo.debts = [
      {
        id: "loan",
        name: "Student loan",
        balance: 320000,
        minimum: 12000,
        apr: 6,
      },
      {
        id: "card",
        name: "Credit card",
        balance: 75000,
        minimum: 5000,
        apr: 15,
      },
    ];
  }
  demo.wallets = reconcile(demo, "Cash", 120, true, "Cash");
  demo.wallets = reconcile(demo, "Debit card", 1400);
  return demo;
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
  sum([
    g.initial || 0,
    ...g.deposits.map((d) => (d.withdrawal ? -d.amount : d.amount)),
  ]);
export function occurrences(b, m) {
  if (
    m < b.start ||
    (b.end && m >= b.end) ||
    (b.paused && (!b.pausedFrom || m >= b.pausedFrom)) ||
    b.skipped?.some(([start, end]) => m >= start && m < end)
  )
    return [];
  const offset =
    (Number(m.slice(0, 4)) - Number(b.start.slice(0, 4))) * 12 +
    Number(m.slice(5)) -
    Number(b.start.slice(5));
  if (
    (b.frequency === "Once" && offset) ||
    (b.frequency === "Quarterly" && offset % 3) ||
    (b.frequency === "Annual" && offset % 12)
  )
    return [];
  if (!["Weekly", "Custom"].includes(b.frequency)) return [b];
  const interval = b.frequency === "Weekly" ? 7 : Number(b.interval);
  if (!Number.isInteger(interval) || interval < 1) return [];
  const start = dayIndex(stamp(b.start, b.day)),
    rows = [];
  for (let day = 1; day <= days(m); day++) {
    const occurrence = stamp(m, day),
      delta = dayIndex(occurrence) - start;
    if (delta >= 0 && delta % interval === 0)
      rows.push({ ...b, day, occurrence });
  }
  return rows;
}
export function ledger(db, m, today) {
  const carry = db.base.map(() => 0);
  // Rollover is now an approved savings reserve. Never inflate category limits.
  const limits = (db.plans[m] || db.base).map((n, i) => round(n + carry[i])),
    reserve = limits.at(-1),
    budget = sum(limits.slice(0, -1)),
    planned = sum(limits);
  const expenses = db.rows.filter((t) => t.day.startsWith(m));
  const salary = paychecks(db, m);
  const rows = [...expenses].sort((a, b) => b.day.localeCompare(a.day));
  const spentRows = rows
      .filter((r) => r.cat >= 0)
      .map((t) => (t.refund ? { ...t, amount: -t.amount } : t)),
    spent = sum(spentRows.map((t) => t.amount));
  const used = limits
    .slice(0, -1)
    .map((_, i) =>
      sum(spentRows.filter((t) => t.cat === i).map((t) => t.amount)),
    );
  const income = sum(rows.filter((t) => t.cat === -1).map((t) => t.amount));
  const remaining = round(budget - spent);
  const pending = db.bills
    .flatMap((b) => occurrences(b, m))
    .filter(
      (b) =>
        !db.rows.some(
          (t) =>
            t.bill === b.id &&
            (t.period || t.day.slice(0, 7)) === (b.occurrence || m),
        ),
    )
    .sort((a, b) => a.day - b.day);
  const due = sum(pending.map((b) => b.price));
  const deposits = db.goals
    .flatMap((g) => g.deposits)
    .filter((d) => d.date.startsWith(m));
  const available = round(
    reserve - sum(deposits.map((d) => (d.withdrawal ? -d.amount : d.amount))),
  );
  const until =
    m === today.slice(0, 7) ? Number(today.slice(-2)) : m < today ? days(m) : 0;
  return {
    limits,
    carry,
    reserve,
    budget,
    planned,
    rows,
    spentRows,
    spent,
    used,
    income,
    expected: sum(salary.map((t) => t.amount)),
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
export function allocate(income, focus) {
  const weights =
    focus === "Save more"
      ? [1200, 500, 250, 350, 100, 800]
      : focus === "Cover bills"
        ? [1200, 500, 250, 550, 100, 600]
        : defaults;
  const out = weights.map((v) => Math.floor((v * income) / 3200));
  out[0] = round(out[0] + income - sum(out));
  return out;
}

// Use calendar days, so a daylight saving change cannot shift a weekly paycheck.
const dayIndex = (date) => Date.parse(date + "T00:00:00Z") / 86400000;
export const flexibleIncome = "No fixed income";
export const coverageWeeks = [1, 2, 4, 8];
export function paychecks(db, m) {
  if (db.frequency === flexibleIncome) return [];
  if (!db.planned || m < db.started) return [];
  if (db.frequency === "Irregular")
    return db.anchor?.startsWith(m) ? [{ day: db.anchor, amount: 0 }] : [];
  const first = db.payday;
  let dates;
  if (db.frequency === "Weekly" || db.frequency === "Every two weeks") {
    const interval = db.frequency === "Weekly" ? 7 : 14;
    const anchor = db.anchor || stamp(db.started, first);
    dates = Array.from({ length: days(m) }, (_, i) => stamp(m, i + 1)).filter(
      (day) => (dayIndex(day) - dayIndex(anchor)) % interval === 0,
    );
  } else if (db.frequency === "Twice a month") {
    const second = db.secondDay || (first > 15 ? first - 15 : first + 15);
    dates = [...new Set([stamp(m, first), stamp(m, second)])].sort();
  } else dates = [stamp(m, first)];
  // Allocate integer cents exactly, including in five-paycheck months.
  const cents = Math.round(sum(db.plans[m] || db.base) * 100);
  return dates.map((day, i) => ({
    day,
    id: "salary-" + i,
    name: "Salary",
    cat: -1,
    method: "Bank transfer",
    amount:
      (Math.floor(cents / dates.length) + (i < cents % dates.length ? 1 : 0)) /
      100,
  }));
}

export function releaseSavings(db, amount) {
  if (
    !valid(amount) ||
    cents(+amount) > (db.protectedMinor || 0) - assigned(db)
  )
    return null;
  return { protectedMinor: db.protectedMinor - cents(+amount) };
}

export function forecast(db, today, purchase = 0, cash = null) {
  const m = today.slice(0, 7),
    nextMonth = shift(m, 1);
  const checks = [...paychecks(db, m), ...paychecks(db, nextMonth)];
  if (db.frequency === "Irregular" && db.anchor?.slice(0, 7) > nextMonth)
    checks.push(...paychecks(db, db.anchor.slice(0, 7)));
  const flexible = db.frequency === flexibleIncome;
  const weeks = coverageWeeks.includes(db.coverageWeeks) ? db.coverageWeeks : 4;
  // Exclusive end of a rolling cash plan. No deposit is scheduled on this date.
  const boundary = asDate(today);
  boundary.setDate(boundary.getDate() + 7 * weeks);
  const next = flexible
    ? { day: iso(boundary) }
    : checks.find((t) => t.day > today);
  if (!next) return null;
  const count = dayIndex(next.day) - dayIndex(today);
  const horizon =
    (Number(next.day.slice(0, 4)) - Number(m.slice(0, 4))) * 12 +
    Number(next.day.slice(5, 7)) -
    Number(m.slice(5, 7)) +
    1;
  if (horizon > 120 || !Number.isFinite(count)) return null;
  const bills = [...overdue(db, today), ...upcoming(db, today, horizon)].filter(
    (b) => b.date < next.day,
  );
  const due = sum(bills.map((b) => b.price));
  // Keep the full schedule for forecasts. Only unpaid occurrences through
  // today reduce spendable cash. Paid occurrences already affect the wallet.
  const dueBills = bills.filter((b) => b.date <= today);
  const dueNow = sum(dueBills.map((b) => b.price));
  const accounts = totals(db);
  if (!db.confirmed || !accounts) return null;
  const available = cash === null ? accounts.spendable : cents(cash);
  const protectedMinor =
    (db.protectedMinor ?? 0) + (db.pendingMinor ?? 0) + (db.bufferMinor ?? 0);
  const freeMinor = available - cents(dueNow) - protectedMinor - cents(purchase);
  const perDay = major(Math.floor(Math.max(0, freeMinor) / count));
  return {
    next,
    flexible,
    count,
    bills,
    due,
    dueNow,
    dueBills,
    balances: major(available),
    protected: major(protectedMinor),
    reviewHold: cash === null && (db.protectedMinor || 0) > Math.max(available, assigned(db)) ? major(db.protectedMinor - assigned(db)) : 0,
    savings: major(db.protectedMinor ?? 0),
    pending: major(db.pendingMinor ?? 0),
    buffer: major(db.bufferMinor ?? 0),
    free: major(freeMinor),
    perDay,
  };
}

export function guidance(db, today, f = forecast(db, today)) {
  const l = ledger(db, today.slice(0, 7), today);
  const money = (v) => fmt(v, db.currency, false, db.locale);
  const over = l.used
    .map((v, i) => ({ i, over: round(v - l.limits[i]) }))
    .sort((a, b) => b.over - a.over)[0];
  if (!f)
    return {
      mood: "calm",
      text: "Set a pay schedule to see your daily budget.",
      action: "Income",
    };
  if (f.free < 0)
    return {
      mood: "concerned",
      text: `You’re ${money(-f.free)} short after bills. Review due dates before spending more.`,
      action: "Bills",
    };
  if (over.over > 0)
    return {
      mood: "concerned",
      text: `${db.names[over.i]} is ${money(over.over)} over plan. Move money from a category with room.`,
      action: "Move",
    };
  const soon = f.bills[0];
  if (soon && dayIndex(soon.date) - dayIndex(today) <= 3)
    return {
      mood: "calm",
      text: `${soon.name} ${soon.date < today ? "was due" : soon.date === today ? "is due today" : "is due"}${soon.date === today ? "" : " " + short(soon.date)}. ${money(soon.price)} ${soon.date > today ? 'will reduce Safe to spend on its due date' : 'is included in today’s deductions'}.`,
      action: "Bills",
    };
  const goal = db.goals.find((g) => saved(g) < g.target);
  if (db.focus === "Save more" && l.available > 0)
    return {
      mood: "happy",
      text: goal
        ? `You can put ${money(Math.min(l.available, round(goal.target - saved(goal))))} toward ${goal.name} from your savings plan.`
        : `Your plan allocates ${money(l.available)}. Set a goal to track where it goes.`,
      action: "Goals",
    };
  const recent = l.spentRows.filter(
    (t) => !t.bill && dayIndex(today) - dayIndex(t.day) < 7 && t.cat !== 0,
  );
  const pace = round(sum(recent.map((t) => t.amount)) / Math.min(7, l.until));
  if (pace > f.perDay && recent.length >= 2)
    return {
      mood: "calm",
      text: `Recent spending outside housing and bill payments averages ${money(pace)} a day. Aim for ${money(f.perDay)} to stay in plan.`,
      action: "Activity",
    };
  return {
    mood: "encouraging",
    text: `Aim for ${money(f.perDay)} a day to stretch your money across the plan. Savings are already set aside.`,
    action: "Forecast",
  };
}

export function upcoming(db, today, months = 2) {
  const m = today.slice(0, 7);
  return Array.from({ length: months }, (_, i) => shift(m, i)).flatMap(
    (month) =>
      ledger(db, month, today).pending.map((b) => ({
        ...b,
        date: stamp(month, b.day),
      })),
  );
}

export function overdue(db, today) {
  if (!db.confirmedFrom) return [];
  const month = today.slice(0, 7),
    missed = [];
  for (const bill of db.bills) {
    let period = bill.start > db.confirmedFrom ? bill.start : db.confirmedFrom;
    while (period < month && (!bill.end || bill.end > period)) {
      for (const b of occurrences(bill, period)) {
        if (
          !db.rows.some(
            (t) =>
              t.bill === b.id &&
              (t.period || t.day.slice(0, 7)) === (b.occurrence || period),
          )
        )
          missed.push({ ...b, date: stamp(period, b.day), period });
      }
      period = shift(period, 1);
    }
  }
  return missed.sort((a, b) => a.date.localeCompare(b.date));
}
