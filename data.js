export const date = new Date();
export const month = (i) =>
  new Date(date.getFullYear(), date.getMonth() + i, 1);
export const key = (d) =>
  d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
export const months = Array.from({ length: 12 }, (_, i) => key(month(-i)));
export const label = (id, format = "long") =>
  new Date(id + "-01T12:00").toLocaleString("en-US", {
    month: format,
    year: format === "long" ? "numeric" : undefined,
  });
export const categories = [
  "Housing",
  "Food & dining",
  "Transport",
  "Shopping",
  "Entertainment",
  "Utilities",
];
export const limits = [1400, 700, 350, 500, 250, 300];
export const money = (n, full = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: full || n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const history = [
  ["Starbucks", 1, 8.75, 0],
  ["Uber", 2, 24.5, 0],
  ["Spotify Premium", 4, 11.99, 1],
  ["Acme Studio", 6, 850, 2],
  ["Amazon", 3, 86.49, 2],
  ["Whole Foods Market", 1, 136.82, 3],
  ["Shell", 2, 54.2, 4],
  ["Uniqlo", 3, 115, 5],
  ["Chipotle", 1, 32.25, 5],
  ["Trader Joe’s", 1, 142.68, 6],
  ["Metro pass", 2, 96, 7],
  ["AMC Theatres", 4, 48, 8],
  ["Electric bill", 5, 98.32, 9],
  ["Internet", 5, 65, 10],
  ["Apartment rent", 0, 1250, 12],
  ["Studio payroll", 6, 3950, 12],
];
export const seed = months.flatMap((m, i) =>
  history
    .map(([name, cat, value, days], j) => {
      const factor = [1, 1.34, 0.87, 1.18, 0.73, 1.09, 0.96][i % 7];
      const amount =
        cat === 6
          ? j === 3
            ? [850, 1550, 300, 1220, 0, 600, 980][i % 7]
            : 3950
          : cat === 0
            ? value
            : Math.round(value * 100 * factor) / 100;
      return {
        id: i + "-" + j,
        name,
        cat,
        amount,
        day:
          m +
          "-" +
          String(
            Math.max(1, (i ? 26 : date.getDate()) - days * (i ? 2 : 1)),
          ).padStart(2, "0"),
      };
    })
    .filter((t) => t.amount),
);
export const sum = (rows) =>
  Math.round(rows.reduce((n, t) => n + Math.round(t.amount * 100), 0)) / 100;
