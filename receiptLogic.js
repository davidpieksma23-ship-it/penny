import { services, serviceKey } from "./mobileServices.js";
import { validPin } from "./replayLogic.js";
import { iso, uid, round, pad } from "./data.js";
import { cents, major } from "./wallet.js";

export function receiptProposal(db, today, item, method, cat, note) {
  const fail = (title) => ({ title, lines: [] });
  const { id, amount, currency, kind, fee = 0, link, time } = item;
  const day = iso(new Date(time));
  const wallets = db.wallets || [];
  const savings = kind === "invest" || kind === "withdraw";
  const key = serviceKey(item.provider || "Ziidi");
  if (savings && (!key || key === "mpesa"))
    return fail("Check the savings provider.");
  const credit = kind === "fuliza";
  const income = kind === "income" || item.income;
  if (!id || db.rows.some((r) => r.sourceId === id))
    return fail("Already recorded");
  if (currency !== db.currency)
    return fail(
      "Different currency. Enter the amount charged in your budget currency manually.",
    );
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
    ...(validPin(item.purchasePin) && item.pinAccuracy > 0
      ? { pinAccuracy: item.pinAccuracy }
      : {}),
    receiptTime: time,
    ...(item.mpesaBalance != null ? { mpesaAfter: item.mpesaBalance } : {}),
    ...(item.savingsBalance != null
      ? key === "ziidi"
        ? { ziidiAfter: item.savingsBalance }
        : { savingsAfter: item.savingsBalance, savingsProvider: services[key] }
      : {}),
    link,
    day,
    method,
    amount,
    note: note.trim(),
  };
  if (savings) {
    const linked = db.mobileLedger?.[key];
    const existing =
      wallets.find((w) => linked && w.id === linked) ||
      wallets.find((w) => serviceKey(w.name) === key);
    if (existing?.archived) return fail("Restore the savings account first.");
    const fund = existing?.name || services[key];
    if (fund === method)
      return fail("Choose the account connected to " + services[key] + ".");
    const deposit = kind === "invest";
    if (!existing) {
      const opening =
        item.savingsBalance == null
          ? 0
          : cents(item.savingsBalance) + (deposit ? -1 : 1) * cents(amount);
      if (opening < 0) return fail("Check the reported savings balance.");
      change.wallets = [
        ...wallets,
        { name: fund, opening, kind: "Savings", spendable: false, id: uid() },
      ];
      change.accounts = [...new Set([...db.accounts, fund])];
      lines.push(
        "Create " + fund + " savings wallet · opening " + money(major(opening)),
      );
    }
    const from = deposit ? method : fund,
      to = deposit ? fund : method;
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

// Show captured draft places immediately without posting expenses to the ledger.
export function draftPins(queue, rows, month) {
  return pendingReceipts(queue, rows)
    .filter(
      (d) =>
        d.kind === "expense" &&
        Number.isFinite(d.time) &&
        validPin(d.purchasePin) &&
        !rows.some((r) => d.link && r.link === d.link),
    )
    .map((d) => ({ ...d, day: iso(new Date(d.time)) }))
    .filter((d) => d.day.startsWith(month + "-"));
}
