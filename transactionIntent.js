// Only user-authored text can seed a transaction. Never infer money from the AI's answer.
export function entryDraft(db, message, previous) {
  const follow =
    /^(?:please )?(?:add|record|log|save|put|deposit) (?:it|that|this)(?: (?:to|in|into) (?:my )?(?:accounts?|wallet|balance|income|expenses?))?[.!]?$/i.test(
      message.question.trim(),
    );
  const source = follow ? previous : message;
  if (!source?.id) return null;
  const text = source.question
    .trim()
    .replace(/^(?:please |can you |could you |kindly )+/i, "");
  if (
    !/^(?:(?:i |we )?(?:got|received|was donated|was given|was paid|earned|spent|paid|bought|donated|sent|sold|made|gave)|add|record|log|deposit|income|expense|(?:my )?.{1,40} (?:gave|sent|paid) me)\b/i.test(
      text,
    )
  )
    return null;
  if (
    /\b(?:budget|plan|limit|transfer|change currency|monthly income|goal|what if|should i|can i|do not|don't)\b/i.test(
      text,
    )
  )
    return null;
  const amounts = [...text.matchAll(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)];
  if (amounts.length !== 1) return null;
  const number = amounts[0][0];
  const amount = Number(number.replaceAll(",", ""));
  const currency = text
    .match(
      /\b(KSHS?|KES|USD|EUR|GBP|NGN|ZAR|GHS|INR|CAD|AUD|UGX|TZS)(?=\s|\d|$)/i,
    )?.[1]
    ?.toUpperCase();
  const units = currency?.startsWith("KSH")
    ? "KES"
    : currency ||
      (text.includes("$")
        ? "USD"
        : text.includes("€")
          ? "EUR"
          : text.includes("£")
            ? "GBP"
            : null);
  const incoming =
    /\b(?:received|income|got|was donated|was given|was paid|earned|salary|sold|gave me|sent me|paid me|deposit|donations? from|gift from)\b/i.test(
      text,
    );
  const outgoing =
    /\b(?:spent|expense|bought|gave away|paid for|donation to|sent to)\b/i.test(
      text,
    ) ||
    (/^(?:i )?(paid|donated|sent|gave)\b/i.test(text) &&
      !/^(paid|sent|gave) me\b/i.test(text));
  const categories = db.names.slice(0, -1);
  const lower = text.toLowerCase();
  let cat = categories.findIndex((n) => lower.includes(n.toLowerCase()));
  if (cat < 0 && /\b(food|groceries|grocery)\b/i.test(text))
    cat = categories.indexOf("Groceries");
  const matched = (db.wallets || []).filter((w) =>
    lower.includes(w.name.toLowerCase()),
  );
  const method =
    matched.length === 1
      ? matched[0].name
      : db.wallets?.length === 1
        ? db.wallets[0].name
        : "";
  const name = text
    .replace(number, "")
    .replace(
      /\b(?:KSHS?|KES|USD|EUR|GBP|NGN|ZAR|GHS|INR|CAD|AUD|UGX|TZS)\b|[$€£]/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .trim()
    .replace(
      /^(?:(?:add|record|log|i|received|spent|as|for|on|from|was|got|paid|income|expense|earned|bought|deposit)\b\s*)+/i,
      "",
    )
    .replace(/[.!]$/, "")
    .trim();
  return {
    id: "chat:" + source.id,
    amount: units && units !== db.currency ? "" : String(amount),
    units,
    income: incoming === outgoing ? null : incoming,
    method,
    cat,
    name: name || (incoming ? "Income" : ""),
  };
}
