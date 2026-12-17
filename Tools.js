import {BillAlerts} from "./BillAlerts";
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
import { usePennyVoice } from "./PennyVoice";
import { useIdentity } from "./Identity";
import { MoneySticker } from "./MoneySticker";
import { askOnline, cleanReply, stickerFor, threads } from "./chat";
import { Menu, Send, ChevronLeft, Volume2 } from "lucide-react-native";
import { TextInput } from "react-native";
import { white, ink } from "./ui";
import { Panel, Art, Big } from "./Scenes";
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
import { forecast, guidance, short, valid, fmt, round, ledger } from "./data";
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
      <Switch accessibilityLabel={title} value={!!value} onValueChange={set} />
    </View>
  );
}
export function Preferences() {
  const { db, save, demo } = useApp(),
    [error, warn] = useState("");
  const pref = (key, fallback) => ({
    value: db[key] ?? fallback,
    set: (v) => save({ [key]: v }),
  });
  return (
    <Shell setup title="Preferences">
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
      <Select
        label="Category alert threshold"
        items={["50%", "75%", "80%", "90%", "100%"]}
        value={(db.threshold ?? 80) + "%"}
        set={(v) => save({ threshold: parseInt(v) })}
      />
      <View style={s.panel}>
        <Toggle title="Show Penny" {...pref("showPenny", true)} />
        <Toggle title="Reduce motion" {...pref("still", false)} />
        <Toggle title="Haptic feedback" {...pref("haptics", true)} />
        <Toggle title="Hide amounts on Home" {...pref("hidden", false)} />
      </View>
      {!demo && Platform.OS !== "web" && (
        <>
          <T b>Device reminders</T>
          <BillAlerts/>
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
          {(db.remind ||
            db.healthPing ||
            db.payPing ||
            db.wishPing ||
            db.weekPing) && (
            <Select
              label="Reminder time"
              items={["8:00", "9:00", "12:00", "17:00", "19:00"]}
              value={(db.hour ?? 9) + ":00"}
              set={(v) => save({ hour: parseInt(v) })}
            />
          )}
          <Notice text={error} />
        </>
      )}
      <T size={14} c={gray}>
        Your device’s Reduce Motion setting always takes priority.
      </T>
    </Shell>
  );
}
export function Wallets() {
  const [reserves, showReserves] = useState(false);
  const { db, save, go, money, choose } = useApp(),
    accounts = totals(db);
  const [editor, edit] = useState(null),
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
    const wallets = reconcile(db, name.trim(), +value, spendable, kind);
    save({ wallets, accounts: wallets.map((w) => w.name) });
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
      <Print id="accounts" label="Accounts" />
      <T b size={21}>
        Total balance
      </T>
      <Figure>{money(major(accounts.net))}</Figure>
      {accounts.values.map((w, i) => (
        <Strip
          key={w.id}
          title={w.name}
          value={money(major(w.value))}
          color={i % 2 ? 4 : 5}
          Icon={Wallet}
          on={() =>
            edit({ ...w, existing: true, value: String(major(w.value)) })
          }
        />
      ))}
      <Action
        title="Transfer"
        style={{ backgroundColor: paint[0] }}
        press={() => go("Entry", { transfer: true })}
      />
      <Action
        title="Reconcile"
        style={{ backgroundColor: paint[1] }}
        press={() =>
          choose(
            "Select account",
            accounts.values.map((w) => w.name),
            -1,
            (i) => {
              const w = accounts.values[i];
              edit({ ...w, existing: true, value: String(major(w.value)) });
            },
          )
        }
      />
      <Action
        title="Add account"
        style={{ backgroundColor: paint[2] }}
        press={() =>
          edit({ name: "", value: "", kind: "Bank", spendable: true })
        }
      />
      <Row title="Net worth" press={() => go("Worth")} />
      <Row
        title="Savings & reserves"
        press={() => {
          warn("");
          showReserves(true);
        }}
      />
      {reserves && (
        <Sheet title="Savings & reserves" close={() => showReserves(false)}>
          <Section title="Protected savings" />
          <T c={gray}>Only include savings held in spendable accounts.</T>
          <Field
            label="Amount held back"
            icon={PiggyBank}
            number
            value={reserve}
            set={protect}
          />
          <Section title="Pending payments & buffer" />
          <T>
            Enter payments missing from both your balance and bills. Clear them
            when they post.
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
          <Notice text={error} />
          <Action
            title="Update reserves"
            light
            press={() => {
              if (![reserve, pending, buffer].every((v) => valid(v, true)))
                return warn("Use zero or a positive amount.");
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
  const { db, today, money, go } = useApp(),
    [amount, set] = useState("");
  const f = forecast(db, today, valid(amount) ? +amount : 0);
  return (
    <Shell brand setup>
      <Print id="forecast" label="Payday forecast" />
      {f ? (
        <>
          <Figure>{money(f.free)}</Figure>
          <H>{f.free < 0 ? "Shortfall" : "available"}</H>
          <T b size={21}>
            {f.count} days until payday.
          </T>
          <View style={{ borderRadius: 14, backgroundColor: "#cce8ff" }}>
            <Plot
              values={project(
                db,
                today,
                Math.min(f.count, 90),
                f.perDay,
                valid(amount) ? +amount : 0,
              ).map((x) => x.scenario)}
            />
            <T>Projected balance at {money(f.perDay)} a day</T>
          </View>
          <Print id="peek" label="Penny" max={185} />
          <Action title="See my plan" press={() => go("Budget")} />
          <Field
            label="What if I spent…"
            icon={Coins}
            value={amount}
            set={set}
            number
            placeholder="0.00"
          />
          <Notice
            text={
              amount && !valid(amount, true)
                ? "Use a positive amount with up to two decimals."
                : ""
            }
          />
          <T c={gray}>
            This won’t record a purchase.{" "}
            {f.free < 0
              ? "Review bills and available funds first."
              : "That leaves " +
                money(f.perDay, true) +
                " per day, including today."}
          </T>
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
                title="Protected savings"
                value={money(f.protected ? -f.protected : 0)}
                press={() => {
                  show(false);
                  go("Wallets");
                }}
              />
              {valid(amount) && (
                <Row title="Test purchase" value={money(-Number(amount))} />
              )}
              {f.bills.map((b) => (
                <Row
                  key={b.id + b.date}
                  title={b.name}
                  sub={short(b.date)}
                  value={money(-b.price)}
                  press={() => {
                    show(false);
                    go("Bills");
                  }}
                />
              ))}
              <T c={gray}>
                Expected income and bills due on payday are excluded.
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
  const { db, today, go, money, demo, save, nav } = useApp(),
    f = forecast(db, today);
  const identity = useIdentity();
  const [entry, editEntry] = useState(null);
  const [proposal, previewChange] = useState(null);
  const [pending, setPending] = useState(null);
  const [query, type] = useState(""),
    [menu, show] = useState(""),
    [search, find] = useState(""),
    [temporary, keep] = useState([]),
    [selected, select] = useState(null),
    [busy, wait] = useState(false),
    [consent, allow] = useState(false);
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
    audio.stop();
  }
  const [notice, notify] = useState(""),
    [spoken, read] = useState(!!db.spoken);
  const [onlineVoice, enableVoice] = useState(false);
  const [needsLogin, requireLogin] = useState(false);
  async function synthesize(text) {
    const auth = JSON.parse(await session.get());
    if (!auth?.token) throw Error("Sign in first");
    const result = await request(auth.base, "voice", { text }, auth.token);
    return result.audio;
  }
  const audio = usePennyVoice(
    spoken,
    db.locale,
    notify,
    onlineVoice && synthesize,
  );
  async function send(retry = null, approved = false) {
    const question = retry?.question || query.trim();
    if (busy || !question || !f) return;
    if (demo) {
      notify(
        "Online chat isn’t available in the demo. Exit the demo and sign in to chat.",
      );
      return;
    }
    if (!consent && !approved) {
      setPending(retry);
      show("Online chat");
      return;
    }
    const previous =
      messages[
        retry
          ? messages.findIndex((v) => v.id === retry.id) - 1
          : messages.length - 1
      ];
    const id = retry?.id || Date.now().toString(36);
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
    storeRow(row);
    if (!retry) type("");
    notify("");
    requireLogin(false);
    priceFor(0);
    const draftEntry = entryDraft(db, row, previous);
    const recorded =
      draftEntry && db.rows.some((t) => t.sourceId === draftEntry.id);
    const action = draftEntry ? null : propose(db, today, question);
    const summary = {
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
      bills: f.due,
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
      const answer = await askOnline(request, auth, question, summary);
      storeRow({ ...row, answer });
      if (action) priceFor(0);
      if (draftEntry && !recorded) editEntry(draftEntry);
      previewChange(action);
      if (!draftEntry && !action && mood === "check") priceFor(intent.price);
      if (spoken) audio.speak(answer);
    } catch (e) {
      requireLogin(e.status === 401 || /sign in/i.test(e.message));
      notify(
        e.status === 429
          ? "The AI service is busy. Try again later."
          : e.status === 401
            ? "Sign in to retry."
            : "No online reply received. Check your connection and retry.",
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
        <Btn
          label="Chat menu"
          disabled={busy}
          style={s.round}
          onPress={() => show("Chat menu")}
        >
          <Menu color={ink} size={23} />
        </Btn>
      }
      setup
      footer={
        f ? (
          <>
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
              <Dictate
                beforeStart={audio.stop}
                type={type}
                busy={busy}
                notify={notify}
              />
              <TextInput
                accessibilityLabel="Question"
                editable={!busy}
                value={query}
                onChangeText={type}
                maxLength={360}
                onSubmitEditing={() => send()}
                placeholder="Ask Penny…"
                placeholderTextColor={gray}
                style={{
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
                disabled={busy || !query.trim()}
                onPress={() => send()}
                style={[
                  s.round,
                  { backgroundColor: query.trim() ? paint[6] : white },
                ]}
              >
                <Send color={query.trim() ? white : gray} size={21} />
              </Btn>
            </View>
          </>
        ) : null
      }
      footerColor={white}
    >
      {!messages.length && (
        <View style={[s.fill, s.center, { gap: 12 }]}>
          <Print id="face" max={84} />
          <H size={21}>What’s on your mind?</H>
          <T c={gray}>Ask about bills, savings or a purchase.</T>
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
              <Btn
                label="Read reply"
                disabled={!v.answer}
                onPress={() => audio.speak(cleanReply(v.answer))}
              >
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
              </Btn>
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
        set={previewChange}
        done={() => notify("Change saved.")}
      />
      {!busy && !proposal && purchase > 0 && (
        <Purchase key={messages.length} amount={purchase} />
      )}
      {!f && (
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
          {menu === "Online chat" ? (
            <>
              <T>
                To reply, Penny sends your question and a budget summary to the
                online AI provider. This includes your preferred name, category
                names, spending, limits, income, country, goals and tone. Leave
                private details out.
              </T>
              <T c={gray} size={14}>
                Permission lasts until you leave this chat screen. If the
                service is unavailable, you can retry later.
              </T>
              <Action
                title="Send online"
                press={() => {
                  allow(true);
                  show("");
                  send(pending, true);
                  setPending(null);
                }}
              />
              <Link
                title="Cancel"
                press={() => {
                  show("");
                  setPending(null);
                }}
              />
            </>
          ) : menu === "History" ? (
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
                This removes this conversation from your budget. Existing
                backups may still contain it.
              </T>
              <Action
                title="Delete chat"
                press={() => {
                  const other = (v) => (v.thread || "previous") !== thread;
                  save({ conversations: stored.filter(other) });
                  keep(temporary.filter(other));
                  switchChat(null);
                }}
              />
            </>
          ) : (
            <>
              <Row
                title="Budget check-in"
                icon={Wallet}
                press={() => {
                  show("");
                  go("Advisor");
                }}
              />
              <Row
                title="Record a transaction"
                icon={Wallet}
                press={() => {
                  show("");
                  editEntry({
                    amount: "",
                    name: "",
                    income: null,
                    cat: -1,
                    method: db.wallets?.[0]?.name || "",
                  });
                }}
              />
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
                title={
                  audio.playing ? "Stop greeting" : "Hear Penny’s greeting"
                }
                icon={Volume2}
                press={audio.playing ? audio.stop : audio.greet}
              />
              <View style={s.split}>
                <Link
                  title="See forecast"
                  press={() => {
                    show("");
                    go("Projection");
                  }}
                />
                <Link
                  title="What if?"
                  press={() => {
                    show("");
                    go("Simulation");
                  }}
                />
              </View>
              <Toggle
                title="Save chats"
                value={db.memory !== false}
                set={(memory) => save({ memory })}
              />
              <T c={gray} size={14}>
                Saved chats are included in your budget and backups. Unsaved
                messages disappear when you leave.
              </T>
              <Toggle
                title="Speak replies"
                value={spoken}
                set={(v) => {
                  read(v);
                  save({ spoken: v });
                  if (v) audio.greet();
                  else {
                    enableVoice(false);
                    audio.stop();
                  }
                }}
              />
              {!demo && (
                <>
                  <T c={gray} size={14}>
                    Replies require an internet connection and a signed-in
                    account.
                  </T>
                  {consent && (
                    <Link
                      title="Ask before sending again"
                      press={() => {
                        allow(false);
                        show("");
                      }}
                    />
                  )}
                </>
              )}
              {!demo && spoken && (
                <>
                  <Toggle
                    title="ElevenLabs voice"
                    value={onlineVoice}
                    set={(v) => {
                      audio.stop();
                      enableVoice(v);
                    }}
                  />
                  <T c={gray} size={14}>
                    Sends spoken reply text, including any amounts, to
                    ElevenLabs through your account. Uses your phone voice if
                    unavailable.
                  </T>
                </>
              )}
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
      <Print id="csv" label="Import CSV" />{" "}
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
              save({ rows: [...result.accepted, ...db.rows] });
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
