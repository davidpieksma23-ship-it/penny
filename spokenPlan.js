import { categoryChanges } from "./categories.js";
import { forecast, ledger, valid } from "./data.js";
import { balance, cents, major } from "./wallet.js";

const labels = {
  rent: "Housing",
  housing: "Housing",
  food: "Groceries",
  groceries: "Groceries",
  water: "Bills",
  internet: "Bills",
  wifi: "Bills",
  electricity: "Bills",
  power: "Bills",
  bills: "Bills",
  transport: "Transport",
  fare: "Transport",
  fuel: "Transport",
  fun: "Fun",
  miscellaneous: "Miscellaneous",
  airtime: "Bills",
  school: "Education",
  medical: "Health",
  insurance: "Bills",
  gas: "Bills",
};
const cost = new RegExp(
  "\\b(" +
    Object.keys(labels).join("|") +
    ")\\s*(?:(?:which is|is|of|at|for|bill|or|costs|will be)\\s+|[:=]\\s*)*(\\d+(?:\\.\\d{1,2})?)(?![\\d%]|\\.\\d)",
  "gi",
);
const request =
  /\b(?:make|generate|build|create|prepare|give|design|draft|plan)(?: me)? (?:a |my |the )?(?:monthly )?budget\b/i;
const retry =
  /\b(?:remove|ignore|strip|drop|forget|use|work with|try again|recalculate|redo)\b.*\b(?:symbol|previous|shared|above|earlier|again|amounts?|figures?|details?|information|that|it)/i;
const sum = (values) => values.reduce((n, v) => n + v, 0);
const error = (title) => ({ title, lines: [] });
const note =
  "These are monthly targets. No money moved and no bill dates were assumed.";

export function spokenText(input, currency, ignoreSymbol = false) {
  let text = input
    .trim()
    .replace(/\bmy(?:\s+(?:y|my))+\s+/gi, "my ")
    .replace(/[’]/g, "'")
    .replace(/(\d),(?=\d{3}\b)/g, "$1");
  if (currency === "KES") {
    text = text.replace(
      /\b(?:kenya[n]? shillings?|shillings?|kshs?\.?|kes)(?=\s|\d|[.,;]|$)/gi,
      " KES ",
    );
    // A local currency explicitly attached to that number outranks a dictation symbol.
    text = text.replace(/\$\s*(\d+(?:\.\d+)?)\s*KES\b/gi, "$1 KES");
    if (ignoreSymbol) text = text.replace(/\$(?=\s*\d)/g, "");
    text = text.replace(/\bKES\b/gi, " ");
  }
  if (currency === "USD") text = text.replace(/\$(?=\s*\d)/g, "");
  return text
    .replace(
      /\b(?:z\s*d\s+)?z\s*i\s*i\s*d\s*i(?:\s+(?:money market fund|mmf))?\b/gi,
      "Ziidi",
    )
    .replace(/\bm[\s-]*pesa\b/gi, "M-PESA")
    .replace(
      /\b(?:other expenses (?:which )?(?:are |of )?miscellaneous|other expenses|misc)\b/gi,
      "miscellaneous",
    )
    .replace(/\s+/g, " ")
    .trim()
    .replace(
      /(\S) (?:and )?(?=i have \d+|(?:\d+(?:\.\d+)?) (?:on|in) (?:my )?[\p{L}])/giu,
      "$1; ",
    )
    .replace(/\bi have; /gi, "I have ")
    .replace(/[,;] *;/g, ";")
    .replace(/\band; /gi, "and ");
}

