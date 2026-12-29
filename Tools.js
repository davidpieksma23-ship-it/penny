import { RateFields, earns, rateError } from "./SavingsRate";
import { TimeField } from "./TimeField";
import { chatPlan } from "./chatPlan";
import { palette } from "./ui";
import { Pocket } from "./MoneyMotion";
import { assigned } from "./wallet";
import { intent as navigateIntent } from "./navigation";
import { Arrive } from "./Motion";
import { rolloverReview } from "./rolloverLogic";
import { Banner, Tiles, Panel as Tint } from "./Panels";
import { BillAlerts } from "./BillAlerts";
import { ChatEntry } from "./ChatEntry";
import { entryDraft } from "./transactionIntent";
import { Approval } from "./Advisor";
import { propose } from "./budgetActions";
import { interpret, reactionFacts } from "./reactions";
import { ChatSticker, Thinking } from "./ChatSticker";
import { Graph as Plot } from "./Scenes";
import { outlook as project } from "./projections";
import {
  Columns,
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import { Dictate } from "./Speak";
import { ChatPhoto, pickPhoto } from "./ChatPhoto";
import { pennyServer } from "./publicConfig";
import { useIdentity } from "./Identity";
import { MoneySticker } from "./MoneySticker";
import {
  expenseList,
  askOnline,
  cleanReply,
  stickerFor,
  threads,
  recentTurns,
  appendSpeech,
  clarifyAmount,
  questionLimit,
} from "./chat";
import { Menu, Send, ChevronLeft, ImagePlus } from "lucide-react-native";
import { TextInput, Image } from "react-native";
import { white, ink } from "./ui";
import { Art, Big } from "./Scenes";
import { Surface, Caption } from "./Surface";
import { permit } from "./reminder";
import { Purchase } from "./Depth";
import React, { useState } from "react";
import { View, Switch, Platform } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  Wallet,
  Coins,
  CalendarDays,
  MessageSquareText,
  PiggyBank,
  User,
  Globe,
  MessageCircle,
  ArrowLeftRight,
  Plus,
  Upload,
} from "lucide-react-native";
import {
  T,
  H,
  Shell,
  s,
  Btn,
  Chips,
  Action,
  Row,
  Field,
  Link,
  Sheet,
  gray,
  red,
  Notice,
  useApp,
  Section,
  useMotionOff,
} from "./ui";
import { Penny } from "./Penny";
import { Select, personalities, focuses } from "./Setup";
import {
  releaseSavings,
  forecast,
  guidance,
  short,
  valid,
  fmt,
  round,
  ledger,
} from "./data";
import { totals, reconcile, cents, major } from "./wallet";
import { preview } from "./imports";
import * as Picker from "expo-document-picker";
import { File } from "expo-file-system";
import Papa from "papaparse";
import { session } from "./storage";
import { request } from "./cloud";

