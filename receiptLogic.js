import { validPin } from "./replayLogic.js";
import { iso, uid, round, pad } from "./data.js";
import { cents, major } from "./wallet.js";

export function receiptProposal(db, today, item, method, cat, note) {
  const fail = (title) => ({ title, lines: [] });
  const { id, amount, currency, kind, fee = 0, link, time } = item;
  const day = iso(new Date(time));
  const wallets = db.wallets || [];
  const savings = kind === "invest" || kind === "withdraw";
  const credit = kind === "fuliza";
  const income = kind === "income" || item.income;
  if (!id || db.rows.some((r) => r.sourceId === id))
    return fail("Already recorded");
  if (currency !== db.currency)
    return fail("Convert this amount to your budget currency in Activity.");
  if (!wallets.some((w) => w.name === method))
    return fail("Choose an account.");
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(fee) ||
    fee < 0
  )
    return fail("Check the amount.");
  const change = {},
    rows = [],
    lines = [day + " · " + method];
  const money = (v) => currency + " " + round(v);
  const row = {
    purchaseTime:
      pad(new Date(time).getHours()) + ":" + pad(new Date(time).getMinutes()),
    ...(validPin(item.purchasePin) ? { purchasePin: item.purchasePin } : {}),
    id: uid(),
    sourceId: id,
    receiptTime: time,
    ...(item.mpesaBalance != null ? { mpesaAfter: item.mpesaBalance } : {}),
    ...(item.savingsBalance != null ? { ziidiAfter: item.savingsBalance } : {}),
    link,
    day,
    method,
    amount,
    note: note.trim(),
  };
  if (savings) {
    const existing =
      wallets.find((w) => w.id === db.mobileLedger?.ziidi && !w.archived) ||
      wallets.find((w) => w.name.toLowerCase() === "ziidi");
    const ziidi = existing?.name || "Ziidi";
    if (ziidi === method) return fail("Choose the account connected to Ziidi.");
    const deposit = kind === "invest";
    if (!existing) {
      const opening =
        item.savingsBalance == null
          ? 0
          : cents(item.savingsBalance) + (deposit ? -1 : 1) * cents(amount);
      if (opening < 0) return fail("Check the reported Ziidi balance.");
      change.wallets = [
        ...wallets,
        { name: ziidi, opening, kind: "Savings", spendable: false, id: uid() },
      ];
      change.accounts = [...new Set([...db.accounts, ziidi])];
      lines.push(
        "Create Ziidi savings wallet · opening " + money(major(opening)),
      );
    }
    const from = deposit ? method : ziidi,
      to = deposit ? ziidi : method;
    rows.push({ ...row, cat: -2, method: from, to, name: "Transfer to " + to });
    lines.push(from + " → " + to + " · " + money(amount));
  } else if (credit) {
    if (!Number.isFinite(item.outstanding) || item.outstanding <= 0)
      return fail("Check your Fuliza outstanding balance.");
    const debts = db.debts || [],
      old = debts.find((d) => d.name.toLowerCase() === "fuliza");
    if (old?.asOf > time)
      return fail("A newer Fuliza statement is already saved.");
    const balance = cents(item.outstanding);
    change.debts = [
      ...debts.filter((d) => d !== old),
      {
        ...old,
        name: "Fuliza",
        id: old?.id || uid(),
        balance,
        minimum: balance,
        apr: 0,
        due: item.due,
        asOf: time,
      },
    ];
    // Credit funds the purchase. The access fee is financed, not taken from mobile cash.
    rows.push({
      ...row,
      cat: -2,
      method: "Fuliza credit",
      to: method,
      amount: round(amount + fee),
      name: "Fuliza draw",
    });
    lines.push(
      "Borrowed " + money(amount) + " · no new purchase",
      "Set Fuliza debt to " +
        money(item.outstanding) +
        (item.due ? " · due " + item.due : ""),
    );
  } else {
    if (
      !income &&
      (!Number.isInteger(cat) || cat < 0 || cat >= db.names.length - 1)
    )
      return fail("Choose a spending category.");
    const name =
      item.party || note.trim() || (income ? "Money received" : db.names[cat]);
    rows.push({
      ...row,
      cat: income ? -1 : cat,
      name,
      party: item.party || "",
      channel: item.channel || "",
      provider: item.provider || "",
    });
    if (item.party) lines.push((income ? "From " : "To ") + item.party);
    if (item.channel) lines.push(item.channel);
    lines.push((income ? "Received" : db.names[cat]) + " · " + money(amount));
  }
  if (fee) {
    const name = credit ? "Fuliza access fee" : "Transaction fee";
    rows.push({
      id: uid(),
      day,
      method,
      cat: 3,
      name,
      amount: fee,
      note: "",
      feeFor: row.id,
      purchaseTime: row.purchaseTime,
    });
    lines.push(name + " · " + money(fee) + " · " + db.names[3]);
  }
  if (
    db.rows.some(
      (t) => t.day === day && t.method === method && t.amount === amount,
    )
  )
    lines.push("Similar entry found. Check Activity before approving.");
  return {
    db,
    today,
    title: credit
      ? "Record overdraft"
      : savings
        ? "Record transfer"
        : income
          ? "Record income"
          : "Record payment",
    lines,
    change: { ...change, rows: [...rows, ...db.rows] },
  };
}

export function pendingReceipts(queue, rows, dismissed = []) {
  const handled = new Set([...dismissed, ...rows.map((r) => r.sourceId)]);
  return queue
    .filter((v) => v.id && !handled.has(v.id))
    .reverse()
    .sort((a, b) => b.time - a.time);
}
export function receiptTarget(url) {
  if (url === "com.paytin.budget://transaction-review") return true;
  const match =
    typeof url === "string" &&
    url.match(/^com\.paytin\.budget:\/\/transaction-review\?receipt=([^&]+)$/);
  if (!match) return false;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return false;
  }
}
