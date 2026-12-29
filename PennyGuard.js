import React, { useState, useEffect } from "react";
import { View, Switch, NativeModules } from "react-native";
import { ShieldCheck, LockKeyhole, Smartphone } from "lucide-react-native";
import {
  Shell,
  Row,
  T,
  H,
  Field,
  Action,
  Link,
  Chips,
  Sheet,
  Notice,
  useApp,
  s,
} from "./ui";
import { Panel } from "./Panels";
import { request } from "./cloud";
import { get, put, session } from "./storage";
import { digest, belongsToAccount } from "./sync";
import { valid, monthName } from "./data";
import { cents, major } from "./wallet";
import {
  activeLock,
  guardAction,
  emergency,
  assess,
  redistribute,
  room,
} from "./guardLogic";

const native = NativeModules.PennyMessages;
function Toggle({ title, value, set }) {
  return (
    <View style={s.row}>
      <T b style={s.fill}>
        {title}
      </T>
      <Switch accessibilityLabel={title} value={value} onValueChange={set} />
    </View>
  );
}
function Launchers({ allowed }) {
  const [apps, set] = useState(null),
    [chosen, select] = useState([]),
    [error, warn] = useState(""),
    [filter, search] = useState("");
  useEffect(() => {
    get("guardApps")
      .then((v) => select(v || []))
      .catch(() => {});
  }, []);
  if (!native?.paymentApps) return null;
  return (
    <>
      <Row
        title="Payment shortcuts"
        icon={Smartphone}
        sub="Choose apps to open after checking a payment."
        press={async () => {
          try {
            set(await native.paymentApps());
          } catch {
            warn("Couldn’t list phone apps.");
          }
        }}
      />
      {allowed &&
        chosen.map((a) => (
          <Action
            key={a.id}
            title={"Open " + a.name}
            press={() =>
              native
                .openPayment(a.id)
                .catch(() => warn("This app is unavailable."))
            }
          />
        ))}
      <Notice text={error} />
      {apps && (
        <Sheet title="Choose apps" close={() => set(null)}>
          <T>
            Only launchable apps appear. This list stays on your phone. Penny
            cannot see amounts inside these apps.
          </T>
          <Field label="Find an app" value={filter} set={search} />
          {apps
            .filter((a) => a.name.toLowerCase().includes(filter.toLowerCase()))
            .map((app) => (
              <Toggle
                key={app.id}
                title={app.name}
                value={chosen.some((a) => a.id === app.id)}
                set={(on) => {
                  const next = on
                    ? [...chosen, app]
                    : chosen.filter((a) => a.id !== app.id);
                  select(next);
                  put("guardApps", next).catch(() =>
                    warn("Couldn’t save shortcuts."),
                  );
                }}
              />
            ))}
        </Sheet>
      )}
    </>
  );
}
export function PennyGuard() {
  const { db, today, choose, money, applyGuard, demo, syncStatus } = useApp();
  const [tab, show] = useState(0),
    [amount, type] = useState(""),
    [cat, pick] = useState(-1),
    [from, source] = useState(-1),
    [mode, level] = useState(1),
    [cool, delay] = useState(true),
    [untilEnd, hold] = useState(false),
    [partner, assign] = useState(""),
    [reason, explain] = useState(""),
    [owner, who] = useState(""),
    [code, enter] = useState(""),
    [note, tell] = useState(""),
    [busy, wait] = useState(false),
    [sheet, open] = useState(""),
    [signed, sign] = useState(null);
  useEffect(() => {
    session
      .get()
      .then((v) => sign(!demo && !!JSON.parse(v)?.token))
      .catch(() => sign(false));
  }, [demo]);
  const g = activeLock(
      db,
      demo ? new Date(today + "T12:00:00").getTime() : Date.now(),
    ),
    month = today.slice(0, 7),
    names = db.names.slice(0, -1),
    value = amount.replace(/,(?=\d{3}\b)/g, ""),
    check =
      valid(value) && cat >= 0 && cat < names.length
        ? assess(db, today, cat, cents(+value))
        : null;
  const fmt = (n) => money(major(n), true);
  const overAll =
    valid(value) && room(db, today).every((v) => v < cents(+value));
  const transfer =
    check && from >= 0
      ? Math.min(check.gap, Math.max(0, check.free[from] || 0))
      : 0;
  const limits = db.plans[month] || db.base;
  async function act(op) {
    if (busy) return;
    wait(true);
    tell("");
    open("");
    try {
      const a = {
        op,
        id: g?.id,
        month,
        offset: new Date().getTimezoneOffset(),
        mode: mode ? "Maximum" : "Strict",
        cool,
        untilEnd,
        partner: mode && !untilEnd ? partner : "",
      };
      if (op === "move") Object.assign(a, { from, to: cat, amount: transfer });
      let patch;
      if (op === "move" && !g)
        patch = redistribute(db, today, from, cat, transfer);
      else if (op === "emergency") patch = emergency(db, reason);
      else {
        const account = !demo && JSON.parse(await session.get());
        if (op === "approve") {
          if (!account?.token) throw Error("Sign in to approve a request.");
          await request(
            account.base,
            "guard",
            { op, id: code.trim(), owner: owner.trim() },
            account.token,
          );
          tell("Unlock approved. Any waiting period still applies.");
          return;
        }
        if (g?.cloud || (!g && account?.token)) {
          if (!account?.token || !(await belongsToAccount(account)))
            throw Error("Sign in to the account for this budget.");
          const remote = await request(
            account.base,
            "budget",
            null,
            account.token,
          );
          if (
            !remote.budget ||
            (await digest(remote.budget)) !== (await digest(db))
          )
            throw Error(
              "Wait for your budget to sync, then try again. Check Account & sync if your copies differ.",
            );
          const result = await request(
            account.base,
            "guard",
            { ...a, revision: remote.revision },
            account.token,
          );
          patch = result.patch;
        } else
          patch = guardAction(
            db,
            a,
            demo ? new Date(today + "T12:00:00").getTime() : Date.now(),
          );
      }
      if (!applyGuard(db, patch))
        throw Error(
          "Your budget changed. Check the latest copy before continuing.",
        );
      source(-1);
      explain("");
      tell(
        op === "move"
          ? "Category limits updated. No payment was sent."
          : op === "request"
            ? "Unlock requested."
            : op === "lock"
              ? "Your monthly plan is locked."
              : op === "emergency"
                ? "Emergency unlock recorded."
                : "Plan unlocked.",
      );
    } catch (e) {
      tell(e.message || "Please retry.");
    } finally {
      wait(false);
    }
  }
  const options = (
    <>
      {mode === 1 && (
        <>
          <Toggle title="Lock until month end" value={untilEnd} set={hold} />
          {!untilEnd && (
            <>
              <Toggle title="72-hour cooldown" value={cool} set={delay} />
              <Field
                label="Partner email (optional)"
                value={partner}
                set={assign}
                placeholder="Their Penny account email"
              />
              <T size={14}>
                Your partner signs in and approves your request using a code you
                share. They see no balances.
              </T>
            </>
          )}
        </>
      )}
    </>
  );
  return (
    <Shell title="Penny Guard">
      <Panel tone={g ? 4 : 0}>
        <View style={s.row}>
          <ShieldCheck />
          <H size={21}>{g ? g.mode + " lock" : "Check before paying"}</H>
        </View>
        <T>
          {g
            ? monthName(g.month, true) +
              " · " +
              (g.cloud ? "Penny Cloud" : "This device") +
              " · " +
              (g.untilEnd
                ? "Until month end"
                : (g.hours ? g.hours + "h cooldown" : "Partner approval") +
                  (g.partner && g.hours ? " + partner" : ""))
            : "Check your category and cash before opening a payment app."}
        </T>
      </Panel>
      <Chips
        items={["Payment", "Commitment", "Partner"]}
        index={tab}
        change={(i) => {
          show(i);
          tell("");
        }}
      />
      <Notice text={busy ? "Checking your budget…" : note} />
      {tab === 0 && (
        <>
          <Field
            label={"Payment amount · " + db.currency}
            number
            value={amount}
            set={(v) => {
              type(v);
              source(-1);
              tell("");
            }}
          />
          {overAll && !check && (
            <Panel tone={1}>
              <T b>
                No category has that much left. Choose the purpose to review
                your options.
              </T>
            </Panel>
          )}
          <Row
            title="What is it for?"
            value={names[cat] || "Choose"}
            press={() =>
              choose("Category", names, cat, (i) => {
                pick(i);
                source(-1);
                tell("");
              })
            }
          />
          {check && (
            <Panel
              tone={check.ok ? 4 : 1}
              style={!check.ok && { borderWidth: 2, borderColor: "#bb3737" }}
            >
              <H size={21}>
                {check.ok ? "Within your plan" : "Pause before paying"}
              </H>
              <T>
                {names[cat]} · {fmt(check.free[cat])} left after spending and
                unpaid bills.
              </T>
              {check.cashGap === null ? (
                <T>Confirm your accounts before paying.</T>
              ) : (
                check.cashGap > 0 && (
                  <T b>
                    Short by {fmt(check.cashGap)} in spendable cash. Moving
                    limits won’t add cash.
                  </T>
                )
              )}
              {check.gap > 0 && (
                <>
                  <T b>
                    Move {fmt(check.gap)} into {names[cat]} or reduce the
                    payment.
                  </T>
                  {names.map(
                    (name, i) =>
                      i !== cat &&
                      check.free[i] > 0 && (
                        <Row
                          key={i}
                          title={"From " + name}
                          value={fmt(check.free[i])}
                          press={() => source(i)}
                        />
                      ),
                  )}
                  {transfer > 0 && (
                    <Action
                      disabled={busy}
                      title={"Move " + fmt(transfer) + " from " + names[from]}
                      press={() => open("move")}
                    />
                  )}
                </>
              )}
              {!check.ok && g && (
                <Link
                  title="Emergency unlock"
                  press={() => open("emergency")}
                />
              )}
            </Panel>
          )}
          <Launchers allowed={check?.ok} />
          <T size={14}>
            This check does not send money or block payments outside Penny.
          </T>
        </>
      )}
      {tab === 1 && (
        <>
          {!g ? (
            <Panel tone={3}>
              <H size={20}>{monthName(month, true)}</H>
              <Chips
                items={["Strict", "Maximum"]}
                index={mode}
                change={level}
              />
              <T>
                {mode
                  ? "Choose how early unlocking works."
                  : "Wait 24 hours after requesting an early unlock."}
              </T>
              {options}
              <T>
                {signed
                  ? "Cloud lock · " + syncStatus
                  : "Device only · Sign in before locking for protection after reinstall."}
              </T>
              <Action
                disabled={busy || signed === null}
                title="Review commitment"
                press={() => open("lock")}
              />
            </Panel>
          ) : (
            <>
              <Panel tone={2}>
                <H size={19}>
                  Locked until {new Date(g.end).toLocaleDateString()}
                </H>
                <T>
                  Monthly limits and protected savings are locked. Move unused
                  spending money in Payment.
                </T>
                {g.cloud && (
                  <T>
                    Use Check expiry after month end to verify the server date.
                  </T>
                )}
                {g.requested && (
                  <>
                    <T>
                      Earliest unlock ·{" "}
                      {new Date(
                        g.requested + g.hours * 3600000,
                      ).toLocaleString()}
                    </T>
                    {!!g.partner && (
                      <T>
                        {g.approved
                          ? "Partner approved."
                          : "Share your account email and code " +
                            g.id +
                            " with " +
                            g.partner +
                            "."}
                      </T>
                    )}
                  </>
                )}
                {!g.untilEnd && (
                  <Action
                    disabled={busy}
                    title={
                      g.requested ? "Complete unlock" : "Request early unlock"
                    }
                    press={() => act(g.requested ? "finish" : "request")}
                  />
                )}
                {g.cloud && (
                  <Link title="Check expiry" press={() => act("expiry")} />
                )}
              </Panel>
              <Link title="Emergency unlock" press={() => open("emergency")} />
            </>
          )}
          {(db.guardHistory || []).map((e) => (
            <Row
              key={e.id}
              title={"Emergency · " + new Date(e.at).toLocaleDateString()}
              sub={db.hidden ? "Reason hidden" : e.reason}
            />
          ))}
        </>
      )}
      {tab === 2 && (
        <Panel tone={2}>
          <H size={20}>Approve an early unlock</H>
          <T>
            Only approve if the budget owner has asked you directly. This gives
            no access to their money.
          </T>
          <Field label="Budget owner’s email" value={owner} set={who} />
          <Field label="Request code" value={code} set={enter} />
          <Action
            disabled={busy || !code.trim() || !owner.trim()}
            title="Review approval"
            press={() => open("approve")}
          />
        </Panel>
      )}
      {!!sheet && (
        <Sheet
          title={
            {
              lock: "Lock this month?",
              move: "Move category limits?",
              approve: "Approve unlock?",
              emergency: "Emergency unlock",
            }[sheet]
          }
          close={() => open("")}
        >
          {sheet === "lock" && (
            <>
              {limits.map((v, i) => (
                <Row small key={i} title={db.names[i]} value={money(v, true)} />
              ))}
              <T>
                {mode && untilEnd
                  ? "No ordinary early unlock."
                  : (mode
                      ? cool
                        ? "72-hour cooldown."
                        : ""
                      : "24-hour cooldown.") +
                    (mode && partner
                      ? " Approval from " + partner + " required."
                      : "")}{" "}
                An emergency unlock ends the commitment immediately and saves
                your reason.
              </T>
            </>
          )}
          {sheet === "move" && (
            <T>
              {fmt(transfer)} from {names[from]} to {names[cat]}. Your total
              stays the same.
            </T>
          )}
          {sheet === "approve" && (
            <T>Allow {owner} to unlock their budget after any cooldown?</T>
          )}
          {sheet === "emergency" && (
            <>
              <T>
                This ends the entire lock immediately. The reason is saved with
                your budget and may sync. Leave out sensitive details.
              </T>
              <Field label="Reason" value={reason} set={explain} />
            </>
          )}
          <Action
            disabled={busy}
            title={
              sheet === "lock"
                ? "Commit to my budget"
                : sheet === "emergency"
                  ? "Record and unlock"
                  : "Confirm"
            }
            press={() => act(sheet)}
          />
        </Sheet>
      )}
    </Shell>
  );
}
