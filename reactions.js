const deadline =
  /\b(?:end of (?:the |this )?year|year[ -]end|by december|next year|in \d+ (?:years?|months?))\b/i;
const purchase =
  /\b(?:spend|buy|afford|purchase|costs?|price|worth|pay for|order|shopping|splurge)\b/i;
const car = /\b(?:car|vehicle)\b/i;

function readPrice(text) {
  const cleaned = text.replace(/\b(?:19|20)\d\d\b/g, (n, i) =>
    /(?:by|in|of|before|during)\s*$/i.test(text.slice(0, i)) ? "" : n,
  );
  const parts = [];
  const prices = /\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|million|thousand)\b)?/gi;
  let part;
  while ((part = prices.exec(cleaned))) {
    if (
      !/^\s*(?:%|percent|days?\b|years?\b|months?\b|weeks?\b)/i.test(
        cleaned.slice(prices.lastIndex),
      )
    )
      parts.push(part);
  }
  if (parts.length !== 1) return null;
  const match =
    /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?\s*(k|m|million|thousand)?$/i.exec(
      parts[0][0].replace(/,$/, ""),
    );
  if (!match || cleaned[parts[0].index - 1] === "-") return null;
  const factor = /^m/i.test(match[3] || "") ? 1e6 : match[3] ? 1000 : 1;
  const n =
    Number(match[1].replace(/,/g, "") + "." + (match[2] || "0")) * factor;
  return n > 0 && n <= 1e10 ? Math.round(n * 100) / 100 : null;
}

export function interpret(query, previous = "", currency = "", goal = null) {
  const text = query.trim();
  const planning = deadline.test(text);
  const follow =
    car.test(previous) &&
    (car.test(text) ||
      /^(?:it(?:’s|'s| is| costs)? |the price |(?:kes|ksh)\s*|\d)/i.test(text));
  const future =
    planning ||
    (follow && deadline.test(previous) && !/\b(?:now|today)\b/i.test(text));
  const kind = car.test(text) || follow;
  const price = readPrice(text);
  const foreign = text
    .match(/\b(?:USD|KES|EUR|GBP|INR|UGX|TZS|NGN|ZAR|CAD|AUD)\b/i)?.[0]
    ?.toUpperCase();
  const symbol = { GBP: "£", EUR: "€", USD: "$", CAD: "$", AUD: "$" }[currency];
  const mismatch =
    (foreign && foreign !== currency) ||
    (text.match(/[£€$]/g) || []).some((m) => m !== symbol);
  if (
    goal?.currency === currency &&
    Number.isFinite(goal.remaining) &&
    goal.remaining > 0 &&
    price &&
    !mismatch &&
    /^(?:[\d£€$]|(?:kes|ksh|i can|about|around)\b)/i.test(text) &&
    !/\b(?:spend|buy|afford|weekly|daily|per week|per day|borrow)\b/i.test(text)
  )
    return {
      mood: "timeline",
      months: Math.ceil(goal.remaining / price),
      monthly: price,
    };
  if (
    goal?.currency === currency &&
    Number.isFinite(goal.price) &&
    goal.price > 0 &&
    (price || /^(?:nothing|zero|0)(?: yet)?[.!]?$/i.test(text)) &&
    /^(?:[\d£€$]|(?:kes|ksh|nothing|zero|i have|i.ve|i saved|i already|about|so far|saved)\b)/i.test(
      text,
    ) &&
    !/\b(?:buy|costs?|spend|paid|bought|spent|want|need|can|price|per|monthly)\b/i.test(
      text,
    )
  ) {
    if (mismatch) return { mood: "currency" };
    return { mood: "fund", saved: price || 0, target: goal.price };
  }
  if (
    /\b(?:borrow|loan|credit)\b/i.test(text) &&
    /\b(?:luxury|vacation|holiday|party|designer|sneakers)\b/i.test(text) &&
    !/\b(?:avoid|never|not|paid|stop)\b/i.test(text)
  )
    return { mood: "debt" };
  if (
    /\b(?:i(?:[’']ve| have)? (?:just |finally )?(?:saved|paid off|reached my goal|hit my goal)|debt[- ]free)\b/i.test(
      text,
    ) &&
    !/\b(?:if|but|not|haven.t)\b/i.test(text)
  )
    return { mood: "win" };
  if (
    /\b(?:spent|bought|paid|already|saved|didn.t|won.t|not buying)\b/i.test(
      text,
    )
  )
    return { mood: "care" };
  if (
    /\b(?:gamble|bet|casino|lottery)\b/i.test(text) &&
    /\b(?:rent|bill|bills|borrow|loan|food)\b/i.test(text) &&
    !/\b(?:stop|quit|avoid|never)\b/i.test(text)
  )
    return { mood: "stop" };
  if ((purchase.test(text) || kind) && mismatch) return { mood: "currency" };
  if (kind && future)
    return {
      mood: "goal",
      price,
      yearEnd: !/next year|in \d+/i.test(text + " " + (follow ? previous : "")),
    };
  if (
    !future &&
    !/\b(?:not|avoid|never|stop|skip|monthly|per month|every month|each month|per day|every day|each day)\b/i.test(
      text,
    ) &&
    price &&
    (purchase.test(text) || follow || /\bcar (?:is|for)\b/i.test(text))
  )
    return { mood: "check", price };
  if (
    /\b(?:stress|stressed|scared|struggling|broke|anxious|worried)\b/i.test(
      text,
    )
  )
    return { mood: "care" };
  if (/^(?:hi|hey|hello|thanks|thank you|good morning)\b/i.test(text))
    return { mood: "love" };
  return {
    mood:
      future || /\b(?:save|goal|plan|saving)\b/i.test(text)
        ? "plan"
        : "curious",
  };
}

// Only calculate facts for the provider. All conversational copy comes from the server.
export function reactionFacts(intent, free, after, daily, days) {
  const { mood, price } = intent;
  if (mood === "check" || (mood === "goal" && price)) {
    const risk =
      after < 0
        ? "stop"
        : after === 0 || (days > 1 && price >= free / 2)
          ? "pause"
          : "check";
    return {
      mood: mood === "goal" ? "plan" : risk,
      price,
      afterPurchase: after,
      dailyAfterPurchase: daily,
      shortfall: Math.max(0, -after),
    };
  }
  if (mood === "fund") {
    const remaining = Math.max(
      0,
      Math.round((intent.target - intent.saved) * 100) / 100,
    );
    return {
      mood: intent.saved ? "win" : "plan",
      target: intent.target,
      saved: intent.saved,
      remaining,
    };
  }
  if (mood === "timeline")
    return { mood: "plan", monthly: intent.monthly, deposits: intent.months };
  return {
    mood:
      mood === "debt"
        ? "stop"
        : mood === "goal"
          ? "plan"
          : mood === "currency"
            ? "curious"
            : mood,
  };
}
