export const defaultIcons = [
  "House",
  "ShoppingCart",
  "Bus",
  "ReceiptText",
  "Gamepad2",
];
export function categoryChanges(db, labels, icons) {
  const names = [...labels.map((n) => n.trim()), db.names.at(-1)];
  if (
    names.length < db.names.length ||
    names.some((n) => !n) ||
    new Set(names.map((n) => n.toLowerCase())).size !== names.length
  )
    throw Error("Give each category a unique name, including Savings.");
  const added = names.length - db.names.length;
  const extend = (plan) => [
    ...plan.slice(0, -1),
    ...Array(added).fill(0),
    plan.at(-1),
  ];
  return {
    names,
    categoryIcons: labels.map(
      (_, i) => icons[i] || defaultIcons[i] || "Folder",
    ),
    ...(added
      ? {
          base: extend(db.base),
          plans: Object.fromEntries(
            Object.entries(db.plans).map(([month, plan]) => [
              month,
              extend(plan),
            ]),
          ),
        }
      : {}),
  };
}
export function catalogNames(data) {
  if (data?.prefix !== "lucide" || !Array.isArray(data.uncategorized))
    throw Error("Icon catalogue unavailable");
  return data.uncategorized
    .slice(0, 5000)
    .filter((s) => typeof s === "string" && /^[a-z][a-z0-9-]{0,65}$/.test(s))
    .map((s) =>
      s
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(""),
    );
}

// Reuse the user's proportions when projected income changes after adding categories.
export function resizePlan(plan, income) {
  const total = plan.reduce((a, v) => a + Math.round(v * 100), 0);
  const target = Math.round(income * 100);
  if (!total) return plan.map((v, i) => (i === plan.length - 1 ? income : 0));
  let cumulative = 0,
    allocated = 0;
  return plan.map((v) => {
    cumulative += Math.round(v * 100);
    const next = Math.round(target * (cumulative / total));
    const amount = (next - allocated) / 100;
    allocated = next;
    return amount;
  });
}
