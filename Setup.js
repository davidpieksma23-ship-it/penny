import { LinearGradient } from "expo-linear-gradient";
import { Penny, Atmosphere } from "./Penny";
import { cents, reconcile } from "./wallet";
import React, { useState } from "react";
import {
  View,
  ScrollView,
  Platform,
  TextInput,
  useWindowDimensions,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowRight,
  User,
  LockKeyhole,
  Mail,
  BriefcaseBusiness,
  Repeat,
  CalendarDays,
  Coins,
  ChartNoAxesColumn,
  Wallet,
  PiggyBank,
  ChevronRight,
} from "lucide-react-native";
import {
  Chips,
  T,
  H,
  Btn,
  Field,
  Action,
  Link,
  Shell,
  Logo,
  Section,
  Notice,
  s,
  useApp,
  ink,
  lime,
  white,
  mint,
  cover,
  gray,
  catIcon,
  pale,
} from "./ui";
import {
  defaults,
  stamp,
  days,
  iso,
  asDate,
  uid,
  shift,
  valid,
  ordinal,
  monthName,
  sum,
  allocate,
  fmt,
  round,
} from "./data";
export const currencies = [
  "USD",
  "EUR",
  "GBP",
  "KES",
  "NGN",
  "ZAR",
  "GHS",
  "INR",
  "CAD",
  "AUD",
  "UGX",
  "TZS",
];
export const frequencies = [
  "Monthly",
  "Twice a month",
  "Every two weeks",
  "Weekly",
  "Irregular",
];
export const personalities = ["Warm", "Playful", "Direct"];
export const focuses = [
  "Spend less",
  "Save more",
  "Cover bills",
  "Pay off debt",
];
export function Welcome() {
  const { go, reset, user, begin, dark, draft } = useApp(),
    { width, height } = useWindowDimensions();
  const title = user
    ? "Open my budget"
    : draft
      ? "Continue setup"
      : "Get started";
  return (
    <Atmosphere dark={dark} full>
      <SafeAreaView style={s.fill}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View
            style={{
              flexGrow: 1,
              alignSelf: "center",
              width: "100%",
              maxWidth: 480,
              paddingHorizontal: 26,
              paddingVertical: 22,
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
            }}
          >
            <Logo size={28} />
            <LinearGradient
              colors={["#114F3B", "#0B382B", "#365738"]}
              style={{
                width: "100%",
                borderRadius: 30,
                paddingVertical: 12,
                overflow: "hidden",
              }}
            >
              {[220, 260, 300].map((d) => (
                <View
                  key={d}
                  style={{
                    position: "absolute",
                    width: d,
                    height: d,
                    right: -d * 0.45,
                    bottom: -d * 0.6,
                    borderRadius: d / 2,
                    borderWidth: 1,
                    borderColor: "#eac96740",
                  }}
                />
              ))}
              <Penny size={Math.min(285, width * 0.72, height * 0.31)} />
            </LinearGradient>
            <View style={{ alignItems: "center", gap: 12 }}>
              <H
                size={Math.min(width * 0.1, 42)}
                style={{ letterSpacing: -1.7 }}
              >
                {user ? "Welcome back" : "Hi, I’m Penny"}
              </H>
              <T
                size={18}
                c={gray}
                style={{ lineHeight: 27, textAlign: "center", maxWidth: 328 }}
              >
                I’ll help you see what you can spend between now and payday.
              </T>
            </View>
            <View style={{ width: "100%", gap: 12 }}>
              <Action
                title="Sign up"
                press={() => {
                  begin(false);
                  go("Auth", { mode: "register" });
                }}
              />
              <Action
                light
                title="Sign in"
                press={() => {
                  begin(false);
                  go("Auth", { mode: "login" });
                }}
              />
              <View style={[s.split, { paddingHorizontal: 6 }]}>
                <Link
                  title={user || draft ? title : "Continue as guest"}
                  press={() => {
                    begin(false);
                    if (user) reset("Home");
                    else go(draft?.step || "Personal", draft?.params);
                  }}
                />
                <Link
                  title="Try demo"
                  press={() => {
                    begin(true);
                    reset("Home");
                  }}
                />
              </View>
              {Platform.OS === "web" && (
                <T size={12} c={gray} style={{ textAlign: "center" }}>
                  Web preview saves locally without encryption.
                </T>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Atmosphere>
  );
}
export function Select({ label, items, value, set, icon = Coins }) {
  const { choose } = useApp();
  return (
    <Field
      label={label}
      value={value}
      icon={icon}
      press={() =>
        choose(label, items, items.indexOf(value), (i) => set(items[i]))
      }
    />
  );
}
export function Personal() {
  const { go, resume, p } = useApp();
  const [form, set] = useState({
    name: "",
    nickname: "",
    personality: "Warm",
    focus: "Spend less",
    country: "",
    challenge: "",
    ...p,
  });
  const field = (k) => ({
    value: form[k],
    set: (v) => set({ ...form, [k]: v }),
  });
  function next() {
    const params = {
      ...form,
      name: form.name.trim() || "Friend",
      nickname: form.nickname.trim(),
    };
    resume({ step: "Income", params });
    go("Income", params);
  }
  return (
    <Shell setup brand footer={<Action title="Continue" press={next} />}>
      <Penny
        mood={form.personality === "Playful" ? "happy" : "curious"}
        size={112}
      />
      <H>Let’s make it yours</H>
      <Field
        label="Name (optional)"
        icon={User}
        placeholder="Your name"
        {...field("name")}
      />
      <Field
        label="Call me (optional)"
        icon={User}
        placeholder="Nickname"
        {...field("nickname")}
      />
      <Section title="How should I sound?" />
      <Chips
        items={personalities}
        index={personalities.indexOf(form.personality)}
        change={(i) => field("personality").set(personalities[i])}
      />
      <T c={gray}>
        {
          [
            "We’ll take it one day at a time.",
            "Let’s make a little room for fun.",
            "I’ll stick to the numbers.",
          ][personalities.indexOf(form.personality)]
        }
      </T>
      <Select label="Main priority" items={focuses} {...field("focus")} />
      <Field
        label="Current challenge (optional)"
        icon={BriefcaseBusiness}
        placeholder="Unexpected bills"
        {...field("challenge")}
      />
      <Field
        label="Country (optional)"
        icon={Coins}
        placeholder="Country or region"
        {...field("country")}
      />
    </Shell>
  );
}
export function Income() {
  const { p, db, go, L, m, now, resume, today, user } = useApp();
  const [amount, set] = useState(user || p.edit ? String(L.planned) : ""),
    [freq, frequency] = useState(db.frequency),
    [day, payday] = useState(db.payday),
    [second, secondDay] = useState(db.secondDay || 15),
    [currency, code] = useState(db.currency),
    [source, setSource] = useState(db.source || "Salary"),
    [irregular, date] = useState(db.frequency === "Irregular" ? db.anchor : ""),
    [error, warn] = useState("");
  const choices = Array.from({ length: 31 }, (_, i) => ordinal(i + 1));
  const anchorMonth = now;
  const weekly = ["Weekly", "Every two weeks"].includes(freq);
  function next() {
    if (!valid(amount))
      return warn("Enter monthly take-home pay greater than zero.");
    if (freq === "Twice a month" && (second <= day || day > 27))
      return warn("Choose a first day before the 28th and a later second day.");
    if (
      freq === "Irregular" &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(irregular) ||
        irregular <= today ||
        irregular.slice(0, 7) > shift(now, 1) ||
        iso(asDate(irregular)) !== irregular)
    )
      return warn(
        "Enter a future date this month or next, in YYYY-MM-DD format.",
      );
    const params = {
      ...p,
      amount: +amount,
      source: source.trim() || "Salary",
      frequency: freq,
      payday: day,
      secondDay: second,
      currency,
      anchor:
        freq === "Irregular"
          ? irregular
          : weekly && freq === db.frequency && day === db.payday && db.anchor
            ? db.anchor
            : stamp(anchorMonth, day),
    };
    if (!p.edit) resume({ step: "Opening", params });
    go(p.edit && db.confirmed ? "Plan" : "Opening", params);
  }
  return (
    <Shell setup brand footer={<Action title="Continue" press={next} />}>
      <H>When do you get paid?</H>
      <T c={gray}>
        Use your expected total for the whole month. Record income separately
        when it arrives.
      </T>
      <Field
        label="Income source"
        icon={BriefcaseBusiness}
        value={source}
        set={setSource}
      />
      <Field
        label="Monthly take-home pay"
        currency={currency}
        number
        icon={Wallet}
        value={amount}
        placeholder="0.00"
        set={set}
        selectTextOnFocus
      />
      <Select label="Currency" items={currencies} value={currency} set={code} />
      <Select
        label="Pay frequency"
        items={frequencies}
        value={freq}
        set={frequency}
        icon={Repeat}
      />
      {freq === "Irregular" ? (
        <Field
          label="Next payday"
          placeholder="YYYY-MM-DD"
          value={irregular}
          set={date}
          icon={CalendarDays}
        />
      ) : (
        <>
          <Select
            label={
              weekly ? "One pay date in " + monthName(anchorMonth) : "Pay date"
            }
            items={weekly ? choices.slice(0, days(anchorMonth)) : choices}
            icon={CalendarDays}
            value={ordinal(day)}
            set={(v) => payday(choices.indexOf(v) + 1)}
          />
          {freq === "Twice a month" && (
            <Select
              label="Second pay date"
              items={choices}
              icon={CalendarDays}
              value={ordinal(second)}
              set={(v) => secondDay(choices.indexOf(v) + 1)}
            />
          )}
        </>
      )}
      <Notice text={error} />
    </Shell>
  );
}
export function Opening() {
  const { db, p, go, resume, now } = useApp();
  const [name, setName] = useState("Main account"),
    [cash, setCash] = useState(""),
    [reserve, protect] = useState("0"),
    [bill, label] = useState(""),
    [price, cost] = useState(""),
    [day, due] = useState(1),
    [goal, targetName] = useState(""),
    [target, setTarget] = useState(""),
    [error, warn] = useState("");
  function next() {
    if (
      !name.trim() ||
      !valid(cash.replace(/^-/, ""), true) ||
      !valid(reserve, true)
    )
      return warn(
        "Enter your account name, current balance and protected amount.",
      );
    if ((bill.trim() || price) && (!valid(price) || !bill.trim()))
      return warn("Enter both the bill name and amount.");
    if ((goal.trim() || target) && (!valid(target) || !goal.trim()))
      return warn("Enter both the goal and its target.");
    const params = {
      ...p,
      primary: name.trim(),
      cash: +cash,
      protectedMinor: cents(+reserve),
      bill: bill.trim(),
      price: +price,
      billDay: day,
      goal: goal.trim(),
      target: +target,
    };
    if (!p.edit) resume({ step: "Plan", params });
    go("Plan", params);
  }
  const dates = Array.from({ length: 31 }, (_, i) => ordinal(i + 1));
  return (
    <Shell setup brand footer={<Action title="See my plan" press={next} />}>
      <H>What’s available?</H>
      <T c={gray}>
        Start with today’s balance after all recorded payments. Add other
        accounts from Home.
      </T>
      <Field label="Account name" icon={Wallet} value={name} set={setName} />
      <Field
        label="Balance today"
        icon={Coins}
        placeholder="0.00"
        value={cash}
        set={setCash}
        keyboardType="numbers-and-punctuation"
      />
      <Field
        label="Savings held in this balance"
        icon={PiggyBank}
        number
        currency={p.currency}
        value={reserve}
        set={protect}
      />
      <T c={gray}>
        Only enter savings you want to keep out of spending money. A monthly
        target won’t reduce your balance.
      </T>
      <Section title="Monthly bill (optional)" />
      <Field
        label="Bill name"
        icon={BriefcaseBusiness}
        value={bill}
        set={label}
        placeholder="Rent"
      />
      <Field
        label="Amount"
        icon={Coins}
        number
        value={price}
        currency={p.currency}
        set={cost}
        placeholder="0.00"
      />
      <Select
        label="Due each month"
        items={dates}
        value={ordinal(day)}
        icon={CalendarDays}
        set={(v) => due(dates.indexOf(v) + 1)}
      />
      <Section title="Savings goal (optional)" />
      <Field
        label="Goal"
        icon={PiggyBank}
        value={goal}
        set={targetName}
        placeholder="Emergency fund"
      />
      <Field
        label="Target in one year"
        number
        icon={Coins}
        value={target}
        currency={p.currency}
        set={setTarget}
        placeholder="0.00"
      />
      <Notice text={error} />
    </Shell>
  );
}
export function Plan() {
  const { db, p, L, m, save, reset, resume, now } = useApp();
  const [editing, focus] = useState(-1);
  const [values, set] = useState(() =>
      (p.edit && p.amount === L.planned
        ? L.limits
        : db.names.length === 6
          ? allocate(p.amount, p.focus)
          : [p.amount, ...db.names.slice(1).map(() => 0)]
      ).map(String),
    ),
    [error, warn] = useState("");
  const money = (v) => fmt(v, p.currency),
    delta = round(p.amount - sum(values.map((v) => (valid(v, true) ? +v : 0))));
  function finish() {
    if (!values.every((x) => valid(x, true)))
      return warn("Use zero or a positive amount with up to two decimals.");
    if (delta !== 0)
      return warn(
        delta > 0
          ? "Assign the remaining income first."
          : "Reduce your limits to match your income.",
      );
    const limits = values.map(Number);
    if (limits.at(-1) < L.reserve - L.available)
      return warn("Savings must cover contributions already made.");
    save({
      ...Object.fromEntries(
        [
          "nickname",
          "personality",
          "focus",
          "country",
          "challenge",
          "source",
          "secondDay",
          "anchor",
        ]
          .filter((k) => p[k] !== undefined)
          .map((k) => [k, p[k]]),
      ),
      ...(p.primary
        ? {
            confirmed: true,
            protectedMinor: p.protectedMinor,
            accounts: [p.primary],
            wallets: reconcile(db, p.primary, p.cash),
            confirmedFrom: now,
            bills: p.bill
              ? [
                  ...db.bills,
                  {
                    id: uid(),
                    name: p.bill,
                    price: p.price,
                    day: p.billDay,
                    start: now,
                  },
                ]
              : db.bills,
            goals: p.goal
              ? [
                  ...db.goals,
                  {
                    id: uid(),
                    name: p.goal,
                    target: p.target,
                    initial: 0,
                    monthly: round(p.target / 12),
                    deadline: shift(now, 12),
                    deposits: [],
                  },
                ]
              : db.goals,
          }
        : {}),
      name: p.name || db.name,
      email: p.email || db.email,
      planned: true,
      started: db.planned ? db.started : m,
      frequency: p.frequency,
      payday: p.payday,
      currency: p.currency,
      base: p.edit && db.confirmed && m !== now ? db.base : limits,
      plans: { ...db.plans, [m]: limits },
    });
    if (!p.edit) resume(null);
    reset("Ready");
  }
  return (
    <Shell setup brand footer={<Action title="Save budget" press={finish} />}>
      <H>Plan {monthName(m)}</H>
      <T c={gray}>
        Adjust this suggested split to assign all of your income. The savings
        target is separate from money you’ve protected.
      </T>
      <View style={[s.dark, s.split]}>
        <View style={s.fill}>
          <T c={white}>Monthly income</T>
          <H c={white} size={38}>
            {money(p.amount)}
          </H>
        </View>
        <View style={[s.box, { backgroundColor: lime, height: 72, width: 58 }]}>
          <ChartNoAxesColumn size={32} color={ink} />
        </View>
      </View>
      <View style={s.split}>
        <T b size={16} style={s.fill}>
          Assign to categories
        </T>
        <T
          b
          size={14}
          style={{
            backgroundColor: lime,
            padding: 8,
            borderRadius: 18,
            maxWidth: "55%",
          }}
        >
          {money(Math.abs(delta))} {delta < 0 ? "over" : "left to assign"}
        </T>
      </View>
      <View style={{ gap: 5 }}>
        {db.names.map((n, i) => {
          const Icon = catIcon(i, values.length);
          return (
            <View
              style={[s.tile, { minHeight: 51, paddingVertical: 5 }]}
              key={i}
            >
              <View style={[s.box, { backgroundColor: pale, height: 38 }]}>
                <Icon color={ink} size={22} />
              </View>
              <T b size={18} style={s.fill}>
                {n}
              </T>
              <TextInput
                accessibilityLabel={n}
                keyboardType="decimal-pad"
                selectTextOnFocus
                style={[
                  s.input,
                  {
                    textAlign: "right",
                    minHeight: 38,
                    flex: 1.15,
                    fontSize: 16,
                  },
                ]}
                onFocus={() => focus(i)}
                onBlur={() => focus(-1)}
                value={
                  editing !== i && valid(values[i], true)
                    ? money(+values[i])
                    : values[i]
                }
                onChangeText={(v) =>
                  set(values.map((x, j) => (i === j ? v : x)))
                }
              />
              <ChevronRight size={16} color={ink} />
            </View>
          );
        })}
      </View>
      <Notice text={error} />
    </Shell>
  );
}
export function Ready() {
  const { L, m, reset, money } = useApp();
  return (
    <Shell
      setup
      brand
      noBack
      footer={<Action title="Open dashboard" press={() => reset("Home")} />}
    >
      <Penny mood="happy" size={190} />
      <H style={{ textAlign: "center" }}>Your budget is ready!</H>
      <T size={18} style={{ textAlign: "center" }}>
        You’ve planned your money for {monthName(m)}.
      </T>
      <View style={s.row}>
        {[Wallet, PiggyBank].map((Icon, i) => (
          <View
            key={i}
            style={[
              s.dark,
              s.fill,
              { padding: 16, minHeight: 156, justifyContent: "center" },
            ]}
          >
            <Icon size={28} color={lime} />
            <T c={white}>{i ? "Savings target" : "Spending limit"}</T>
            <T b size={24} c={white} adjustsFontSizeToFit numberOfLines={1}>
              {money(i ? L.reserve : L.budget)}
            </T>
          </View>
        ))}
      </View>
    </Shell>
  );
}
