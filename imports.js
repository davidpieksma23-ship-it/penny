import { valid, iso, asDate, uid } from "./data.js";
export function preview(rows, columns, db, method, cat, today) {
  const fingerprint = (t) =>
    [
      t.day,
      t.name.trim().toLowerCase(),
      t.cat < 0 ? 1 : 0,
      t.amount,
      t.method,
    ].join("|");
  const known = new Set(db.rows.map(fingerprint));
  let invalid = 0,
    duplicates = 0;
  const accepted = [];
  for (const row of rows) {
    const [day, name, value] = columns.map((k) => String(row[k] ?? "").trim());
    if (
      !name ||
      !valid(value.replace(/^-/, "")) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      iso(asDate(day)) !== day ||
      day > today
    ) {
      invalid++;
      continue;
    }
    const t = {
      id: uid(),
      name,
      method,
      amount: Math.abs(+value),
      cat: +value > 0 ? -1 : cat,
      day,
    };
    if (known.has(fingerprint(t))) {
      duplicates++;
      continue;
    }
    known.add(fingerprint(t));
    accepted.push(t);
  }
  return { accepted, invalid, duplicates };
}
