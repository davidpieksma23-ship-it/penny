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

export function cleanReply(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/^[ \t]*(?:\*{3,}|-{3,}|_{3,})[ \t]*$/gm, "")
    .replace(/^[ \t]*[-*+]\s+(?=\S)/gm, "• ")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/(\d)[ \t]*\*[ \t]*(?=\d)/g, "$1 × ")
    .replace(/\\?[*＊]|\x60|__/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function askOnline(api, auth, question, summary) {
  if (!auth?.token || !auth.base)
    throw Object.assign(Error("Sign in to chat with Penny."), { status: 401 });
  const reply = await api(
    auth.base,
    "guidance",
    { question, summary },
    auth.token,
  );
  const answer = cleanReply(reply?.answer);
  if (!answer) throw Error("Penny didn’t return a reply. Try again.");
  return answer;
}

export function stickerFor(question, mood) {
  const match = (re) => re.test(question);
  if (match(/\b(audit|reconcile|review my accounts)\b/i)) return "audit";
  if (match(/\b(agree|deal|partnership|promise|shake on it)\b/i)) return "deal";
  if (match(/\b(broke|empty|no money|nothing left|zero balance)\b/i))
    return "empty";
  if (match(/\b(drop|loss|lost|decline|falling|downturn)\b/i)) return "fall";
  if (
    mood === "stop" ||
    mood === "pause" ||
    match(/\b(overspend|overspending|waste|wasting)\b/i)
  )
    return "fly";
  if (match(/\b(invest|investing|investment|stocks?|portfolio)\b/i))
    return "invest";
  if (match(/\b(goal|goals|target|car|milestone)\b/i)) return "goal";
  if (match(/\b(reports?|analysis|breakdown|statements?|checklist)\b/i))
    return "report";
  if (match(/\b(trend|growth|profit|increase|raise|higher)\b/i)) return "rise";
  if (mood === "win" || match(/\b(save|saving|saved|savings)\b/i))
    return "grow";
  if (
    mood === "check" ||
    match(/\b(shop|shopping|order|buy|purchase|cart|groceries)\b/i)
  )
    return "cart";
  if (match(/\b(tips?|advice|suggestions?|strategy|teach|explain)\b/i))
    return "ideas";
  if (
    mood === "plan" ||
    match(/\b(calculate|budget|money|spend|payday|bills?|cash|balance)\b/i)
  )
    return "manage";
  return null;
}

// Only prior, completed turns in this conversation. Never forward image URLs.
export function recentTurns(messages, retryId) {
  const end = retryId
    ? messages.findIndex((v) => v.id === retryId)
    : messages.length;
  return messages
    .slice(0, Math.max(0, end))
    .filter((v) => v.answer && v.question)
    .slice(-6)
    .map((v) => ({
      question: v.question.slice(0, questionLimit),
      answer: cleanReply(v.answer).slice(-3000),
    }));
}

export const questionLimit = 12000;
export function appendSpeech(draft, speech) {
  return [draft.trimEnd(), speech.trim()].filter(Boolean).join(" ");
}

// A single amount after a compound question cannot safely be split.
export function clarifyAmount(question, previous) {
  const value = question.trim();
  if (!/^\d[\d,]*(?:\.\d{1,2})?$/.test(value)) return;
  const questions = previous?.answer?.match(/[^?\n]*\?/g) || [];
  const last = questions.at(-1) || "";
  const pair = last.match(
    /\b(?:on|for) ([a-z][a-z -]{0,32}?) and ([a-z][a-z -]{0,32}?)(?: monthly| weekly| each month| per month| a month)?\?$/i,
  );
  if (pair) {
    return (
      "Is " +
      value +
      " for " +
      pair[1] +
      " and " +
      pair[2] +
      " combined, or just one of them? You can give each amount separately."
    );
  }
  if (questions.length > 1)
    return (
      "Which of those questions does " +
      value +
      " answer? A short label with the amount is enough."
    );
}

// Read-only arithmetic for labelled lists. Keep unmatched figures out of totals.
export function expenseList(question, currency, previous) {
  if (!question || !/^[A-Z]{3}$/.test(currency)) return;
  if (
    previous?.answer?.includes("when you said “Rand”") &&
    /^(?:yes|rent|yes[, ]+rent)[.! ]*$/i.test(question.trim())
  )
    return expenseList(
      previous.question.replace(/\brand\b/i, "rent"),
      currency,
    );
  if (
    previous?.answer?.includes("Did you mean 2,000 for electricity?") &&
    /^(?:yes|yes[, ]+electricity)[.! ]*$/i.test(question.trim())
  )
    return expenseList(
      previous.question.replace(
        /\belectricity (?:to|two) thousand\b/i,
        "electricity 2000",
      ),
      currency,
    );
  let text = question.toLowerCase();
  if (currency !== "KES" && /\b(?:kes|kshs?|shillings?)\b/.test(text)) return;
  if (currency === "KES")
    text = text.replace(/\b(?:kenyan shillings?|kshs?\.?|kes)\s*/g, " ");
  text = text.replace(/(\d),(?=\d{3}\b)/g, "$1");
  if (
    /[$€£%]|\b(?:usd|eur|gbp|zar|dollars?|weekly|daily|yearly|annual|each week|per day|yesterday|already paid|refund|exclude|ignore|without|except|not|don't)\b/.test(
      text,
    )
  )
    return;
  const rows = new Map(),
    unknown = [];
  let income = null;
  const format = (n) =>
    (n / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
  for (const match of text.matchAll(/\d+(?:\.\d+)?/g)) {
    const start = match.index,
      end = start + match[0].length;
    if (/^\s*(?:thousand|million|hundred|k\b)/.test(text.slice(end))) return;
    if (/^\s*(hours?|days?|months?|years?|weeks?)\b/.test(text.slice(end)))
      continue;
    if (
      /[-+]\s*$/.test(text.slice(0, start)) ||
      /\.\d{3}/.test(match[0]) ||
      /^[a-z]/.test(text.slice(end))
    )
      return;
    const value = Math.round(Number(match[0]) * 100);
    if (!Number.isSafeInteger(value) || value > 1e12) return;
    const label = text
      .slice(Math.max(0, start - 80), start)
      .match(
        /\b(income|salary|rent|food|water|electricity|internet|wifi|groceries|transport|fun|fuel|insurance|airtime|school fees|miscellaneous)\b(?:\s+(?:which|is|of|for|bill|costs|at)){0,4}\s*[:=]?\s*$/,
      )?.[1];
    if (!label || rows.has(label)) unknown.push(format(value));
    else if (label === "income" || label === "salary") {
      if (income !== null) return;
      income = value;
    } else rows.set(label, value);
  }
  if (rows.size < 2 || rows.size + unknown.length > 30) return;
  const rand = currency === "KES" && text.match(/\brand\s+(\d+(?:\.\d+)?)/);
  const unclearPower = /\belectricity (?:to|two) thousand\b/.test(text);
  const expenses = [...rows.values()].reduce((a, b) => a + b, 0);
  const prior = previous?.question?.match(
    /^(?:my )?(?:income|salary)(?: is)?\s+(?:KES\s*)?([\d,]+(?:\.\d{1,2})?)\b/i,
  );
  const lines = [...rows].map(([label, value]) => label + " " + format(value));
  const amounts = { expenses: expenses / 100 };
  let answer =
    "Listed costs in " +
    currency +
    " · " +
    lines.join(", ") +
    ".\nSubtotal " +
    currency +
    " " +
    format(expenses) +
    ".";
  if (income !== null) {
    amounts.income = income / 100;
    answer += " Income " + currency + " " + format(income) + ".";
  } else if (
    prior &&
    !/\b(?:usd|eur|gbp|dollars?)\b/i.test(previous.question)
  ) {
    answer += " Earlier you mentioned income of " + prior[1] + ".";
  }
  if (unknown.length)
    answer += "\nUnassigned amounts · " + unknown.join(", ") + ".";
  if (rand)
    answer +=
      " Did you mean rent of KES " +
      format(Math.round(+rand[1] * 100)) +
      " when you said “Rand”?";
  else if (unclearPower) answer += " Did you mean 2,000 for electricity?";
  else if (unknown.length) answer += " What does " + unknown[0] + " cover?";
  else if (income !== null) {
    amounts.remaining = (income - expenses) / 100;
    answer +=
      "\n" +
      (income >= expenses ? "Left after these costs" : "Gap for these costs") +
      " · " +
      currency +
      " " +
      format(Math.abs(income - expenses)) +
      ".";
  }
  return {
    amounts,
    answer,
    unclear: !!(unknown.length || unclearPower || rand),
  };
}