// Work only from the current thread's user-supplied figures. Never treat an AI
// answer or a hypothetical withdrawal as a new account balance.
export function spokenPlan(db, today, input, previous, parse) {
  const prior = previous?.draft;
  if (
    prior?.confirmFund &&
    /^(?:yes|yes[, ]+ziidi|ziidi|i meant ziidi|it['’]s ziidi)[.! ]*$/i.test(
      input.trim(),
    )
  ) {
    return spokenPlan(
      db,
      today,
      prior.source.replace(/\b(?:CD|ZD) money market fund\b/i, "Ziidi"),
      undefined,
      parse,
    );
  }
  const reuse = retry.test(input) && !/\d/.test(input);
  const last = reuse ? prior?.source || previous?.question : null;
  const original = last || input;
  const text = spokenText(
    original,
    db.currency,
    reuse && /symbol/i.test(input),
  );
  const correction =
    prior &&
    /^(?:i have |my |[\d,.]+ (?:on|in) )/i.test(text) &&
    !request.test(text);
  if (
    !correction &&
    !request.test(text) &&
    !/\b(?:these are|here are) my (?:bills|expenses)\b/i.test(text)
  ) {
    if (text !== input.trim() || last) return parse(db, today, text, previous);
    return null;
  }
  if (
    /\b(?:what if|don't|do not|hypothetically|yesterday|already paid)\b/i.test(
      text,
    )
  )
    return null;
  if (/\badd (?:a )?(?:bill|goal|subscription)\b/i.test(text))
    return parse(db, today, text, previous);
  const items = [];
  let body = text.replace(cost, (whole, label, value, offset) => {
    if (!valid(value, true)) return whole;
    items.push({ name: label.toLowerCase(), amount: cents(+value), offset });
    return " ";
  });
  if (!items.length && correction) {
    const replacement = parse(db, today, text, previous);
    if (!replacement?.change?.wallets)
      return {
        ...error(
          "Please confirm just the account names and balances. Your expense list is still here.",
        ),
        draft: prior,
      };
    // Replace the dictated balances while keeping the entire expense section.
    return spokenPlan(
      db,
      today,
      text + "; these are my bills " + prior.expenses,
      undefined,
      parse,
    );
  }
  if (!items.length)
    return text !== input.trim() || last
      ? parse(db, today, text, previous)
      : null;
  const first = items[0].offset;
  const expenses = text.slice(first);
  const draft = { source: original, expenses };
  const money = (n) =>
    db.currency +
    " " +
    major(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const listed = sum(items.map((x) => x.amount));
  const summary = items.map((x) => x.name + " " + money(x.amount)).join(", ");
  const ask = (msg) => ({
    ...error(msg + " I kept " + summary + " (" + money(listed) + ")."),
    draft,
  });
  if (
    /[$€£]|\b(?:KES|USD|EUR|GBP|UGX|TZS|dollars?|euros?|pounds?|shillings?)\b/i.test(
      text,
    )
  )
    return ask(
      "Which amounts are in " +
        db.currency +
        "? I won't convert mixed currencies.",
    );
  if (new Set(items.map((x) => x.name)).size !== items.length)
    return error(
      "I heard a repeated expense. Give one monthly amount for each item.",
    );
  const goal =
    /\b(?:save more|increase (?:my )?savings|prioriti[sz]e savings)\b/i.test(
      text,
    );
  const tail = body.search(request);
  if (tail >= 0) {
    const instruction = body.slice(tail);
    if (
      /\d/.test(instruction) ||
      /\b(?:transfer|withdraw|delete|except|exclude|ignore|without)\b/i.test(
        instruction,
      )
    )
      return error(
        "I found additional instructions. Please separate the spending list from the other changes.",
      );
    body = body.slice(0, tail);
  }
  body = body
    .replace(
      /\b(?:(?:these|here) are )?(?:my )?(?:monthly )?(?:bills|expenses)(?: are)?\b/gi,
      " ",
    )
    .replace(/\b(?:my )?subscriptions? (?:are|is)\b/gi, " ")
    .replace(/\bmy(?=\s*(?:[,.;]|and\b|my\b|$))/gi, " ")
    .replace(/\b(?:and|then|also)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[ ,;.]+|[ ,;.]+$/g, "");
  if (/\b(?:CD|ZD) money market fund\b/i.test(body)) {
    draft.confirmFund = true;
    return ask(
      "Did you mean Ziidi by the money market fund? Reply “Ziidi” to confirm or tell me the corrected balances.",
    );
  }
  if (/\b(?:money market fund|mmf)\b/i.test(body) && !/\bZiidi\b/i.test(body))
    return ask("Please confirm which account holds the savings.");
  const accounts = body ? parse(db, today, body) : null;
  if (
    body &&
    (!accounts?.change?.wallets ||
      accounts.change.wishes ||
      accounts.change.bills ||
      accounts.change.goals ||
      accounts.change.plans)
  )
    return ask(
      "I couldn't separate “" + body + "”. Please confirm your balances.",
    );
  const change = { ...accounts?.change },
    next = { ...db, ...change };
  const f = forecast(next, today);
  if (!f) return ask("How much do you currently have in each account?");
  const month = today.slice(0, 7);
  const categories = next.names.slice(0, -1);
  const amounts = new Map();
  for (const item of items) {
    const name = labels[item.name];
    let i = categories.findIndex(
      (n) =>
        n.toLowerCase() === item.name || n.toLowerCase() === name.toLowerCase(),
    );
    if (i < 0) {
      i = categories.length;
      categories.push(name);
    }
    amounts.set(i, (amounts.get(i) || 0) + item.amount);
  }
  const lines = [
    ...(accounts?.lines || []),
    ...items.map((i) => i.name + " · " + money(i.amount)),
  ];
  if (categories.length > next.names.length - 1) {
    const extra = categories.slice(next.names.length - 1);
    Object.assign(
      change,
      categoryChanges(next, categories, next.categoryIcons || []),
    );
    if (next.weekPlan)
      change.weekPlan = {
        ...next.weekPlan,
        amounts: [...next.weekPlan.amounts, ...extra.map(() => 0)],
      };
    lines.push("Add categories · " + extra.join(", "));
  }
  const ready = { ...next, ...change },
    l = ledger(ready, month, today);
  const limits = l.used.map((v, i) => {
    const scheduled = sum(
      l.pending.filter((b) => (b.cat ?? 3) === i).map((b) => cents(b.price)),
    );
    return Math.max(
      amounts.get(i) ?? cents(l.limits[i]),
      Math.max(0, cents(v)) + scheduled,
    );
  });
  const spent = sum(l.used.map((n) => Math.max(0, cents(n))));
  const cash =
    cents(f.free) +
    sum(
      f.dueBills
        .filter((b) => b.date.startsWith(month))
        .map((b) => cents(b.price)),
    );
  const need = sum(limits) - spent;
  const savings = goal
    ? Math.max(0, cash - need, cents(l.reserve - l.available))
    : cents(l.reserve);
  const short = Math.max(0, need + savings - cash);
  const fund = ready.wallets.find(
    (w) => !w.spendable && /^ziidi$/i.test(w.name),
  );
  const message = [
    "Expenses listed · " + money(listed),
    "Spendable after reserves and overdue amounts · " + money(cash),
  ];
  if (need !== listed)
    message.push(
      "Remaining planned costs including existing commitments · " + money(need),
    );
  if (short) {
    message.push(
      "Plan gap · " + money(short) + ". This is a target, not a charge.",
    );
    const misc = items.find((i) => i.name === "miscellaneous");
    if (misc)
      message.push(
        "If you halve miscellaneous spending, the gap falls to " +
          money(Math.max(0, short - Math.floor(misc.amount / 2))) +
          ".",
      );
    if (fund) {
      const available = Math.max(
        0,
        balance(ready, fund.name) - (fund.held || 0),
      );
      message.push(
        "Ziidi stays separate. Using " +
          money(available) +
          " would leave a gap of " +
          money(Math.max(0, short - available)) +
          ".",
      );
    }
    message.push(
      "What income do you expect before the bills are due? Check rent and food first.",
    );
  } else message.push("Savings target · " + money(savings) + ".");
  lines.push(...message, note);
  if (next.frequency !== "No fixed income" && short)
    return ask(
      "This plan is short by " +
        money(short) +
        ". Check the amount of expected pay before replacing a salary plan.",
    );
  change.plans = { ...ready.plans, [month]: [...limits, savings].map(major) };
  lines.push(
    "Replace " + month + " limits",
    ...change.plans[month].map(
      (n, i) => ready.names[i] + " · " + money(cents(n)),
    ),
  );
  return {
    db,
    today,
    title: "Monthly budget · " + money(listed) + " listed",
    lines,
    change,
    draft,
    answer: message.join("\n"),
  };
}