export function Balance({ value, negative, compact }) {
  const reduce = useMotionOff();
  return (
    <Animated.View
      style={{ width: "100%" }}
      key={value}
      entering={reduce ? undefined : FadeInDown.duration(220)}
    >
      <H
        size={compact ? 37 : Math.min(54, 410 / value.length)}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          textAlign: compact ? "left" : "center",
          letterSpacing: -1.25,
          fontFamily: "Body",
          ...(compact
            ? { color: negative ? "#FFC6AE" : "#FFFBEF" }
            : negative
              ? { color: red }
              : {}),
        }}
      >
        {value}
      </H>
    </Animated.View>
  );
}
export function voice(db, text) {
  if (db.personality === "Direct") return text;
  return (db.personality === "Playful" ? "Penny’s pick · " : "") + text;
}
function Toggle({ title, value, set }) {
  return (
    <View style={[s.split, { minHeight: 46 }]}>
      <T style={s.fill}>{title}</T>
      <Switch
        trackColor={{ true: "#a6ded4" }}
        thumbColor={value ? "#00877f" : undefined}
        accessibilityLabel={title}
        value={!!value}
        onValueChange={set}
      />
    </View>
  );
}
export function Preferences() {
  const { db, save, demo, go, p, widgetFigures, toggleWidgets, guard } =
      useApp(),
    [error, warn] = useState("");
  const mobile = !demo && Platform.OS !== "web";
  const [channel, switchChannel] = useState(0);
  const pref = (key, fallback) => ({
    value: db[key] ?? fallback,
    set: (v) => save({ [key]: v }),
  });
  return (
    <Shell setup title={p.reminders ? "Notifications" : "Preferences"}>
      {!p.reminders && (
        <>
          <Banner title="Personalise Penny" art="face" />
          <Tint tone={3}>
            <Select
              label="Personality"
              items={personalities}
              icon={User}
              {...pref("personality", "Warm")}
            />
            <Select
              label="Main priority"
              items={focuses}
              {...pref("focus", "Spend less")}
            />
            <Select
              label="Number format"
              items={[
                "en-US",
                "en-GB",
                "en-IN",
                "fr-FR",
                "de-DE",
                "es-ES",
                "pt-BR",
                "sw-KE",
                "ja-JP",
              ]}
              {...pref("locale", "en-US")}
            />
          </Tint>
          <Tint tone={0}>
            <Toggle title="Show Penny" {...pref("showPenny", true)} />
            <Toggle title="Reduce motion" {...pref("still", false)} />
            <Toggle title="Haptic feedback" {...pref("haptics", true)} />
            <Toggle title="Hide amounts on Home" {...pref("hidden", false)} />
          </Tint>
          {Platform.OS === "android" && !demo && (
            <Toggle
              title="Show amounts on widgets"
              value={widgetFigures}
              set={toggleWidgets}
            />
          )}
          {Platform.OS === "android" && !demo && (guard || db.hidden) && (
            <T>Widget amounts stay hidden while privacy controls are on.</T>
          )}
        </>
      )}
      {p.reminders && mobile && (
        <Chips
          items={["On my phone", "In Penny"]}
          index={channel}
          change={switchChannel}
        />
      )}
      {p.reminders && (!mobile || channel === 1) && (
        <>
          <Banner
            title="In-app notifications"
            hint="Choose which updates you want to see."
            tone={2}
            art="calendarCat"
          />
          <Tint tone={4}>
            <Select
              label="Category alert threshold"
              items={["50%", "75%", "80%", "90%", "100%"]}
              value={(db.threshold ?? 80) + "%"}
              set={(v) => save({ threshold: parseInt(v) })}
            />
            {["Category usage", "Upcoming bills", "Monthly plan"].map(
              (title, i) => (
                <Toggle
                  key={title}
                  title={title}
                  value={db.alerts[i]}
                  set={(v) =>
                    save({
                      alerts: db.alerts.map((a, j) => (j === i ? v : a)),
                      read: false,
                    })
                  }
                />
              ),
            )}
          </Tint>
        </>
      )}
      {p.reminders && mobile && channel === 0 && (
        <>
          <Tint tone={0}>
            <View style={s.row}>
              <View style={s.fill}>
                <T b size={19}>
                  Your schedule
                </T>
                <T size={14}>Choose when phone alerts arrive.</T>
              </View>
              {db.showPenny !== false && <Print id="calendarCat" max={58} />}
            </View>
            <TimeField
              label="Reminder time"
              value={[db.hour ?? 9, db.reminderMinute ?? 0]
                .map((n) => String(n).padStart(2, "0"))
                .join(":")}
              set={(v) => {
                const [hour, reminderMinute] = v.split(":").map(Number);
                save({ hour, reminderMinute });
              }}
            />
          </Tint>
          <Tint tone={2}>
            <BillAlerts />
          </Tint>
          <Tint tone={3} style={{ gap: 2 }}>
            <T b size={18}>
              Budget & check-ins
            </T>
            {Object.entries({
              healthPing: "Budget warnings and wins",
              payPing: "Expected payday",
              wishPing: "Wish list review",
              weekPing: "Sunday reflection",
            }).map(([key, title]) => (
              <Toggle
                key={key}
                title={title}
                value={!!db[key]}
                set={async (on) => {
                  try {
                    if (on && !(await permit()))
                      return warn("Allow notifications in device settings.");
                    save({ [key]: on });
                    warn("");
                  } catch {
                    warn("Notifications unavailable.");
                  }
                }}
              />
            ))}
          </Tint>
          <Notice text={error} />
          {Platform.OS === "android" && (
            <Row
              icon={MessageSquareText}
              sub="Payment drafts and location"
              title="Transaction alerts"
              press={() => go("Advisor", { tab: "alerts" })}
            />
          )}
        </>
      )}
      {!p.reminders && (
        <T size={14} c={gray}>
          Your device’s Reduce Motion setting always takes priority.
        </T>
      )}
    </Shell>
  );
}
export function Wallets() {
  const { db, save, go, money, choose, p, today, nav, demo } = useApp(),
    [reserves, showReserves] = useState(!!p.reserves),
    [release, setRelease] = useState(null),
    change = releaseSavings(db, release || ""),
    after = change && forecast({ ...db, ...change }, today),
    accounts = totals(db);
  const [hidden, hide] = useState(!!db.hidden);
  const [editor, edit] = useState(() => {
      const w = accounts?.values.find((a) => a.name === p.edit);
      return w ? { ...w, existing: true, value: String(major(w.value)) } : null;
    }),
    [pending, changePending] = useState(String(major(db.pendingMinor || 0))),
    [buffer, changeBuffer] = useState(String(major(db.bufferMinor || 0))),
    [reserve, protect] = useState(String(major(db.protectedMinor || 0))),
    [error, warn] = useState("");
  function commit() {
    const { name, value, spendable, kind, existing } = editor;
    if (
      !name.trim() ||
      (!existing && db.accounts.includes(name.trim())) ||
      !valid(value.replace(/^-/, ""), true)
    )
      return warn("Enter a unique name and balance. Use a minus for debt.");
    if (editor.held && (!spendable || cents(+value) < editor.held))
      return warn(
        "Release the protected amount before excluding or reducing this balance.",
      );
    if (earns(editor) && rateError(editor.rate))
      return warn(rateError(editor.rate));
    const wallets = reconcile(db, name.trim(), +value, spendable, kind).map(
      (w) =>
        w.name === name.trim()
          ? { ...w, rate: earns(editor) ? editor.rate : undefined }
          : w,
    );
    save({ wallets, accounts: wallets.map((w) => w.name) });
    if (p.edit) return nav.goBack();
    edit(null);
    warn("");
  }
  if (!db.confirmed)
    return (
      <Shell setup title="Accounts">
        <Action
          title="Confirm opening balance"
          press={() => go("Income", { edit: true })}
        />
      </Shell>
    );
  if (editor)
    return (
      <Shell
        setup
        title={editor.existing ? "Reconcile" : "Add account"}
        back={() => {
          warn("");
          if (p.edit) return nav.goBack();
          edit(null);
        }}
      >
        <Field
          label="Account name"
          icon={Wallet}
          value={editor.name}
          editable={!editor.existing}
          set={(name) => edit({ ...editor, name })}
        />
        <Select
          label="Type"
          icon={Wallet}
          items={[
            "Bank",
            "Cash",
            "Savings",
            "Mobile money",
            "Credit card",
            "Custom",
          ]}
          value={editor.kind}
          set={(kind) =>
            edit({
              ...editor,
              kind,
              spendable: !["Savings", "Credit card"].includes(kind),
            })
          }
        />
        {earns(editor) && (
          <RateFields
            value={editor.rate}
            set={(rate) => edit({ ...editor, rate })}
          />
        )}
        <Field
          label="Current balance"
          icon={Coins}
          value={editor.value}
          set={(value) => edit({ ...editor, value })}
        />
        <T c={gray}>
          Enter debt as a negative balance. Reconciliation adjusts the opening
          balance and keeps all transactions.
        </T>
        <Toggle
          title="Include in spendable funds"
          value={editor.spendable}
          set={(spendable) => edit({ ...editor, spendable })}
        />
        <Notice text={error} />
        <Action title="Save account" press={commit} />
      </Shell>
    );
  return (
    <Shell brand>
      <H>Accounts</H>
      <Pocket hidden={hidden} hide={hide}>
        <T b size={21}>
          Total balance
        </T>
        <Figure size={39}>
          {hidden ? "••••" : money(major(accounts.net))}
        </Figure>
      </Pocket>
      {forecast(db, today) && (
        <Row
          title="Safe to spend"
          value={hidden ? "••••" : money(forecast(db, today).free, true)}
          press={() => go("Safe")}
        />
      )}
      {accounts.values
        .filter((w) => !w.archived)
        .map((w, i) => (
          <Strip
            key={w.id}
            title={w.rate?.pending != null ? w.name + " · Review rate" : w.name}
            value={hidden ? "••••" : money(major(w.value))}
            color={[2, 4, 1][i % 3]}
            Icon={Wallet}
            on={() => go("AccountView", { name: w.name })}
          />
        ))}
      <Tiles
        items={[
          [
            "Transfer",
            "Between accounts",
            () => go("Entry", { transfer: true }),
            ArrowLeftRight,
          ],
          [
            "Reconcile",
            "Match a balance",
            () =>
              choose(
                "Select account",
                accounts.values.map((w) => w.name),
                -1,
                (i) => {
                  const w = accounts.values[i];
                  edit({ ...w, existing: true, value: String(major(w.value)) });
                },
              ),
            Wallet,
          ],
          [
            "Add account",
            "",
            () => edit({ name: "", value: "", kind: "Bank", spendable: true }),
            Plus,
          ],
        ]}
      />
      {accounts.values.some((w) => w.archived) && <H>Archived accounts</H>}
      {accounts.values
        .filter((w) => w.archived)
        .map((w) => (
          <Row
            key={w.id}
            title={w.name}
            press={() => go("AccountView", { name: w.name })}
          />
        ))}
      {Platform.OS === "android" && db.currency === "KES" && !demo && (
        <Row
          title="Transaction alerts"
          icon={MessageSquareText}
          sub="Balance tracking and transaction alerts"
          press={() => go("Advisor", { tab: "alerts" })}
        />
      )}

      <Row
        title="Savings & reserves"
        press={() => {
          protect(String(major(db.protectedMinor || 0)));
          changePending(String(major(db.pendingMinor || 0)));
          changeBuffer(String(major(db.bufferMinor || 0)));
          warn("");
          showReserves(true);
        }}
      />
      {reserves && release !== null && (
        <Sheet title="Release savings" close={() => setRelease(null)}>
          <Tint tone={2}>
            <Section
              title={money(major(db.protectedMinor || 0)) + " protected"}
            />
            <T>
              Shared amount available ·{" "}
              {money(major((db.protectedMinor || 0) - assigned(db)))}. Your
              account balances stay the same.
            </T>
          </Tint>
          <Field
            number
            label="Amount to release"
            icon={PiggyBank}
            value={release}
            set={setRelease}
          />
          {!!release && !change && (
            <Notice text="Enter a positive amount up to your protected savings." />
          )}
          {change && (
            <Tint tone={1}>
              <T b>Still protected · {money(major(change.protectedMinor))}</T>
              {after && (
                <T>
                  {after.free < 0 ? "Still short" : "Safe to spend"} ·{" "}
                  {money(Math.abs(after.free))} · {money(after.perDay, true)} a
                  day
                </T>
              )}
            </Tint>
          )}
          <T>
            Record the emergency purchase as an expense when you pay. If you
            move cash between accounts, record that separately under Accounts →
            Transfer.
          </T>
          <Action
            title={change ? "Release " + money(+release) : "Confirm release"}
            disabled={!change}
            press={() => {
              if (!change) return;
              save((current) => releaseSavings(current, release));
              protect(String(major(change.protectedMinor)));
              setRelease(null);
              showReserves(false);
            }}
          />
          <Action light title="Cancel" press={() => setRelease(null)} />
        </Sheet>
      )}
      {reserves && release === null && (
        <Sheet title="Savings & reserves" close={() => showReserves(false)}>
          <Tint tone={2}>
            <Section title="Protected savings" />
            <T>
              Total protection includes {money(major(assigned(db)))} assigned to
              specific accounts. Open an account to release its share.
            </T>
            {accounts.values
              .filter((w) => w.spendable && !w.archived)
              .map((w) => (
                <Row
                  key={w.id}
                  title={w.name}
                  value={money(major(w.held || 0))}
                  press={() => {
                    showReserves(false);
                    go("AccountView", { name: w.name, options: true });
                  }}
                />
              ))}
            {(db.protectedMinor || 0) > assigned(db) && (
              <Action
                title="Release savings for an emergency"
                press={() => setRelease("")}
              />
            )}
            <T c={gray}>
              To move savings, transfer with your bank first, then record it in
              Accounts → Transfer. Keep the same protection between spendable
              accounts. If you move protected money to an excluded account,
              reduce this hold by that amount to avoid counting it twice.
            </T>
            <Field
              label="Total protected including assigned savings"
              icon={PiggyBank}
              number
              value={reserve}
              set={protect}
            />
          </Tint>
          <Tint tone={1}>
            <Section title="Pending payments & buffer" />
            <T>
              Enter payments missing from both your balance and bills. Clear
              them when they post.
            </T>
            <Field
              label="Pending payments"
              icon={CalendarDays}
              number
              value={pending}
              set={changePending}
            />
            <Field
              label="Safety buffer"
              icon={Coins}
              number
              value={buffer}
              set={changeBuffer}
            />
          </Tint>
          {[reserve, pending, buffer].every((v) => valid(v, true)) && (
            <Banner
              title={
                "Total set aside · " + money(+reserve + +pending + +buffer)
              }
            />
          )}
          <Notice text={error} />
          <Action
            title="Update reserves"
            press={() => {
              if (![reserve, pending, buffer].every((v) => valid(v, true)))
                return warn("Use zero or a positive amount.");
              if (
                cents(+reserve) > (db.protectedMinor || 0) &&
                cents(+reserve) > cents(forecast(db, today)?.balances ?? 0)
              )
                return warn(
                  "Savings inside spending accounts cannot exceed their balance. Add a separate savings account for money held elsewhere.",
                );
              if (cents(+reserve) < assigned(db))
                return warn(
                  "Release assigned savings from their account first.",
                );
              save({
                protectedMinor: cents(+reserve),
                pendingMinor: cents(+pending),
                bufferMinor: cents(+buffer),
              });
              warn("Saved on this device.");
            }}
          />
        </Sheet>
      )}
    </Shell>
  );
}
export function Forecast() {
  const [details, show] = useState(false);
  const { db, today, money, go, nav } = useApp();
  const f = forecast(db, today);
  return (
    <Shell title="Cash-flow forecast">
      <Chips
        items={["This plan", "30 days", "90 days"]}
        index={0}
        change={(i) =>
          i && nav.replace("Projection", { range: i === 2 ? 90 : 30 })
        }
      />
      {f ? (
        <>
          <Tint tone={1}>
            <Figure>{money(f.free)}</Figure>
            <H>{f.free < 0 ? "Shortfall" : "available"}</H>
            <T b size={21}>
              {f.count}{" "}
              {f.flexible ? "days of planned spending." : "days until payday."}
            </T>
          </Tint>
          <View style={{ borderRadius: 14, backgroundColor: "#cce8ff" }}>
            <Plot
              values={project(
                db,
                today,
                Math.min(f.count, 90),
                f.perDay,
                0,
              ).map((x) => x.scenario)}
            />
            <T>Projected balance at {money(f.perDay)} a day</T>
          </View>
          <Print id="peek" label="Penny" max={185} />
          <Action title="See my plan" press={() => go("Budget")} />
          <Row title="Scenario planner" press={() => go("Timeline")} />
          <Link title="How it adds up" press={() => show(true)} />
          {details && (
            <Sheet title="How it adds up" close={() => show(false)}>
              <Row
                title="Spendable accounts"
                value={money(f.balances)}
                press={() => {
                  show(false);
                  go("Wallets");
                }}
              />
              <Row
                title="Savings, holds & buffer"
                value={money(f.protected ? -f.protected : 0)}
                press={() => {
                  show(false);
                  go("Wallets", { reserves: true });
                }}
              />

              {f.dueBills.map((b) => (
                <Row
                  key={b.id + b.date}
                  title={b.name}
                  sub={short(b.date)}
                  value={money(-b.price)}
                  press={() => {
                    show(false);
                    go("Bills", {
                      billId: b.id,
                      occurrence: b.occurrence,
                      period: b.date.slice(0, 7),
                    });
                  }}
                />
              ))}
              <T c={gray}>
                Only unpaid bills due today or overdue count here. Future income
                is excluded.
              </T>
              <Action
                title="Edit pay schedule"
                press={() => {
                  show(false);
                  go("Income", { edit: true });
                }}
              />
            </Sheet>
          )}
        </>
      ) : (
        <Action
          title="Confirm pay and balance"
          press={() => go("Income", { edit: true })}
        />
      )}
    </Shell>
  );
}
export function Companion() {
  const { db, today, go, money, demo, save, nav, p, resume, reset } = useApp(),
    f = forecast(db, today);
  const identity = useIdentity();
  const [entry, editEntry] = useState(null);
  const [proposal, previewChange] = useState(null);
  const [photoError, photoWarn] = useState("");
  const [photo, attach] = useState(null);
  const [picking, pick] = useState(false);
  React.useEffect(() => {
    const abort = new AbortController();
    fetch(pennyServer + "/health", { signal: abort.signal }).catch(() => {});
    return () => abort.abort();
  }, []);
  async function choosePhoto() {
    pick(true);
    try {
      const value = await pickPhoto();
      if (value) {
        attach(value);
        notify("");
      }
    } catch {
      notify("Couldn’t open this photo. Try a smaller picture.");
    } finally {
      pick(false);
    }
  }
  const [listening, onListening] = useState(false);
  const [query, type] = useState(p.question || ""),
    [menu, show] = useState(""),
    [search, find] = useState(""),
    [temporary, keep] = useState([]),
    [selected, select] = useState(null),
    [busy, wait] = useState(false);
  const l = ledger(db, today.slice(0, 7), today);
  const [purchase, priceFor] = useState(0);
  const scrollRef = React.useRef(null);
  const [fresh, markFresh] = useState("");
  const reducedChat = useMotionOff();
  const stored = db.conversations || [];
  const groups = threads(
    temporary.length
      ? [...temporary, ...stored].sort(
          (a, b) => parseInt(b.id || "0", 36) - parseInt(a.id || "0", 36),
        )
      : stored,
  );
  const thread = selected || groups.keys().next().value || "first";
  const messages = groups.get(thread) || [];
  function switchChat(id) {
    markFresh("");
    select(id);
    show("");
    find("");
    priceFor(0);
    type("");
    notify("");
    requireLogin(false);
    attach(null);
  }
  const [notice, notify] = useState("");
  const [needsLogin, requireLogin] = useState(false);
  async function send(retry = null) {
    const image = retry ? null : photo;
    const question =
      retry?.question ||
      query.trim() ||
      (image ? "Help me understand this photo." : "");
    if (busy || listening || picking || !question) return;
    if (question.length > questionLimit)
      return notify(
        "This draft exceeds 12,000 characters. Split it into two messages. Your draft is still here.",
      );
    const destination = !retry && !image && navigateIntent(db, question);
    if (f && destination && /^(open|show|take me|go to)/i.test(question))
      return go(...destination);
    if (demo) {
      notify(
        "Online chat isn’t available in the demo. Exit the demo and sign in to chat.",
      );
      return;
    }
    const previous =
      messages[
        retry
          ? messages.findIndex((v) => v.id === retry.id) - 1
          : messages.length - 1
      ];
    const id = retry?.id || Date.now().toString(36);
    const remember = retry
      ? stored.some((v) => v.id === id)
      : db.memory !== false;
    function storeRow(value) {
      const write = (rows) =>
        rows.some((v) => v.id === id)
          ? rows.map((v) => (v.id === id ? value : v))
          : value.answer
            ? rows
            : [value, ...rows];
      if (remember)
        save((current) => ({
          conversations: write(current.conversations || []),
        }));
      else keep(write);
    }
    const setup = p.setupPlan && !db.confirmed;
    const context = setup ? { ...db, currency: p.currency } : db;
    let plan = !image && !retry && chatPlan(context, today, question, previous);
    if (
      !plan &&
      !image &&
      f?.reviewHold &&
      /shortfall|in the red|can i spend|safe to spend|how much.*spend|daily guide|negative balance/i.test(
        question,
      )
    )
      plan = {
        answer:
          "Your spending accounts hold " +
          money(f.balances) +
          ". Penny is reserving " +
          money(f.reviewHold) +
          " of that for unassigned savings. The " +
          money(-f.free) +
          " gap is a budget calculation, not proof of debt. Open Home → Check savings. If that money is separate, select its account and confirm the correction.",
      };
    const clarification =
      !image && !retry && !plan && clarifyAmount(question, previous);
    if (clarification) plan = { answer: clarification };
    const listSummary =
      !image &&
      !retry?.imageId &&
      expenseList(question, context.currency, previous);
    if (
      listSummary &&
      !plan?.change &&
      !plan?.draft &&
      !plan?.answer &&
      (listSummary.unclear ||
        (/^(?:my )?(?:income|salary)\b|^(?:yes|rent)\b/i.test(question) &&
          !/\?|\b(?:suggest|help|create|make|how|what|should|advice|save)\b/i.test(
            question,
          )))
    ) {
      if (retry) {
        storeRow({ ...retry, answer: listSummary.answer });
        notify("");
        return;
      }
      plan = { answer: listSummary.answer };
    }
    // Give the coach the full description when the local grammar has no preview.
    if (
      f &&
      question.length > 360 &&
      plan?.lines?.length === 0 &&
      !plan.draft &&
      !plan.change
    )
      plan = null;
    if (setup && plan?.change) {
      plan = plan.change.wallets
        ? {
            ...plan,
            db,
            change: { ...plan.change, ...p.profile, currency: p.currency },
          }
        : null;
    }
    if (plan || !f) {
      const answer =
        plan?.answer ||
        (plan?.change
          ? "I prepared a preview. Only approved changes affect your budget."
          : plan?.title ||
            "Start with your balances, for example “I have 2000 in Zed and 500 in M-PESA”.");
      const message = {
        id,
        thread,
        question,
        answer,
        date: today,
        ...(!plan?.change && plan?.draft ? { draft: plan.draft } : {}),
      };
      if (f && db.memory !== false)
        save((current) => ({
          conversations: [message, ...(current.conversations || [])],
        }));
      else keep((rows) => [message, ...rows]);
      select(thread);
      type("");
      notify("");
      requireLogin(false);
      priceFor(0);
      if (plan?.change) previewChange({ ...plan, localQuestion: question });
      return;
    }
    const intent = interpret(
      question,
      previous?.question,
      db.currency,
      previous?.carGoal,
    );
    const local = intent.price ? forecast(db, today, intent.price) : f;
    const { mood, ...facts } = reactionFacts(
      intent,
      f.free,
      local.free,
      local.perDay,
      f.count,
    );
    markFresh(id);
    const row = {
      id,
      thread,
      question,
      ...(retry?.imageId ? { imageId: retry.imageId } : {}),
      date: today,
      answer: "",
      mood,
      sticker: stickerFor(question, mood),
      ...(intent.mood === "fund" && intent.target > intent.saved
        ? {
            carGoal: {
              remaining: Math.round((intent.target - intent.saved) * 100) / 100,
              currency: db.currency,
            },
          }
        : {}),
      ...(intent.mood === "goal" && intent.price
        ? { carGoal: { price: intent.price, currency: db.currency } }
        : {}),
    };
    select(thread);
    if (!image) storeRow(row);
    if (!retry && !image) type("");
    notify("");
    requireLogin(false);
    priceFor(0);
    const draftEntry = entryDraft(db, row, previous);
    const recorded =
      draftEntry && db.rows.some((t) => t.sourceId === draftEntry.id);
    const action = draftEntry ? null : propose(db, today, question);
    const review =
      /\b(roll\s*over|unspent|unaccounted|leftover|missing money)\b/i.test(
        question,
      )
        ? rolloverReview(db, today)
        : null;
    const summary = {
      ...(review
        ? {
            rolloverMonth: review.month,
            rolloverUnused: major(review.unused),
            rolloverMaximum: major(review.limit),
            rolloverPending: !!review.due,
          }
        : {}),
      history: recentTurns(messages, retry?.id),
      preferredName: db.nickname || db.name,
      categories: l.used.map((amount, i) => ({
        name: db.names[i],
        spent: amount,
        limit: l.limits[i],
      })),
      income: l.income,
      expected: l.expected,
      preview: recorded
        ? "recorded"
        : draftEntry
          ? "entry"
          : action?.change
            ? "pending"
            : action
              ? "blocked"
              : "",
      available: f.free,
      daily: f.perDay,
      ...facts,
      intent: intent.mood,
      yearEnd: intent.yearEnd,
      days: f.count,
      protected: f.protected,
      bills: f.dueNow,
      spent: l.spent,
      budget: l.budget,
      currency: db.currency,
      country: db.country || "",
      focus: db.focus || "",
      personality: db.personality || "Warm",
    };
    wait(true);
    try {
      const auth = identity?.account || JSON.parse(await session.get());
      if (image) {
        if (!auth?.token)
          throw Object.assign(Error("Sign in first"), { status: 401 });
        const uploaded = await request(
          auth.base,
          "chat-photo",
          { photo: image },
          auth.token,
        );
        if (!uploaded.id) throw Error("Upload failed");
        row.imageId = uploaded.id;
        storeRow(row);
        attach(null);
        type("");
      }
      if (row.imageId) summary.imageId = row.imageId;
      const answer = await askOnline(request, auth, question, summary);
      storeRow({ ...row, answer });
      if (action) priceFor(0);
      if (draftEntry && !recorded) editEntry(draftEntry);
      previewChange(action);
      if (!draftEntry && !action && mood === "check") priceFor(intent.price);
    } catch (e) {
      if (listSummary && e.status !== 401 && !draftEntry && !action?.change) {
        storeRow({
          ...row,
          answer:
            "Calculated on this phone. Online advice is unavailable. No changes made.\n" +
            listSummary.answer,
        });
        return;
      }
      requireLogin(e.status === 401 || /sign in/i.test(e.message));
      notify(
        image && !row.imageId && e.status !== 401
          ? e.status
            ? e.message
            : "Photo upload failed. Try again."
          : e.status === 429
            ? "The AI service is busy. Try again later."
            : e.status === 401
              ? "Sign in to retry."
              : e.status === 503
                ? "Penny couldn’t get a verified reply. Your question is here to retry."
                : e.status
                  ? "Penny couldn’t process this request. Try again."
                  : e.name === "TimeoutError"
                    ? "Penny took too long. Your question is here to retry."
                    : "Couldn’t reach Penny Cloud. Check your connection and retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Shell
      title="Ask Penny"
      scrollRef={scrollRef}
      right={
        f && (
          <Btn
            label="Chat menu"
            disabled={busy || listening}
            style={s.round}
            onPress={() => show("Chat menu")}
          >
            <Menu color={ink} size={23} />
          </Btn>
        )
      }
      setup
      footer={
        <>
          {!!photo && (
            <View style={s.row}>
              <Image
                source={{ uri: photo }}
                style={{ width: 56, height: 56, borderRadius: 10 }}
              />
              <View style={s.fill}>
                <T size={13}>
                  Sending stores this photo privately on ImageKit.
                </T>
                <Link
                  title="Remove photo"
                  disabled={busy}
                  press={() => attach(null)}
                />
              </View>
            </View>
          )}
          {!listening &&
            !!f &&
            !!query &&
            !photo &&
            navigateIntent(db, query) && (
              <Link
                title="Open matching tool"
                press={() => go(...navigateIntent(db, query))}
              />
            )}
          {listening && (
            <T size={13} c={gray}>
              Your device may use online speech recognition.
            </T>
          )}
          {!listening && !messages.length && (
            <T size={13} c={gray}>
              {f
                ? "Online AI uses your budget summary and recent chat."
                : "Start with your current balances in " +
                  (p.currency || db.currency) +
                  ". No salary required."}
            </T>
          )}
          <View
            style={[
              s.row,
              {
                gap: 6,
                borderWidth: 1,
                borderColor: "#ab9e8a",
                padding: 5,
                borderRadius: 34,
              },
            ]}
          >
            {!listening && (
              <Btn
                label="Attach photo"
                disabled={!f || busy || picking}
                onPress={choosePhoto}
                style={s.round}
              >
                <ImagePlus size={22} color={ink} />
              </Btn>
            )}
            <Dictate
              onListening={onListening}
              type={(speech) =>
                type((current) => appendSpeech(current, speech))
              }
              busy={busy || picking}
              notify={notify}
            />
            {!listening && (
              <>
                <TextInput
                  accessibilityLabel="Question"
                  editable={!busy}
                  value={query}
                  onChangeText={type}
                  multiline
                  submitBehavior="submit"
                  onSubmitEditing={() => send()}
                  placeholder="Ask Penny…"
                  placeholderTextColor={gray}
                  style={{
                    maxHeight: 128,
                    flex: 1,
                    fontFamily: "Body",
                    color: ink,
                    minWidth: 0,
                    fontSize: 16,
                    minHeight: 44,
                  }}
                />
                <Btn
                  label="Send"
                  disabled={
                    listening || busy || picking || (!query.trim() && !photo)
                  }
                  onPress={() => send()}
                  style={[
                    s.round,
                    {
                      backgroundColor: query.trim() || photo ? paint[6] : white,
                    },
                  ]}
                >
                  <Send
                    color={query.trim() || photo ? white : gray}
                    size={21}
                  />
                </Btn>
              </>
            )}
          </View>
        </>
      }
      footerColor={white}
    >
      {!messages.length && (
        <View style={[s.fill, s.center, { gap: 12 }]}>
          <Arrive kind="pop" delay={85}>
            <Print id="face" max={84} />
          </Arrive>
          <Arrive delay={130}>
            <H size={21}>What’s on your mind?</H>
          </Arrive>
          <Arrive delay={180}>
            <T c={gray}>
              Tell me your balances, wish list or budget priorities.
            </T>
          </Arrive>
          <Row
            small
            title="Build a budget with Penny"
            sub="Try an editable example"
            press={() =>
              type(
                "I have 2000 in Zed and 500 in M-PESA. I need to buy shoes for 300. Make me a budget with 400 for transport and prioritize groceries.",
              )
            }
          />
          <View style={s.row}>
            {(f
              ? ["What can I spend today?", "Which bills are due?"]
              : [
                  "I have 2000 in Zed and 500 in M-PESA",
                  "I have 3000 in Cash. Create a budget and save 20%",
                ]
            ).map((prompt, i) => (
              <Arrive
                key={prompt}
                style={s.fill}
                kind="slide"
                delay={220 + i * 75}
              >
                <Btn
                  onPress={() => type(prompt)}
                  style={{
                    backgroundColor: i ? palette.tones[1] : palette.tones[4],
                    padding: 13,
                    borderRadius: 18,
                    minHeight: 85,
                    justifyContent: "center",
                  }}
                >
                  <T b>{prompt}</T>
                </Btn>
              </Arrive>
            ))}
          </View>
        </View>
      )}
      {messages.map((v, i) => (
        <Animated.View
          key={v.id || i}
          entering={
            fresh === v.id && !reducedChat
              ? FadeInDown.duration(190)
              : undefined
          }
          style={{ gap: 12 }}
        >
          <View
            style={{
              alignSelf: "flex-end",
              maxWidth: "84%",
              backgroundColor: paint[2],
              padding: 14,
              borderRadius: 18,
              borderBottomRightRadius: 4,
            }}
          >
            {!!v.imageId && <ChatPhoto id={v.imageId} />}
            <T>{v.question}</T>
          </View>
          {!v.answer && !(busy && fresh === v.id) ? (
            <View style={{ alignSelf: "flex-end" }}>
              <Link
                title="No reply · Retry online"
                press={() => !busy && send(v)}
              />
            </View>
          ) : (
            <View style={[s.row, { alignItems: "flex-start", gap: 8 }]}>
              <View>
                {v.mood ? (
                  <ChatSticker
                    mood={
                      !v.answer && busy && v.id === fresh ? "thinking" : v.mood
                    }
                    fresh={v.id === fresh}
                  />
                ) : (
                  <Print id="face" max={40} />
                )}
              </View>
              <View
                style={{
                  flexShrink: 1,
                  maxWidth: "80%",
                  backgroundColor: paint[3],
                  padding: 14,
                  borderRadius: 18,
                  borderTopLeftRadius: 4,
                }}
              >
                {!v.answer && busy && v.id === fresh ? (
                  <Thinking />
                ) : (
                  <T accessibilityLiveRegion="polite">{cleanReply(v.answer)}</T>
                )}
              </View>
            </View>
          )}
          {v.answer?.startsWith(
            "Calculated on this phone. Online advice is unavailable.",
          ) && (
            <Link title="Retry online advice" press={() => !busy && send(v)} />
          )}
          <EntryLink
            message={v}
            previous={messages[i - 1]}
            edit={editEntry}
            busy={busy}
          />
          {!!v.answer && !!v.sticker && (
            <MoneySticker name={v.sticker} fresh={v.id === fresh} />
          )}
        </Animated.View>
      ))}
      <ChatEntry draft={entry} edit={editEntry} preview={previewChange} />
      <Approval
        proposal={proposal}
        set={(value) => {
          if (!value && proposal?.localQuestion) type(proposal.localQuestion);
          previewChange(value);
        }}
        done={() => {
          type("");
          if (p.setupPlan) {
            resume(null);
            reset("Home");
            return;
          }
          notify("Change saved.");
        }}
      />
      {!busy && !proposal && purchase > 0 && (
        <Purchase key={messages.length} amount={purchase} />
      )}
      {!f && !p.setupPlan && (
        <Action
          title="Confirm pay and balance"
          press={() => go("Income", { edit: true })}
        />
      )}
      {!!notice && <T c={gray}>{notice}</T>}
      {needsLogin && (
        <Link title="Sign in for online answers" press={() => go("Auth")} />
      )}
      {!!menu && (
        <Sheet title={menu} close={() => show("")}>
          {menu === "History" ? (
            <>
              <Field label="Search chats" value={search} set={find} />
              {[...groups]
                .filter(([, rows]) =>
                  rows.some((v) =>
                    v.question.toLowerCase().includes(search.toLowerCase()),
                  ),
                )
                .map(([id, rows]) => (
                  <Row
                    key={id}
                    title={rows[0].question.slice(0, 62)}
                    sub={rows.at(-1).date + " · " + rows.length + " exchanges"}
                    press={() => switchChat(id)}
                  />
                ))}
              {!groups.size && <T>No conversations yet.</T>}
              {!!messages.length && (
                <Link
                  title="Delete current chat"
                  press={() => show("Delete chat?")}
                />
              )}
            </>
          ) : menu === "Delete chat?" ? (
            <>
              <T>
                This removes the conversation and attached photos. Existing
                backups may still contain it.
              </T>
              <Action
                title={busy ? "Deleting…" : "Delete chat"}
                disabled={busy}
                press={async () => {
                  const ids = messages.map((v) => v.imageId).filter(Boolean);
                  if (ids.length) {
                    wait(true);
                    photoWarn("");
                    try {
                      const auth =
                        identity?.account || JSON.parse(await session.get());
                      for (const id of ids)
                        await request(
                          auth.base,
                          "chat-photo",
                          { id, remove: true },
                          auth.token,
                        );
                    } catch {
                      photoWarn(
                        "Couldn’t remove all photos. Sign in and retry.",
                      );
                      return;
                    } finally {
                      wait(false);
                    }
                  }
                  const other = (v) => (v.thread || "previous") !== thread;
                  save({ conversations: stored.filter(other) });
                  keep(temporary.filter(other));
                  switchChat(null);
                }}
              />
              <Notice text={photoError} />
            </>
          ) : (
            <>
              <Row
                title="New chat"
                icon={Plus}
                press={() => switchChat(Date.now().toString(36))}
              />
              <Row
                title="History"
                icon={MessageCircle}
                press={() => show("History")}
              />
              <Row
                title="Chat privacy"
                value={db.memory === false ? "Saving off" : "Saving on"}
                press={() => {
                  show("");
                  go("Security");
                }}
              />
              <T c={gray} size={14}>
                Saved chats are included in backups. Unsaved messages disappear
                when you leave. Uploaded photos stay on ImageKit until you
                delete the chat or account.
              </T>
              <T c={gray} size={14}>
                Online replies use your message, recent conversation and budget
                summary. Leave out sensitive details.
              </T>
            </>
          )}
        </Sheet>
      )}
    </Shell>
  );
}
export function ImportCSV() {
  const { db, today, save, nav, go, money } = useApp();
  const [csv, read] = useState(null),
    [cols, map] = useState([]),
    [error, warn] = useState(""),
    [method, pick] = useState(db.accounts[0]),
    [category, select] = useState(db.names[1]);
  async function choose() {
    try {
      const r = await Picker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (r.canceled) return;
      const file = r.assets[0];
      if (file.size > 2e6) throw Error("Choose a CSV under 2 MB.");
      const text =
        Platform.OS === "web"
          ? await file.file.text()
          : await new File(file.uri).text();
      const data = Papa.parse(text, { header: true, skipEmptyLines: "greedy" });
      const headers = data.meta.fields;
      if (headers.length < 3 || data.errors.length || data.data.length > 5000)
        throw Error(
          "Use three or more columns, a header row and up to 5,000 entries.",
        );
      read(data);
      map(
        ["date", "name", "amount"].map(
          (k, i) => headers.find((v) => v.toLowerCase() === k) || headers[i],
        ),
      );
      warn("");
    } catch (e) {
      warn(e.message);
    }
  }
  const result =
    csv &&
    preview(csv.data, cols, db, method, db.names.indexOf(category), today);
  return (
    <Shell brand>
      <Print id="csv" label="Import CSV" />
      <Tint>
        <T b>{csv ? "2 · Review your transactions" : "1 · Choose a file"}</T>
        <T>Choose file → Review → Import</T>
      </Tint>
      <T>
        Use YYYY-MM-DD dates, negative expenses and positive income. Imported
        rows change your account balance. Reconcile afterward if they’re already
        reflected in it.
      </T>
      <Action title="Choose CSV" icon={Upload} press={choose} />
      <Notice text={error} />
      {csv && (
        <>
          {cols.map((v, i) => (
            <Select
              key={i}
              label={["Date", "Name", "Signed amount"][i]}
              items={csv.meta.fields}
              value={v}
              set={(n) => map(cols.map((c, j) => (j === i ? n : c)))}
            />
          ))}
          <Select
            label="Account"
            items={db.accounts}
            value={method}
            set={pick}
          />
          <Select
            label="Expense category"
            items={db.names.slice(0, -1)}
            value={category}
            set={select}
          />
          <H size={20}>
            {result.accepted.length} ready · {result.duplicates} duplicates ·{" "}
            {result.invalid} invalid
          </H>
          {result.accepted.slice(0, 6).map((t) => (
            <Row
              key={t.id}
              title={t.name}
              sub={t.day}
              value={money(t.cat < 0 ? t.amount : -t.amount)}
            />
          ))}
          <Action
            title={"Import " + result.accepted.length + " entries"}
            style={{ backgroundColor: paint[6] }}
            disabled={!result.accepted.length || new Set(cols).size !== 3}
            press={() => {
              if (save({ rows: [...result.accepted, ...db.rows] }) === false)
                return;
              nav.goBack();
            }}
          />
        </>
      )}
    </Shell>
  );
}

function EntryLink({ message, previous, edit, busy }) {
  const { db, money } = useApp();
  const draft = entryDraft(db, message, previous);
  if (!draft) return null;
  const row = db.rows.find((t) => t.sourceId === draft.id);
  if (row)
    return (
      <T b>
        {row.cat === -1 ? "Income" : "Expense"} saved · {money(row.amount)} ·{" "}
        {row.method}
      </T>
    );
  if (busy) return null;
  return <Link title="Review transaction" press={() => edit(draft)} />;
}
