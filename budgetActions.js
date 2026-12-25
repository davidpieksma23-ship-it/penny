import { ledger, forecast, uid, sum, round, days } from "./data.js";
import { balance, cents, major } from "./wallet.js";

export const codes = "USD EUR GBP KES NGN ZAR GHS INR CAD AUD UGX TZS".split(
  " ",
);
const key = (s) => s.trim().toLowerCase();
export function review(db, today) {
  const m = today.slice(0, 7),
    l = ledger(db, m, today),
    f = forecast(db, today),
    plan = db.plans[m] || db.base;
  const floor = l.used.map((used, i) =>
    Math.max(
      0,
      cents(used) +
        cents(
          sum(l.pending.filter((b) => (b.cat ?? 3) === i).map((b) => b.price)),
        ) -
        cents(l.carry[i]),
    ),
  );
  floor.push(Math.max(0, cents(l.reserve - l.available)));
  const gaps = floor.map((v, i) => Math.max(0, v - cents(plan[i])));
  const tight = f?.free < 0 || l.remaining < l.due || gaps.some(Boolean);
  const fast = !tight && l.spent > l.budget * (l.until / days(m) + 0.15);
  const title =
    f?.free < 0
      ? f.flexible ? "Cash shortfall" : "Cash shortfall before payday"
      : tight
        ? "Review your limits"
        : fast
          ? "Spending ahead of pace"
          : !f
            ? "Confirm your balance"
            : "Within your limits";
  return { m, l, f, plan, floor, gaps, tight, fast, title };
}
export function propose(db, today, input, draft) {
  const q = key(input)
      .replace(/[.!]$/, "")
      .replace(
        new RegExp(
          "\\b" +
            (db.currency === "KES"
              ? "(?:kes|kshs?)"
              : codes.includes(db.currency)
                ? db.currency
                : "USD") +
            "[ ]*(?=[0-9])",
          "i",
        ),
        "",
      ),
    { m, l, plan, floor, gaps, fast, f } = review(db, today);
  const wallets = (db.wallets || []).map((w) => w.name),
    names = db.names;
  const preview = (title, lines, change) => ({
    title,
    lines,
    change,
    db,
    today,
  });
  const error = (title) => ({ title, lines: [] });
  const match = q.match(
    /^(?:set|change|switch) (?:my )?currency (?:to )?([a-z]{3})$/,
  );
  if (match)
    return codes.includes(match[1].toUpperCase())
      ? preview(
          "Change currency",
          [
            db.currency + " → " + match[1].toUpperCase(),
            "All amounts keep their numbers. This changes the currency label across your entire budget without converting prices.",
          ],
          { currency: match[1].toUpperCase() },
        )
      : error("Choose a supported currency in Settings.");
  const number = "((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:[.][0-9]{1,2})?)";
  const parse = (v) => Number(v.replaceAll(",", ""));
  const valid = (n) => n > 0 && n <= 1e10;
  const create = q.match(
    new RegExp(
      "^(?:(?:create|make|build) (?:a |my )?(?:monthly )?(?:budget|plan|budget plan) for|(?:update|set|change) (?:my )?(?:monthly )?income to) " +
        number +
        "$",
    ),
  );
  const move = q.match(
    new RegExp("^(?:move|transfer) " + number + " from (.+) to (.+)$"),
  );
  const replan =
    /^(?:fix|adjust|rebalance|repair) (?:my |the )?(?:budget|plan)$/.test(q);
  let next = plan.map(cents);
  if (create || replan) {
    const total = create ? parse(create[1]) : sum(plan);
    if (!valid(total)) return error("Enter a positive monthly amount.");
    let room = cents(total) - sum(floor);
    if (room < 0)
      return error(
        "Committed spending exceeds this plan by " +
          db.currency +
          " " +
          major(-room) +
          ". Review unpaid bills before cutting limits.",
      );
    if (replan) {
      let gap = sum(gaps);
      const protect = !gap && (fast || f?.free < 0);
      if (protect)
        gap =
          f?.free < 0
            ? cents(-f.free)
            : Math.max(1, cents(l.spent - (l.budget * l.until) / days(m)));
      const target = gap;
      if (!gap)
        return error(
          "No category deficits to cover. Keep unused money for upcoming costs.",
        );
      for (const [i, n] of names.entries()) {
        if (
          !/^(fun|entertainment|shopping|leisure|dining out)$/i.test(n) ||
          i === names.length - 1
        )
          continue;
        const take = Math.min(gap, Math.max(0, next[i] - floor[i]));
        next[i] -= take;
        gap -= take;
      }
      if (protect && target > gap) {
        next[next.length - 1] += target - gap;
        gap = 0;
      }
      if (gap)
        return error(
          "Flexible limits can’t cover the gap. Pause optional spending and review upcoming bills. Keep essentials protected.",
        );
      next = next.map((v, i) => v + gaps[i]);
    } else {
      const weights = next.map((n, i) => Math.max(0, n - floor[i])),
        den = sum(weights);
      next = floor.map(
        (v, i) => v + (den ? Math.floor(room * (weights[i] / den)) : 0),
      );
      next[next.length - 1] += cents(total) - sum(next);
    }
  } else if (move) {
    const amount = parse(move[1]),
      a = move[2],
      b = move[3];
    if (!valid(amount) || a === b)
      return error(
        "Choose a positive amount and two different accounts or categories.",
      );
    const from = wallets.find((w) => key(w) === a),
      to = wallets.find((w) => key(w) === b);
    if (from && to) {
      if (balance(db, from) < cents(amount))
        return error("The source wallet has insufficient funds.");
      return preview(
        "Record wallet transfer",
        [
          db.currency + " " + amount + " · " + from + " → " + to,
          "Ledger entry only. No bank payment will be made.",
        ],
        {
          rows: [
            {
              id: uid(),
              cat: -2,
              day: today,
              name: "Transfer to " + to,
              method: from,
              to,
              amount,
              note: "",
            },
            ...db.rows,
          ],
        },
      );
    }
    const i = names.findIndex((n) => key(n) === a),
      j = names.findIndex((n) => key(n) === b);
    if (i < 0 || j < 0)
      return error("Use two tracked wallet names or two category names.");
    next[i] -= cents(amount);
    next[j] += cents(amount);
    if (next[i] < floor[i])
      return error("That would use funds already committed.");
  } else {
    const edit = q.match(
      new RegExp(
        "^(?:update|edit|change) (expense|income) (.+) to " + number + "$",
      ),
    );
    if (edit) {
      const amount = parse(edit[3]),
        rows = l.rows.filter(
          (t) =>
            key(t.name) === edit[2] &&
            (edit[1] === "expense" ? t.cat >= 0 : t.cat === -1),
        );
      const t = rows[0];
      if (
        !valid(amount) ||
        rows.length !== 1 ||
        t.bill ||
        t.refund ||
        t.splitId ||
        t.to
      )
        return error("Choose a single ordinary entry in Activity to edit.");
      return preview(
        "Edit " + t.name,
        [
          t.day + " · " + t.method,
          db.currency + " " + t.amount + " → " + amount,
        ],
        { rows: db.rows.map((r) => (r === t ? { ...r, amount } : r)) },
      );
    }
    const log = q.match(
      new RegExp(
        "^(i spent|spent|log|add expense|i received|received|add income) " +
          number +
          "(?: (?:for |on |from )?(.+))?$",
      ),
    );
    if (!draft && !log) return null;
    const income = draft ? draft.income : /received|income/.test(log[1]),
      amount = draft ? draft.amount : parse(log[2]),
      name = draft ? draft.name.trim() : log[3] || (income ? "Income" : "");
    const method = draft?.method || wallets[0],
      cat = income
        ? -1
        : (draft?.cat ??
          names.slice(0, -1).findIndex((n) => key(n) === key(name)));
    if (
      !wallets.includes(method) ||
      !valid(amount) ||
      !name ||
      (!income && (cat < 0 || cat >= names.length - 1))
    )
      return error(
        "Choose a tracked wallet, amount and purpose. For expenses use an exact category name.",
      );
    const row = {
      id: uid(),
      day: draft?.day || today,
      method,
      amount,
      cat,
      name,
      note: "",
      sourceId: draft?.id,
    };
    if (row.sourceId && db.rows.some((t) => t.sourceId === row.sourceId))
      return error("Already recorded.");
    const rows = [row, ...db.rows],
      after = review({ ...db, rows }, today);
    return preview(
      income ? "Record income" : "Record expense",
      [
        row.day + " · " + name,
        method + " · " + db.currency + " " + amount,
        ...(income
          ? []
          : [
              names[cat],
              after.tight
                ? "⚠ Stop optional spending. Review your plan before buying more."
                : after.title,
            ]),
        ...(db.rows.some(
          (t) =>
            t.day === row.day && t.amount === amount && t.method === method,
        )
          ? ["Possible duplicate. Check Activity first."]
          : []),
      ],
      { rows },
    );
  }
  const values = next.map(major);
  return preview(
    create
      ? "Monthly plan · " + db.currency + " " + sum(values)
      : "Adjust " + m + " limits",
    [
      ...values.map((v, i) => names[i] + "   " + plan[i] + " → " + v),
      create
        ? "Updates expected monthly income and future defaults. Existing custom months stay as set. No cash added."
        : "This month only. Your cash balance stays the same.",
    ],
    {
      plans: { ...db.plans, [m]: values },
      ...(create ? { base: values, planned: true } : {}),
    },
  );
}
export function applyProposal(p, current, today) {
  if (!p?.change || today !== p.today) return null;
  for (const k of [
    "currency",
    "rows",
    "plans",
    "debts",
    "accounts",
    "base",
    "bills",
    "goals",
    "wallets",
    "wishes",
    "weekPlan",
    "categoryIcons",
    "frequency",
    "confirmed",
    "mobileLedger",
    "names",
    "rollFrom",
    "planned",
    "protectedMinor",
    "pendingMinor",
    "bufferMinor",
  ])
    if (current[k] !== p.db[k]) return null;
  return p.change;
}
