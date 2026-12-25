import { review } from "./budgetActions.js";
import { upcoming, paychecks, shift, asDate, sum } from "./data.js";
import { savingDates } from "./depthLogic.js";
import { later } from "./projections.js";
export function remindersFor(db, today) {
  const byDay = new Map(),
    billDays = new Set();
  function add(date, text) {
    if (date < today) return;
    if (!byDay.has(date)) byDay.set(date, new Set());
    byDay.get(date).add(text);
  }
  for (const e of db.investmentDates || [])
    if (e.notify && db.wallets?.some(w => w.id === e.wallet && !w.archived && !w.spendable && w.investment !== false))
      add(e.date, "A date for your money 💛 Check your investment calendar today.");
  if (db.rollFrom) {
    for(let i=1;i<=6;i++)
      add(shift(today.slice(0,7),i)+"-01","Review last month in Budget → Rollover. Approve savings only after checking balances.");
  }
  if (db.reviewSubs?.notify)
    add(db.reviewSubs.date, "Still in love with your subscriptions? Check what renews next.");
  for (const goal of db.goals || [])
    if (goal.notify)
      for (const date of savingDates(goal))
        add(date, "A little love for your savings goal? Even a small deposit counts. 💗");
  if (db.remind)
    for (const b of upcoming(db, today, 6)) {
      if(b.silent)continue;billDays.add(b.date);
      billDays.add(later(b.date, -1));
      add(later(b.date, -1), "A little heads-up, love 💌 Check bills due tomorrow.");
      add(b.date, "Let’s check today’s bills together. 🐾");
    }
  if (db.healthPing) {
    const { tight, fast, f } = review(db, today);
    for (const day of [today, later(today, 1)])
      add(
        day,
        tight || fast
          ? "Money looked tight at our last check. Let’s protect the essentials first. 💛"
          : f
            ? "You were on track last time. A little extra for future you? 🌷"
            : "Confirm your balance for a budget check.",
      );
  }
  if (db.payPing)
    for (let i = 0; i < 6; i++)
      for (const t of paychecks(db, shift(today.slice(0, 7), i)))
        add(t.day, "Has your pay arrived? Save a little for a dream you love. 💕");
  if (db.wishPing)
    for (const w of db.wishes || []) add(w.date, "Which wish still makes your heart skip?");
  if (db.weekPing) {
    const sunday = later(today, (7 - asDate(today).getDay()) % 7);
    for (let i = 0; i < 26; i++)
      add(later(sunday, i * 7), "Sunday date with Penny? Your weekly reflection is ready. 🐱");
  }
  return Array.from(byDay, ([date, lines]) => ({
    date,
    ...(billDays.has(date) ? { bill: true } : {}),
    body: [...lines].join(" "),
  })).sort((a, b) => a.date.localeCompare(b.date));
}
export function thresholds(L, percentage) {
  return L.used
    .map((spent, i) => ({
      i,
      spent,
      limit: L.limits[i],
      ratio: L.limits[i] ? spent / L.limits[i] : spent > 0 ? 1 : 0,
    }))
    .filter((x) => x.spent > 0 && x.ratio * 100 >= percentage);
}
export function challengeStatus(db, today) {
  const c = typeof db.challenge === "string" ? null : db.challenge;
  if (!c) return null;
  const end = later(c.start, 6);
  const inRange = (d) => d >= c.start && d <= end && d <= today;
  const progress =
    c.type === "check"
      ? new Set(
          (db.journal || []).filter((j) => inRange(j.date)).map((j) => j.date),
        ).size
      : sum(
          db.goals.flatMap((g) =>
            g.deposits.filter((d) => inRange(d.date)).map((d) => d.withdrawal?-d.amount:d.amount),
          ),
        );
  return {
    ...c,
    end,
    progress,
    success: progress >= c.target,
    expired: today > end,
  };
}
