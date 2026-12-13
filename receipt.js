export function receipt(lines) {
  const rows = lines
    .join("\n")
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const total = rows.findIndex(
    (s) =>
      /\b(grand total|total|amount due)\b/i.test(s) && !/sub\s*total/i.test(s),
  );
  const match =
    total < 0
      ? null
      : rows
          .slice(total, total + 2)
          .join(" ")
          .match(/\d+(?:[.,]\d{3})*[.,]\d{2}\b/);
  return {
    name: rows[0] || "",
    amount: match
      ? match[0].slice(0, -3).replace(/[.,]/g, "") + "." + match[0].slice(-2)
      : "",
  };
}
