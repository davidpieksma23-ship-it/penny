import { spokenPlan } from "./spokenPlan.js";
import {
  defaults,
  flexibleIncome,
  forecast,
  ledger,
  uid,
  valid,
  shift,
  stamp,
} from "./data.js";
import { balance, cents, major, reconcile } from "./wallet.js";
import { later } from "./projections.js";
import { serviceKey, services } from "./mobileServices.js";

const key = (name) => name.trim().toLowerCase().replace(/[- ]/g, "");
const amount = "(\\d+(?:\\.\\d{1,2})?)";
const match = (text, pattern) =>
  text.match(new RegExp("^" + pattern + "$", "i"));
const fail = (title) => ({ title, lines: [] });
const example =
  "Try “I have 2000 in Zed, 500 in M-PESA, make a budget with 300 for transport”.";
const buy =
  "(?:i (?:need|want|plan|would like) to buy|add to my wish list|save for later) (?:a |an )?";
const command =
  "(?:(?:make|create|build|generate|plan|prepare|set up|give)(?: me)? (?:a |my |an )?(?:monthly )?(?:budget|spending plan)|budget (?:my money|for me)|plan my money)";

// Parse only explicit instructions. No model-generated text can mutate a ledger.
export function chatPlan(db, today, input, previous) {
  // Normalize dictation only inside the request, never in amounts or account names.
  const request = input
    .trim()
    .replace(
      /\b(make|create|build|prepare|generate|give|draft|design|plan)\s+me[.,]+\s*(?=a\s+(?:monthly\s+)?budget\b)/gi,
      "$1 me ",
    )

    .replace(
      /\b(budget(?:\s+for me)?)\s+for\s+(?:a|one|1|the|this)\s+month\b/gi,
      "$1",
    );
  const simple =
    /^(?:hey\s+)?(?:penny[,.]?\s+)?(?:please\s+)?(?:(?:can|could|would)\s+you\s+(?:please\s+)?)?(?:make|create|build|prepare|generate|give|draft|design|plan|set up)(?:\s+me)?\s+(?:(?:a|my|the)\s+)?(?:monthly\s+)?budget(?:\s+for me)?(?:[,\s]+please)?[.!?]*$/i;
  if (simple.test(request)) {
    const result = parsePlan(db, today, "make a budget");
    if (result?.needsBalance)
      return {
        answer:
          "How much do you have available for this month, and in which account? For example, “5,000 in M-PESA”.",
        draft: { monthlyStart: true },
      };
    return result;
  }
  if (previous?.draft?.monthlyStart) {
    const reply = request.replace(/[.!]+$/, "");
    if (/^(?:i have )?(?:(?:kes|kshs?)\s*)?[\d,.]+$/i.test(reply))
      return {
        answer: "Which account holds that amount?",
        draft: { monthlyStart: true, amount: reply.replace(/^i have /i, "") },
      };
    const amount = previous.draft.amount;
    const balances =
      amount &&
      (/^(?:m[- ]?pesa|cash|checking|ziidi|bank|savings)$/i.test(reply) ||
        db.accounts?.some((name) => name.toLowerCase() === reply.toLowerCase()))
        ? amount + " in " + reply
        : reply;
    if (
      /^(?:i have )?(?:(?:kes|kshs?)\s*)?[\d,.]+ (?:in|on) /i.test(balances) &&
      !/\bbudget\b/i.test(balances)
    )
      return parsePlan(
        db,
        today,
        "I have " + balances.replace(/^i have /i, "") + "; make a budget",
      );
    previous = undefined;
  }
  input = request;
  return (
    spokenPlan(db, today, input, previous, parsePlan) ??
    parsePlan(db, today, input, previous)
  );
}
function parsePlan(db, today, input, previous) {
  let text = input
    .trim()
    .replace(/[.!]+$/, "")
    .replace(/’/g, "'")
    .replace(/\bI've got\b/gi, "I have")
    .replace(/\n+/g, "; ")
    .replace(/\s+/g, " ");
  if (
    previous?.answer?.startsWith("What price should I use for ") &&
    /^(?:(?:kes|ksh|it costs|it is|about)\s*)*[\d,.]+$/i.test(text)
  ) {
    const item = previous.answer
      .slice("What price should I use for ".length)
      .split("? Reply")[0];
    const pos = previous.question.toLowerCase().lastIndexOf(item.toLowerCase());
    if (pos < 0) return fail(example);
    const end = pos + item.length;
    return chatPlan(
      db,
      today,
      previous.question.slice(0, end) +
        " for " +
        text.replace(/^(?:it costs|it is|about) /i, "") +
        previous.question.slice(end),
    );
  }
  if (
    !/^(?:please |penny,? )?(?:add (?:a )?(?:bill|subscription|goal) |i have |my .+ (?:has|balance)|(?:create|add|set|open) (?:an? |my )?(?:account|wallet)|i (?:need|want|would like|plan) to buy |add to my wish list|save for later|(?:make|build|create|prepare|generate|give|budget|plan|set up) .*(?:budget|money|spending plan|for me)|\d[\d,.]* (?:in|on) )/i.test(
      text,
    )
  )
    return null;
  if (/^i have /i.test(text) && !/\b(?:in|on|cash|budget)\b/i.test(text))
    return null;
  if (
    /\?/.test(text) ||
    /\b(?:if|could afford|already paid|yesterday|don't|do not)\b/i.test(text)
  )
    return null;
  if (/[$€£]/.test(text))
    return fail("Use amounts in " + db.currency + " without currency symbols.");
  const codes =
    text.match(/\b(?:kes|kshs?|usd|eur|gbp|ugx|tzs|ngn|zar)(?=\b|\d)/gi) || [];
  if (
    codes.some(
      (c) => (/^ksh/i.test(c) ? "KES" : c.toUpperCase()) !== db.currency,
    )
  )
    return fail(
      "Your budget uses " + db.currency + ". Enter amounts in that currency.",
    );
  text = text
    .replace(/\b(?:kes|kshs?|usd|eur|gbp|ugx|tzs|ngn|zar)\s*(?=\d)/gi, "")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/^(?:penny,? |please )/i, "")
    .replace(
      /\b(?:i want to |i need to )?save (\d+(?:\.\d{1,2})?%?)(?=\s|$|[,;])/gi,
      "$1 for savings",
    )
    .replace(
      /\b(?:make|create|build|generate) (?:me )?(?:a |my )?budget (?:from|based on|using) (?:my |these |the )?(?:available |current )?(?:balances|accounts|money|cash)\b/gi,
      "make a budget",
    )
    .replace(/\b(budget|spending plan) (?:with|including) /gi, "$1; ");
  const parts = text
    .split(/\s*(?:[,;\n]|\.(?=\s)|\b(?:and then|and|then|plus|also)\b)\s*/i)
    .filter(Boolean);
  const change = {},
    lines = [],
    seen = new Set(),
    allocations = new Map(),
    percentages = new Map();
  let budget = false,
    cap = null,
    priority = -1;
  const month = today.slice(0, 7),
    money = (n) => db.currency + " " + major(n).toFixed(2);
  const category = (name) => {
    const normalized = key(name);
    const alias = {
      food: "groceries",
      rent: "housing",
      travel: "transport",
      saving: "savings",
      entertainment: "fun",
    };
    return db.names.findIndex(
      (n) => key(n) === normalized || key(n) === alias[normalized],
    );
  };
  for (const part of parts) {
    const q = part.trim().replace(/^(?:please|also|then) /i, "");
    if (!q) continue;
    const bill = match(
      q,
      "(?:add (?:a )?)?(bill|subscription) (.+?) (?:of |for )?" +
        amount +
        " (?:due |due on |on )(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: every month| monthly)?",
    );
    if (bill) {
      const [, kind, name, price, day] = bill;
      const list = change.bills || db.bills;
      if (
        !valid(price) ||
        +day < 1 ||
        +day > 31 ||
        list.some((b) => key(b.name) === key(name))
      )
        return fail(
          "Check the bill name, price and due day. Use a unique name.",
        );
      const start = stamp(month, +day) < today ? shift(month, 1) : month;
      change.bills = [
        ...list,
        {
          id: uid(),
          name,
          day: +day,
          start,
          price: +price,
          subscription: kind.toLowerCase() === "subscription",
        },
      ];
      lines.push(
        "Monthly " +
          kind +
          " · " +
          name +
          " · " +
          money(cents(+price)) +
          " from " +
          stamp(start, +day),
      );
      continue;
    }
    const goal = match(
      q,
      "(?:add (?:a )?)?goal (.+?) (?:of |for )?" +
        amount +
        " in (\\d{1,3}) months?",
    );
    if (goal) {
      const [, name, target, months] = goal;
      const list = change.goals || db.goals;
      if (
        !valid(target) ||
        +months < 1 ||
        +months > 120 ||
        list.some((g) => key(g.name) === key(name))
      )
        return fail(
          "Give a new goal name, a positive target and 1–120 months.",
        );
      change.goals = [
        ...list,
        {
          id: uid(),
          name,
          target: +target,
          initial: 0,
          monthly: major(Math.ceil(cents(+target) / +months)),
          deadline: shift(month, +months),
          deposits: [],
        },
      ];
      lines.push(
        "Goal · " +
          name +
          " · " +
          money(cents(+target)) +
          " in " +
          months +
          " months · no deposit",
      );
      continue;
    }
    let m = match(q, "(?:i have )?" + amount + " (?:in|on) (?:my )?(.+?)");
    let name = m?.[2],
      value = m?.[1];
    if (!m) {
      m =
        match(
          q,
          "(?:my )?(.+?) (?:has|balance is|balance|contains|has a balance of) " +
            amount,
        ) ||
        match(
          q,
          "(?:create|open|add|set) (?:an? |my )?(?:account|wallet) (?:called |named )?(.+?) (?:with|to|at) " +
            amount,
        ) ||
        match(q, "(?:i have )?(cash) " + amount);
      if (m) [, name, value] = m;
      else if ((m = match(q, "(?:i have )?" + amount + " (cash)")))
        [, value, name] = m;
    }
    if (m) {
      name = name.replace(/ (?:account|wallet)$/i, "").trim();
      if (
        !name ||
        !valid(value, true) ||
        !/^[\p{L}][\p{L}\p{N} .'-]{0,39}$/u.test(name) ||
        /\b(?:for|with|but|buy|spend|budget|from|to)\b/i.test(name)
      )
        return fail(example);
      const service = serviceKey(name);
      const wallets = change.wallets || db.wallets || [];
      const old = wallets.find(
        (w) =>
          key(w.name) === key(name) ||
          (service && w.id && db.mobileLedger?.[service] === w.id),
      );
      name =
        old?.name ||
        db.accounts.find((n) => key(n) === key(name)) ||
        services[service] ||
        name;
      if (seen.has(key(name)))
        return fail("Give one current balance for " + name + ".");
      seen.add(key(name));
      if (old?.archived || cents(+value) < (old?.held || 0))
        return fail(
          "Check the archived status or protected amount for " + name + ".",
        );
      const savings =
        (service && service !== "mpesa") || /\bsavings\b/i.test(name);
      const before = old ? balance({ ...db, wallets }, name) : null;
      change.wallets = reconcile(
        { ...db, wallets },
        name,
        +value,
        old?.spendable ?? !savings,
        old?.kind ?? (savings ? "Savings" : service ? "Mobile money" : "Bank"),
      );
      change.accounts = [
        ...new Set([
          ...(change.accounts ||
            (!db.confirmed && !db.rows.length && !db.wallets?.length
              ? []
              : db.accounts)),
          name,
        ]),
      ];
      if (!db.confirmed) {
        change.confirmed = true;
        change.confirmedFrom = month;
        change.protectedMinor = db.protectedMinor ?? 0;
      }
      if (!db.planned) {
        change.started = month;
        change.frequency = flexibleIncome;
        change.planned = true;
        if (!db.confirmed) change.base = db.names.map(() => 0);
      }
      lines.push(
        (old ? "Update " : "Create ") +
          name +
          " · " +
          (old ? money(before) + " → " : "") +
          money(cents(+value)) +
          (change.wallets.at(-1).spendable ? "" : " · savings"),
      );
      continue;
    }
    m = match(q, buy + "(.+?) (?:for|at|worth|costing|that costs) " + amount);
    if (m) {
      const [, item, price] = m;
      if (!valid(price) || item.length > 70)
        return fail("Give a short item name and a positive price.");
      const list = change.wishes || db.wishes || [];
      if (list.some((w) => key(w.name) === key(item)))
        return fail(
          item +
            " is already on your wish list. Check it before adding another.",
        );
      change.wishes = [
        { id: uid(), name: item, price: cents(+price), date: later(today, 1) },
        ...list,
      ];
      lines.push(
        "Wish list · " +
          item +
          " · " +
          money(cents(+price)) +
          " · review tomorrow, no charge",
      );
      continue;
    }
    if ((m = match(q, buy + "(.+)")))
      return fail(
        "What price should I use for " +
          m[1] +
          "? Reply with the amount in " +
          db.currency +
          ".",
      );
    if (
      (m = match(
        q,
        command +
          "(?: for me)?(?: (?:for|of|using) " +
          amount +
          "| (?:for this month|using my balances|from my accounts|based on my balances))?",
      ))
    ) {
      if (budget || (m[1] && !valid(m[1])))
        return fail("Give one positive budget amount.");
      budget = true;
      if (m[1]) cap = cents(+m[1]);
      continue;
    }
    if ((m = match(q, "(?:prioriti[sz]e|focus on) (.+)"))) {
      priority = category(m[1]);
      if (priority < 0)
        return fail("Choose a priority from " + db.names.join(", "));
      continue;
    }
    if (
      (m = match(
        q,
        "(?:allocate |put |set aside )?" + amount + "% (?:for|to|on) (.+)",
      ))
    ) {
      const i = category(m[2]);
      if (i < 0 || allocations.has(i) || percentages.has(i) || +m[1] > 100)
        return fail("Choose one percentage between 0 and 100 per category.");
      percentages.set(i, +m[1]);
      continue;
    }
    m = match(
      q,
      "(?:(?:allocate|put|set aside) )?" + amount + " (?:for|to|on) (.+)",
    );
    let cat = m?.[2],
      limit = m?.[1];
    if (!m && (m = match(q, "(.+?) " + amount))) [, cat, limit] = m;
    if (m) {
      const i = category(cat);
      if (
        i < 0 ||
        allocations.has(i) ||
        percentages.has(i) ||
        !valid(limit, true)
      )
        return fail(
          "Give one limit per category. Choose from " +
            db.names.join(", ") +
            ".",
        );
      allocations.set(i, cents(+limit));
      continue;
    }
    return fail("I couldn’t place “" + q + "”. " + example);
  }
  if (!budget && (allocations.size || percentages.size || priority >= 0))
    return fail("Include “make a budget” with your category preferences.");
  const next = { ...db, ...change };
  if (seen.size) {
    lines.push("Current balances only. No income or transfers recorded.");
    if (change.frequency)
      lines.push("Use No fixed income until you set a pay schedule.");
  }
  if (budget) {
    const f = forecast(next, today);
    if (!f)
      return {
        ...fail("Tell me your starting balances first. " + example),
        needsBalance: true,
      };
    const l = ledger(next, month, today);
    const floor = l.used.map(
      (v, i) =>
        Math.max(0, cents(v)) +
        l.pending
          .filter((b) => (b.cat ?? 3) === i)
          .reduce((n, b) => n + cents(b.price), 0),
    );
    floor.push(Math.max(0, cents(l.reserve - l.available)));
    const sum = (vs) => vs.reduce((a, b) => a + b, 0);
    const spent = sum(l.used.map((v) => Math.max(0, cents(v))));
    const dueThisMonth = sum(
      f.dueBills
        .filter((b) => b.date.startsWith(month))
        .map((b) => cents(b.price)),
    );
    const available = cents(f.free) + dueThisMonth + spent;
    const total = cap ?? available;
    if (total <= 0 && !seen.size)
      return {
        ...fail("Check your available cash before planning this month."),
        needsBalance: true,
      };
    if (total <= 0 || total > 99999999999 || total > available)
      return fail(
        "Check your balances. Your cash supports a monthly plan of up to " +
          money(Math.max(available, 0)) +
          " including recorded spending.",
      );
    if (sum([...percentages.values()].map(cents)) > 10000)
      return fail("The category percentages exceed 100%.");
    for (const [i, percent] of percentages)
      allocations.set(i, Math.floor((total * cents(percent)) / 10000));
    if (allocations.has(priority))
      return fail(
        "Choose a fixed limit or extra priority for " +
          db.names[priority] +
          ", not both.",
      );
    for (const [i, n] of allocations) {
      if (n < floor[i])
        return fail(
          db.names[i] +
            " needs at least " +
            money(floor[i]) +
            " for existing commitments.",
        );
      floor[i] = n;
    }
    const room = total - sum(floor);
    if (room < 0)
      return fail(
        "Your limits and commitments exceed this plan by " +
          money(-room) +
          ". Reduce a limit or adjust the amount.",
      );
    const weights = db.names.map((_, i) =>
      allocations.has(i) ? 0 : (defaults[i] || 300) * (i === priority ? 2 : 1),
    );
    const den = sum(weights);
    const plan = floor.map(
      (n, i) => n + (den ? Math.floor((room * weights[i]) / den) : 0),
    );
    if (den) plan[weights.indexOf(Math.max(...weights))] += total - sum(plan);
    change.plans = { ...db.plans, [month]: plan.map(major) };
    lines.push(
      month + " · replace this month’s limits · " + money(sum(plan)),
      ...plan.map((n, i) => db.names[i] + " · " + money(n)),
      "Includes existing spending and scheduled bills. Savings are a target only. Wish list items remain separate.",
    );
    if (total > sum(plan))
      lines.push(money(total - sum(plan)) + " left unallocated.");
    if (next.frequency !== flexibleIncome)
      lines.push(
        "Penny also uses this month’s total to estimate scheduled pay.",
      );
    if (priority >= 0)
      lines.push("Extra weight for " + db.names[priority] + ".");
  }
  if (
    change.wallets &&
    next.protectedMinor > 0 &&
    next.protectedMinor >
      next.wallets
        .filter((w) => w.spendable)
        .reduce((a, w) => a + balance(next, w.name), 0)
  )
    return fail(
      "Your balances would leave protected savings uncovered. Check your accounts.",
    );
  return lines.length
    ? { title: "Your plan to review", lines, change, db, today }
    : null;
}
