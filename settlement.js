// Split integer minor units. The payer absorbs the first spare cent.
export function shares(amount, payer, people) {
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Array.isArray(people) ||
    !people.includes(payer) ||
    new Set(people).size !== people.length
  )
    throw Error("Invalid split");
  const ordered = [payer, ...people.filter((p) => p !== payer).sort()];
  return ordered.map((email, i) => ({
    email,
    amount:
      Math.floor(amount / people.length) + Number(i < amount % people.length),
  }));
}
export function settlements(entries) {
  const net = new Map();
  function add(email, value) {
    net.set(email, (net.get(email) || 0) + value);
  }
  for (const t of entries) {
    if (!t.people?.length) continue;
    add(t.payer, t.amount);
    for (const part of shares(t.amount, t.payer, t.people))
      add(part.email, -part.amount);
  }
  const credits = [...net].filter(([, n]) => n > 0),
    result = [];
  let i = 0;
  for (let [from, n] of net)
    while (n < 0) {
      const amount = Math.min(-n, credits[i][1]);
      result.push({ from, to: credits[i][0], amount });
      n += amount;
      credits[i][1] -= amount;
      if (!credits[i][1]) i++;
    }
  return result;
}
