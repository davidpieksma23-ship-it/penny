import data from "./currencyData.js";
export const currencies = data.map((row) => row.code);
const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const aliases = {
  USD: "USA America",
  GBP: "UK Britain England",
  AED: "UAE Dubai",
  KES: "Ksh",
  CNY: "RMB renminbi",
  XOF: "West African CFA",
  XAF: "Central African CFA",
};
const directory = data.map((row, index) => ({
  ...row,
  index,
  terms: normalize(
    [row.code, row.name, ...row.countries, aliases[row.code]].join(" "),
  ),
}));
export function findCurrencies(input, current) {
  const q = normalize(input);
  const words = q.split(/\s+/);
  const matches = directory.filter((row) =>
    words.every((word) => row.terms.includes(word)),
  );
  const priority = (row) =>
    q
      ? row.code.toLowerCase() === q
        ? 0
        : normalize(row.name).startsWith(q)
          ? 1
          : 2
      : row.index === current
        ? 0
        : 1;
  return matches.sort((a, b) => priority(a) - priority(b));
}
