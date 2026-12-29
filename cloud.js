// Shared by the app and server. Reject snapshots that would break a local ledger.
export function isBudget(db) {
  const text = (v) => typeof v === "string";
  const amount = (v) => Number.isFinite(v) && v >= 0;
  const month = (v) => text(v) && /^\d{4}-(0[1-9]|1[012])$/.test(v);
  const date = (v) =>
    text(v) &&
    month(v.slice(0, 7)) &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v));
  const day = (n) => Number.isInteger(n) && n >= 1 && n <= 31;
  const list = (v, check) => Array.isArray(v) && v.every(check);
  const plan = (v) => list(v, amount) && v.length === db.names.length;
  const entity = (v) => v && text(v.id) && text(v.name);
  return !!(
    db &&
    (db.guardLock==null || (month(db.guardLock.month) && text(db.guardLock.id) &&
      Number.isSafeInteger(db.guardLock.end) && typeof db.guardLock.cloud==="boolean" &&
      text(db.guardLock.partner) && ["Strict","Maximum"].includes(db.guardLock.mode) &&
      [0,24,72].includes(db.guardLock.hours))) &&
    (db.guardHistory==null||list(db.guardHistory,e=>e&&text(e.id)&&month(e.month)&&Number.isSafeInteger(e.at)&&text(e.reason)&&e.reason.length<=240))&&
    (db.photo == null ||
      (text(db.photo) &&
        db.photo.startsWith("data:image/jpeg;base64,") &&
        db.photo.length <= 700000)) &&
    (db.conversations == null ||
      list(
        db.conversations,
        (v) =>
          v &&
          text(v.question) &&
          text(v.answer) &&
          text(v.date) &&
          (v.imageId == null || (text(v.imageId) && /^[a-f0-9]{32}$/.test(v.imageId))) &&
          (v.thread == null || text(v.thread)) &&
          (v.id == null || text(v.id)),
      )) &&
    (!db.weekPlan ||
      (date(db.weekPlan.start) &&
        (db.weekPlan.savingMinor == null || (Number.isSafeInteger(db.weekPlan.savingMinor) && db.weekPlan.savingMinor >= 0)) &&
        list(db.weekPlan.amounts, (n) => Number.isSafeInteger(n) && n >= 0))) &&
    (!db.reviewSubs ||
      (date(db.reviewSubs.date) && list(db.reviewSubs.ids, text))) &&
    (!db.openedNotices||list(db.openedNotices,text))&&
    (!db.seenLimits || list(db.seenLimits, text)) &&
    (!db.limitAlerts ||
      Object.entries(db.limitAlerts).every(
        ([i, v]) =>
          /^\d+$/.test(i) &&
          v &&
          Number.isInteger(v.percent) &&
          v.percent > 0 &&
          v.percent <= 100 &&
          [0, 1, 2].includes(v.quiet),
      )) &&
    [db.pendingMinor, db.bufferMinor].every(
      (n) => n == null || (Number.isSafeInteger(n) && n >= 0),
    ) &&
    (db.suggestPercent == null ||
      (amount(db.suggestPercent) && db.suggestPercent <= 100)) &&
    (db.assets == null ||
      list(
        db.assets,
        (a) => entity(a) && Number.isSafeInteger(a.value) && a.value >= 0,
      )) &&
    (db.snapshots == null ||
      list(
        db.snapshots,
        (a) => a && date(a.date) && Number.isSafeInteger(a.value),
      )) &&
    (db.scenarios == null ||
      list(
        db.scenarios,
        (a) =>
          entity(a) &&
          date(a.date) &&
          [a.amount, a.before, a.after].every(Number.isSafeInteger) &&
          a.amount > 0 &&
          a.before - a.amount === a.after,
      )) &&
    (db.allocations == null ||
      (typeof db.allocations === "object" &&
        !Array.isArray(db.allocations) &&
        Object.values(db.allocations).every(
          (a) =>
            a &&
            [a.total, a.bills, a.savings].every(
              (n) => Number.isSafeInteger(n) && n >= 0,
            ) &&
            a.bills + a.savings <= a.total,
        ))) &&
    (db.rollReviews == null || (typeof db.rollReviews==="object" && !Array.isArray(db.rollReviews) &&
      Object.entries(db.rollReviews).every(([k,v])=>month(k)&&v&&date(v.date)&&Number.isSafeInteger(v.saved)&&v.saved>=0))) &&
    (!db.rollFrom || (month(db.rollFrom) && db.rollFrom >= "2000-01")) &&
    (!db.reflections ||
      list(db.reflections, (r) => r && date(r.date) && text(r.note))) &&
    (!db.challenge || text(db.challenge) ||
      (["save", "check"].includes(db.challenge.type) &&
        date(db.challenge.start) &&
        amount(db.challenge.target) &&
        db.challenge.target > 0)) &&
    (db.threshold == null || [50, 75, 80, 90, 100].includes(db.threshold)) &&
    (db.reminderMinute == null ||
      (Number.isInteger(db.reminderMinute) && db.reminderMinute >= 0 && db.reminderMinute < 60)) &&
    (db.hour == null ||
      (Number.isInteger(db.hour) && db.hour >= 0 && db.hour < 24)) &&
    (!db.memories ||
      list(
        db.memories,
        (m) => m && text(m.id) && date(m.date) && text(m.note),
      )) &&
    (!db.wishes ||
      list(
        db.wishes,
        (w) =>
          entity(w) &&
          date(w.date) &&
          Number.isSafeInteger(w.price) &&
          w.price > 0,
      )) &&
    (!db.journal ||
      list(
        db.journal,
        (j) => j && date(j.date) && text(j.mood) && text(j.note),
      )) &&
    text(db.name) &&
    text(db.email) &&
    /^[A-Z]{3}$/.test(db.currency) &&
    (!db.locale ||
      [
        "en-US",
        "en-GB",
        "en-IN",
        "fr-FR",
        "de-DE",
        "es-ES",
        "pt-BR",
        "sw-KE",
        "ja-JP",
      ].includes(db.locale)) &&
    (!db.confirmedFrom ||
      (month(db.confirmedFrom) && db.confirmedFrom >= "2000-01")) &&
    (!db.confirmed ||
      (Number.isSafeInteger(db.protectedMinor) &&
        db.protectedMinor >= 0 &&
        Array.isArray(db.wallets) &&
        db.wallets.length &&
        list(
          db.wallets,
          (w) =>
            entity(w) &&
            Number.isSafeInteger(w.opening) &&
            (w.held==null||(Number.isSafeInteger(w.held)&&w.held>=0)) &&
            typeof w.spendable === "boolean",
        ))) &&
    (!db.debts ||
      list(
        db.debts,
        (d) =>
          entity(d) && amount(d.balance) && amount(d.minimum) && amount(d.apr),
      )) &&
    (!db.nickname || text(db.nickname)) &&
    (!db.country || text(db.country)) &&
    month(db.started) &&
    day(db.payday) &&
    (!db.anchor || date(db.anchor)) &&
    (!db.secondDay || day(db.secondDay)) &&
    text(db.frequency) &&
    list(db.names, text) &&
    db.names.length >= 6 &&
    (db.categoryIcons === undefined || (list(db.categoryIcons, name => text(name) && /^[A-Za-z][A-Za-z0-9]{0,79}$/.test(name)) && db.categoryIcons.length === db.names.length - 1)) &&
    list(db.accounts, text) &&
    db.accounts.length &&
    list(db.alerts, (v) => typeof v === "boolean") &&
    plan(db.base) &&
    db.plans &&
    typeof db.plans === "object" &&
    !Array.isArray(db.plans) &&
    Object.entries(db.plans).every(([m, p]) => month(m) && plan(p)) &&
    list(
      db.rows,
      (t) =>
        entity(t) &&
        date(t.day) &&
        amount(t.amount) &&
        (t.principalMinor==null||(Number.isSafeInteger(t.principalMinor)&&t.principalMinor>=0))&&
        Number.isInteger(t.cat) &&
        t.cat >= -2 &&
        t.cat < db.names.length - 1,
    ) &&
    list(
      db.bills,
      (b) =>
        entity(b) &&
        day(b.day) &&
        month(b.start) &&
        (!b.skipped||list(b.skipped,v=>Array.isArray(v)&&month(v[0])&&month(v[1])))&&
        (!b.end || month(b.end)) &&
        amount(b.price),
    ) &&
    list(
      db.goals,
      (g) =>
        entity(g) &&
        (!g.schedule || list(g.schedule, date)) &&
        amount(g.target) &&
        month(g.deadline) &&
        amount(g.monthly) &&
        amount(g.initial ?? 0) &&
        list(g.deposits, (d) => d && date(d.date) && amount(d.amount)),
    )
  );
}

