import { directoryTasks } from "./tasks.js";
import { shift, short } from "./data.js";
export function searchPenny(db, q, m, demo) {
  const term = q.toLowerCase().trim(),
    result = [],
    seen = new Set();
  function add(label, route, params, hint) {
    if (demo && ["ImportCSV", "Backup", "Household"].includes(route)) return;
    const key = JSON.stringify([route, params]);
    if (!seen.has(key)) {
      result.push([label, route, params, hint]);
      seen.add(key);
    }
  }
  if (!term) return [];
  const match = (s) => s?.toLowerCase().includes(term);
  for (const name of db.accounts)
    if (match(name)) add(name, "AccountView", { name }, "Account");
  for (const b of db.bills)
    if (match(b.name) && (!b.end || b.end > m))
      add(
        b.name,
        "Bills",
        { billId: b.id, period: m, schedule: true },
        b.subscription ? "Subscription" : "Bill",
      );
  for (const g of db.goals)
    if (match(g.name)) add(g.name, "Goal", { id: g.id }, "Savings goal");
  db.names.slice(0, -1).forEach((name, i) => {
    if (match(name)) add(name, "Category", { i }, "Budget");
  });
  if (/where did my money go|analytics|last month/.test(term))
    add("Spending breakdown", "Insights", {
      month: term.includes("last month") ? shift(m, -1) : m,
    });
  if (/emergency|protect|reserve/.test(term))
    add("Protected savings", "Wallets", { reserves: true });
  if (/move money/.test(term))
    add("Transfer between accounts", "Entry", { transfer: true });
  if (/delete|security|privacy/.test(term))
    add("Account & privacy", "Settings", { page: "Account & privacy" });
  if (/save |saving|goal/.test(term)) add("Savings goals", "Goals");
  for (const [, , items] of directoryTasks(term, demo))
    for (const [title, route, , params] of items) add(title, route, params);
  for (const t of db.rows
    .filter((t) => match(t.name) || match(t.note) || match(t.method))
    .sort((a, b) => b.day.localeCompare(a.day)))
    add(
      t.name,
      "Details",
      { id: t.id },
      short(t.day) + " " + t.day.slice(0, 4) + " · " + t.method,
    );
  return result;
}
export function intent(db, q) {
  const text = q.trim().toLowerCase(),
    account = db.accounts.find((a) => text.includes(a.toLowerCase()));
  if (account && /transactions|activity|history/.test(text))
    return ["Activity", { account }];
  if (/emergency|protected savings/.test(text))
    return ["Wallets", { reserves: true }];
  if (/where.*money|spending breakdown/.test(text)) return ["Insights"];
  if (/can i afford|simulate/.test(text)) return ["Simulation"];
  if (/struggling|overspent/.test(text)) return ["Recovery"];
  if (/want to save|savings goals/.test(text)) return ["Goals"];
  if (/pay |bill/.test(text)) {
    const b = db.bills.find((b) => text.includes(b.name.toLowerCase()));
    return ["Bills", b ? { billId: b.id } : undefined];
  }
  if (account && /show|open|balance/.test(text))
    return ["AccountView", { name: account }];
}
