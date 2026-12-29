import React, { useState, useEffect } from "react";
import { TextInput, View, Switch, NativeModules } from "react-native";
import { permitPopups } from "./reminder";
import { popupPlan } from "./guardLogic";
import { ReceiptCat } from "./ReceiptCat";
import {
  Circle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Sparkles,
  CircleCheck,
  CircleAlert,
  ArrowLeftRight,
  Check,
  CalendarDays,
  Clock3,
  Users,
  Cloud,
  ShieldCheck,
  LockKeyhole,
  Smartphone,
} from "lucide-react-native";
import {
  Shell,
  Row,
  T,
  H,
  Field,
  Action,
  Link,
  Btn,
  catIcon,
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
function PaymentPopups() {
  const { db, today } = useApp();
  const [enabled, setEnabled] = useState(null);
  useEffect(() => {
    native.guardEnabled().then(setEnabled).catch(() => setEnabled(false));
  }, []);
  const [message, tell] = useState("");
  if (enabled === null) return null;
  const instructions =
    "Swipe down twice, tap Edit and add Check amount to Quick Settings.";
  async function change(on) {
    try {
      await native.guardPopups(on ? JSON.stringify(popupPlan(db, today)) : "");
      setEnabled(on);
      tell(on ? instructions : "");
    } catch {
      tell("Could not update this setting. Try again.");
    }
  }
  return (
    <Panel tone={4}>
      <Rule
        icon={ShieldCheck}
        title="Check before sending"
        value={enabled}
        set={change}
        detail="Check an amount outside Penny, before entering a phone number or confirming payment."
      />
      {enabled && (
        <>
          <T size={13}>
            Tap Check amount in Quick Settings and type the amount. Where text
            selection is allowed, select just the amount and tap Check with
            Penny. Never select a PIN or phone number.
          </T>
          <T size={13}>
            Uses today’s saved plan. No screen monitoring, message access or
            payment blocking is required.
          </T>
          <Link
            title="Add Quick Settings tile"
            press={async () => {
              try {
                tell(
                  (await native.addGuardTile())
                    ? "Check amount is available in Quick Settings."
                    : instructions,
                );
              } catch {
                tell(instructions);
              }
            }}
          />
        </>
      )}
      <Notice text={message} />
    </Panel>
  );
}
function Rule({ icon: Icon, title, detail, value, set }) {
  return (
    <View
      style={[
        s.row,
        {
          gap: 12,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: "#32241420",
        },
      ]}
    >
      <Icon size={21} />
      <View style={s.fill}>
        <T b>{title}</T>
        <T size={13} c="#605650">
          {detail}
        </T>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={set}
        trackColor={{ true: "#168878", false: "#cdc5ba" }}
        thumbColor="#fff"
      />
    </View>
  );
}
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
  const { appearance: theme } = useApp();
  const [typing, focus] = useState(false);
  const [expanded, expand] = useState(false);
  const [invite, invitePartner] = useState(false);
  const Category = catIcon(cat);
  const rule = g?.untilEnd
    ? "Until month end"
    : g?.hours
      ? g.hours + "h cooldown" + (g.partner ? " + partner" : "")
      : "Partner approval";
  const sum = limits.reduce((a, b) => a + cents(b), 0);
  const divider = { borderTopWidth: 1, borderColor: "#35261222" };
  const small = { fontSize: 12, letterSpacing: 1.1 };
  const card = { padding: 20, borderRadius: 25, gap: 14 };
  const muted = "#605650";
  const danger = "#a12839";
  const savings = cents(limits.at(-1));
  const monthly = (
    <Panel tone={g ? 4 : 3} style={card}>
      <View style={[s.row, { gap: 16 }]}>
        <View style={[s.fill, { gap: 4 }]}>
          <T b style={small}>
            {monthName(g?.month || month, true).toUpperCase()}
          </T>
          <T b size={29} adjustsFontSizeToFit numberOfLines={1}>
            {db.hidden ? "••••" : money(major(sum))}
          </T>
          <T size={14}>{g ? g.mode + " lock · " + rule : "Monthly budget"}</T>
        </View>
        <View
          style={[
            s.center,
            {
              width: 74,
              height: 74,
              borderRadius: 38,
              backgroundColor: "#ffffff66",
              transform: [{ rotate: "9deg" }],
            },
          ]}
        >
          <ShieldCheck
            size={50}
            color={theme.ink}
            fill={theme.colors[0]}
            strokeWidth={1.7}
          />
          <Sparkles
            size={19}
            fill="white"
            style={{ position: "absolute", top: -2, right: 0 }}
          />
        </View>
      </View>
      {!!sum && !db.hidden && (
        <View style={{ flexDirection: "row", gap: 4 }}>
          {[sum - savings, savings].map(
            (v, i) =>
              v > 0 && (
                <View
                  key={i}
                  style={{
                    flex: v,
                    height: 9,
                    borderRadius: 6,
                    backgroundColor: i ? theme.chart : theme.accent,
                  }}
                />
              ),
          )}
        </View>
      )}
      <View style={[s.split, { flexWrap: "wrap", gap: 8 }]}>
        {["Spending", "Savings"].map((label, i) => (
          <View key={label} style={[s.row, { gap: 5 }]}>
            <View
              style={{
                height: 8,
                width: 8,
                borderRadius: 5,
                backgroundColor: i ? theme.chart : theme.accent,
              }}
            />
            <T size={14}>
              {label} ·{" "}
              {db.hidden ? "•••" : money(major(i ? savings : sum - savings))}
            </T>
          </View>
        ))}
      </View>
    </Panel>
  );
  function meter(label, n, color) {
    const available = Math.max(0, n),
      missing = Math.max(0, cents(+value) - n);
    return (
      <View style={{ gap: 7 }}>
        <View style={s.split}>
          <T b style={s.fill}>
            {label}
          </T>
          <T size={14}>{fmt(available)} left</T>
        </View>
        <View
          style={{
            backgroundColor: "#382a1815",
            height: 8,
            borderRadius: 9,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              backgroundColor: color,
              width: Math.min(100, (100 * available) / cents(+value)) + "%",
              height: 8,
              borderRadius: 9,
            }}
          />
        </View>
        {missing > 0 && (
          <T size={14} c={danger}>
            {fmt(missing)} short
          </T>
        )}
      </View>
    );
  }
  return (
    <Shell title="Penny Guard">
      <View
        style={{
          flexDirection: "row",
          borderBottomWidth: 1,
          borderColor: "#39281d22",
          marginBottom: 6,
        }}
      >
        {["Payment", "Commitment", "Partner"].map((text, i) => (
          <Btn
            key={text}
            label={text}
            selected={tab === i}
            outer={{ flex: i === 1 ? 1.35 : 1 }}
            onPress={() => {
              show(i);
              tell("");
            }}
            style={[
              s.center,
              {
                minHeight: 46,
                borderBottomWidth: 3,
                borderColor: tab === i ? theme.accent : "transparent",
              },
            ]}
          >
            <T b size={15} c={tab === i ? theme.ink : muted}>
              {text}
            </T>
          </Btn>
        ))}
      </View>
      <Notice text={busy ? "Checking your budget…" : note} />
      {tab === 0 && (
        <>
          {native?.guardPopups && !demo && <PaymentPopups />}
          <Panel tone={check?.ok ? 4 : 0} style={card}>
            <View style={s.row}>
              <View style={[s.fill, { gap: 5 }]}>
                <T b style={small}>
                  PAYMENT AMOUNT
                </T>
                <View style={s.row}>
                  <T b size={19}>
                    {db.currency}
                  </T>
                  <TextInput
                    accessibilityLabel={"Payment amount · " + db.currency}
                    keyboardType="decimal-pad"
                    maxLength={12}
                    placeholder="0"
                    placeholderTextColor="#927933"
                    style={[
                      s.input,
                      {
                        fontSize:
                          value.length > 9 ? 17 : value.length > 6 ? 22 : 35,
                        minHeight: 48,
                      },
                    ]}
                    value={
                      typing || !valid(value)
                        ? amount
                        : Number(value).toLocaleString("en-US", {
                            maximumFractionDigits: 2,
                          })
                    }
                    onFocus={() => focus(true)}
                    onBlur={() => focus(false)}
                    onChangeText={(v) => {
                      type(v);
                      expand(false);
                      source(-1);
                      tell("");
                    }}
                  />
                </View>
              </View>
              {db.showPenny !== false && <ReceiptCat size={83} />}
            </View>
            <Btn
              label="What is it for?"
              onPress={() =>
                choose("Category", names, cat, (i) => {
                  pick(i);
                  source(-1);
                  tell("");
                })
              }
              style={[s.row, divider, { paddingTop: 14, minHeight: 46 }]}
            >
              <Category size={20} color={theme.ink} />
              <T b style={s.fill}>
                {names[cat] || "What is it for?"}
              </T>
              <T size={14}>{cat >= 0 ? "Change" : "Choose"}</T>
              <ChevronDown size={18} />
            </Btn>
          </Panel>
          {g && (
            <View style={[s.row, { justifyContent: "center" }]}>
              <LockKeyhole size={14} />
              <T size={13}>
                {g.mode} · {rule}
              </T>
            </View>
          )}
          {!!amount && !valid(value) && (
            <T c={danger}>Enter a positive amount with up to two decimals.</T>
          )}
          {overAll && !check && (
            <T c={danger}>
              No category has that much left. Choose the purpose to review your
              options.
            </T>
          )}
          {check ? (
            <View style={{ gap: 17, paddingVertical: 8 }}>
              <View style={s.row}>
                {check.ok ? (
                  <ShieldCheck color="#146653" />
                ) : (
                  <CircleAlert color={danger} />
                )}
                <H size={22} c={check.ok ? "#146653" : danger}>
                  {check.ok ? "Within your plan" : "Pause before paying"}
                </H>
              </View>
              {meter(names[cat], check.free[cat], theme.accent)}
              {check.cashGap === null ? (
                <T>Confirm your accounts before paying.</T>
              ) : (
                meter("Spendable cash", check.cashAvailable, theme.chart)
              )}
              <T size={14} c={muted}>
                {check.cashGap > 0
                  ? "Lower the amount or wait for more cash. Moving category limits won’t cover the cash gap."
                  : "Category balances account for spending and unpaid bills."}
              </T>
              {check.gap > 0 && (
                <>
                  <Btn
                    label="Move money"
                    style={[s.row, divider, { paddingTop: 16 }]}
                    onPress={() => expand(!expanded)}
                  >
                    <ArrowLeftRight size={20} />
                    <T b size={18} style={s.fill}>
                      Move money
                    </T>
                    {(check.cashGap > 0 ? !expanded : expanded) ? (
                      <ChevronDown />
                    ) : (
                      <ChevronUp />
                    )}
                  </Btn>
                  {(check.cashGap > 0 ? expanded : !expanded) && (
                    <>
                      {names.map((name, i) => {
                        if (i === cat || check.free[i] <= 0) return null;
                        const Icon = catIcon(i);
                        return (
                          <Btn
                            key={name}
                            label={"From " + name}
                            onPress={() => source(i)}
                            style={[s.row, { minHeight: 45 }]}
                          >
                            <View
                              style={[
                                s.center,
                                {
                                  backgroundColor: theme.tones[i % 5],
                                  width: 40,
                                  height: 40,
                                  borderRadius: 14,
                                },
                              ]}
                            >
                              <Icon size={21} color={theme.ink} />
                            </View>
                            <T b style={s.fill}>
                              {name}
                            </T>
                            <T>{fmt(check.free[i])}</T>
                            {from === i ? (
                              <Check size={19} />
                            ) : (
                              <ChevronRight size={18} />
                            )}
                          </Btn>
                        );
                      })}
                      {!check.free.some((v, i) => i !== cat && v > 0) && (
                        <T>No other category has funds to move.</T>
                      )}
                      {transfer > 0 && (
                        <Action
                          disabled={busy}
                          title={
                            "Move " + fmt(transfer) + " from " + names[from]
                          }
                          press={() => open("move")}
                        />
                      )}
                    </>
                  )}
                </>
              )}
              {!check.ok && g && (
                <Link
                  title="Emergency unlock"
                  press={() => open("emergency")}
                />
              )}
            </View>
          ) : (
            !overAll && (
              <T c={muted}>
                Enter the amount and pick a category to check your budget before
                paying.
              </T>
            )
          )}
          <Launchers allowed={check?.ok} />
          <T size={13} c={muted}>
            Penny checks your plan. You still control payments in other apps.
          </T>
        </>
      )}
      {tab === 1 && (
        <>
          {monthly}
          {!g ? (
            <>
              <H size={21}>Choose your protection</H>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {["Strict", "Maximum"].map((title, i) => (
                  <Btn
                    key={title}
                    label={title}
                    selected={mode === i}
                    outer={s.fill}
                    onPress={() => level(i)}
                    style={{
                      gap: 6,
                      padding: 13,
                      borderWidth: 1.5,
                      borderColor: i === mode ? theme.ink : "#32241428",
                      borderRadius: 18,
                      backgroundColor:
                        mode === i ? theme.tones[0] : "transparent",
                    }}
                  >
                    <View style={s.split}>
                      <T b size={17}>
                        {title}
                      </T>
                      {mode === i ? (
                        <CircleCheck size={19} />
                      ) : (
                        <Circle size={19} color={muted} />
                      )}
                    </View>
                    <T size={13}>{i ? "Custom rules" : "24-hour wait"}</T>
                  </Btn>
                ))}
              </View>
              {mode === 1 ? (
                <View style={{ gap: 4 }}>
                  <Rule
                    icon={CalendarDays}
                    title="Until month end"
                    detail="Emergency unlock only"
                    value={untilEnd}
                    set={hold}
                  />
                  {!untilEnd && (
                    <>
                      <Rule
                        icon={Clock3}
                        title="72-hour cooldown"
                        detail="Starts when you ask to unlock"
                        value={cool}
                        set={delay}
                      />
                      <Rule
                        icon={Users}
                        title="Partner approval"
                        detail="A trusted person approves early unlocks"
                        value={invite}
                        set={(v) => {
                          invitePartner(v);
                          if (!v) assign("");
                        }}
                      />
                      {invite && (
                        <Field
                          label="Partner email"
                          value={partner}
                          set={assign}
                          placeholder="Their Penny account email"
                        />
                      )}
                      {invite && (
                        <T size={14}>
                          Share your request code with your partner. They won’t
                          see your balances.
                        </T>
                      )}
                    </>
                  )}
                </View>
              ) : (
                <T>Wait 24 hours after requesting an early unlock.</T>
              )}
              <View style={s.row}>
                {signed ? <Cloud size={18} /> : <Smartphone size={18} />}
                <T size={13} c={muted} style={s.fill}>
                  {signed
                    ? "Penny Cloud · " + syncStatus
                    : "Device only. Sign in before locking to keep your commitment after reinstalling."}
                </T>
              </View>
              <Action
                disabled={
                  busy ||
                  signed === null ||
                  !!(mode && !untilEnd && invite && !partner.trim())
                }
                title="Review commitment"
                press={() => open("lock")}
              />
            </>
          ) : (
            <>
              <View style={{ gap: 14 }}>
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
              </View>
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
