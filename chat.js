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
  const pair = last.match(/\b(?:on|for) ([a-z][a-z -]{0,32}?) and ([a-z][a-z -]{0,32}?)(?: monthly| weekly| each month| per month| a month)?\?$/i);
  if (pair) {
    return "Is " + value + " for " + pair[1] + " and " + pair[2] + " combined, or just one of them? You can give each amount separately.";
  }
  if (questions.length > 1)
    return "Which of those questions does " + value + " answer? A short label with the amount is enough.";
}
