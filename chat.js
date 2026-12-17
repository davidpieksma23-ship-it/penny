// Stored newest first. Older Penny versions saved a single list with no thread IDs.
export function threads(rows = []) {
  const groups = new Map();
  for (const row of rows) {
    const key = row.thread || "previous";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  for (const rows of groups.values()) rows.reverse();
  return groups;
}