export function endpoint(value) {
  const base = value.trim().replace(/\/+$/, "");
  if (
    !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(base) &&
    !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)
  )
    throw Error("Enter a trusted HTTPS server address without a path.");
  return base;
}

let clerk;
export function bindClerk(base, marker, getToken) {
  const binding = { base, marker, getToken };
  clerk = binding;
  return () => {
    if (clerk === binding) clerk = undefined;
  };
}
// Wake a sleeping service before obtaining a short-lived identity token.
// Only the read-only readiness probe can be repeated.
async function readyForDeletion(base) {
  const url = endpoint(base) + "/health";
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(url, {
        redirect: "error", signal: controller.signal,
      });
      if (response.ok && (await response.json()).ok === true) return;
    } catch {
      // A cold start may close the first connection.
    } finally {
      clearTimeout(timer);
    }
  }
  throw Error("Penny Cloud is unavailable. No deletion request was sent. Check your connection and try again.");
}

export async function request(base, action, body, token) {
  // A cold server can miss the first read. Never replay a write.
  try {
    return await requestOnce(base, action, body, token);
  } catch (e) {
    if (action !== "budget" || body || (e.status && ![502,503,504].includes(e.status))) throw e;
    return requestOnce(base, action, body, token);
  }
}

async function requestOnce(base, action, body, token) {
  if (action === "delete") await readyForDeletion(base);
  if (token?.startsWith("clerk:")) {
    if (
      !clerk?.base ||
      endpoint(base) !== endpoint(clerk.base) ||
      token !== clerk.marker
    )
      throw Error("Sign in to the configured Penny account first.");
    token = await clerk.getToken();
    if (!token) throw Error("Please sign in again.");
  }
  const url = endpoint(base) + "/v1/" + action;
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    action === "delete" ? 90000 : action === "budget" ? 45000 : ["templates","savings-rate"].includes(action) ? 60000 : action === "guidance" ? 40000 : 15000,
  );
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      signal: controller.signal,
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await res.json().catch(() => null);
    if (action === "delete" && (!result || typeof result !== "object" || Array.isArray(result))) {
      const error = Error("Unexpected response from Penny Cloud. Deletion could not be confirmed. Check your account before retrying.");
      error.status = res.status;
      throw error;
    }
    if (!res.ok) {
      const e = Error(result?.error || "Server request failed.");
      e.status = res.status;
      throw e;
    }
    return result;
  } catch (e) {
    if (e.status) throw e;
    if (action==="guidance" && controller.signal.aborted)
      throw Object.assign(Error("Guidance timed out"), {name:"TimeoutError"});
    if (action === "delete") {
      const reason = controller.signal.aborted ? "Penny Cloud took too long to respond." : "Connection interrupted.";
      throw Error(reason + " Deletion could not be confirmed. Check your account before retrying.");
    }
    throw Error(
      "Can’t reach Penny Cloud. Check the address or connection and retry. Your device copy is unchanged.",
    );
  } finally {
    clearTimeout(timer);
  }
}
