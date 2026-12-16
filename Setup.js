import {
  Skyline,
  MainButton,
  Step,
  Choice,
  NextStep,
  TextButton,
} from "./FirstRun";
import {
  Heart,
  Smile,
  SlidersHorizontal,
  HandCoins,
} from "lucide-react-native";
import { forecast } from "./data";
import { Arch, mango, Panel, Big, Art, teal } from "./Scenes";

import { Penny } from "./Penny";
import { cents, reconcile } from "./wallet";
import React, { useState } from "react";
import { View, Platform, TextInput } from "react-native";

import {
  BriefcaseBusiness,
  Repeat,
  CalendarDays,
  Coins,
  Wallet,
  PiggyBank,
  ChevronRight,
} from "lucide-react-native";
import {
  T,
  H,
  Field,
  Action,
  Link,
  Shell,
  s,
  useApp,
  ink,
  lime,
  white,
  mint,
  gray,
  catIcon,
  pale,
} from "./ui";
import {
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
  const { go, reset, user, begin, draft } = useApp();
  const title = user
    ? "Open my budget"
    : draft
      ? "Continue setup"
      : "Get started";
  return (
    <Shell flush setup background={white}>
      <Skyline welcome />
      <View
        style={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingBottom: 12,
          gap: 8,
          justifyContent: "center",
        }}
      >
        <H style={{ textAlign: "center", marginBottom: 12 }} size={24}>
          Know what you can spend until payday.
        </H>
        <MainButton
          title="Create account"
          press={() => {
            begin(false);
            go("Auth", { mode: "register" });
          }}
        />
        <MainButton
          light
          title="Sign in"
          press={() => {
            begin(false);
            go("Auth", { mode: "login" });
          }}
        />
        <TextButton
          title={user || draft ? title : "Continue as guest"}
          press={() => {
            begin(false);
            if (user) reset("Home");
            else go(draft?.step || "Personal", draft?.params);
          }}
        />
        <TextButton
          title="Try demo"
          press={() => {
            begin(true);
            reset("Home");
          }}
        />
        {Platform.OS === "web" && (
          <T size={13} c={gray} style={{ textAlign: "center" }}>
            Web preview saves locally without encryption.
          </T>
        )}
      </View>
    </Shell>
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
    resume({ step: "Priorities", params });
    go("Priorities", params);
  }
  const [extra, expand] = useState(false);
  return (
    <Shell setup footer={<NextStep title="Continue" press={next} />}>
      <Penny
        size={84}
        personality={form.personality}
        mood={form.personality === "Playful" ? "happy" : "curious"}
      />
      <H size={24}>What should I call you?</H>
      <Field
        label="Name (optional)"
        placeholder="Your name"
        {...field("name")}
      />
      <H size={20}>Choose my tone</H>
      {personalities.map((v, i) => (
        <Choice
          key={v}
          title={v}
          Icon={[Heart, Smile, SlidersHorizontal][i]}
          active={form.personality === v}
          press={() => field("personality").set(v)}
        />
      ))}
      <Link
        title={extra ? "Less detail" : "Nickname and country"}
        press={() => expand(!extra)}
      />
      {extra && (
        <>
          <Field label="Call me (optional)" {...field("nickname")} />
          <Field label="Country (optional)" {...field("country")} />
        </>
      )}
    </Shell>
  );
}
export function Priorities() {
  const { p, resume, go } = useApp();
  const [focus, choose] = useState(p.focus === "Spend less" ? "" : p.focus),
    [challenge, set] = useState(p.challenge || "");
  function next(skip = false) {
    const params = {
      ...p,
      focus: skip ? "Spend less" : focus || "Spend less",
      challenge: skip ? "" : challenge.trim(),
    };
    resume({ step: "Income", params });
    go("Income", params);
  }
  return (
    <Shell
      setup
      title="Your priorities"
      footer={
        <NextStep
          title="Continue"
          press={() => next()}
          skip={() => next(true)}
        />
      }
    >
      <Step n={1} />
      <H style={{ textAlign: "center", marginVertical: 14 }}>
        What matters most right now?
      </H>
      {[
        [CalendarDays, "Cover my bills", "Cover bills"],
        [PiggyBank, "Save more", "Save more"],
        [HandCoins, "Pay down debt", "Pay off debt"],
        [Wallet, "Spend less", "Spend less"],
      ].map(([Icon, title, key]) => (
        <Choice
          key={key}
          priority
          Icon={Icon}
          title={title}
          active={focus === key}
          press={() => choose(key)}
        />
      ))}
      <Field
        label="Current challenge (optional)"
        value={challenge}
        set={set}
        placeholder="Unexpected bills"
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
    <Shell
      setup
      title="Your payday"
      footerError={error}
      footer={<NextStep title="Continue" press={next} />}
    >
      <Step n={2} />
      <Art index={1} size={80} />
      <T c={gray}>
        Enter expected pay. Record income separately when received.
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
    </Shell>
  );
}
export function Opening() {
  const { db, p, go, resume, now } = useApp();
  const [name, setName] = useState("Main account"),
    [cash, setCash] = useState(""),
    [reserve, protect] = useState("0"),
    [pending, hold] = useState("0"),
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
      !valid(pending, true) ||
      !valid(reserve, true)
    )
      return warn(
        "Enter an account name and valid amounts for balance, bills and savings.",
      );
    if (addBill && (bill.trim() || price) && (!valid(price) || !bill.trim()))
      return warn("Enter both the bill name and amount.");
    if (addGoal && (goal.trim() || target) && (!valid(target) || !goal.trim()))
      return warn("Enter both the goal and its target.");
    const params = {
      ...p,
      primary: name.trim(),
      cash: +cash,
      protectedMinor: cents(+reserve),
      pendingMinor: cents(+pending),
      bill: addBill ? bill.trim() : "",
      price: +price,
      billDay: day,
      goal: addGoal ? goal.trim() : "",
      target: +target,
    };
    if (!p.edit) resume({ step: "Plan", params });
    go("Plan", params);
  }
  const [addBill, toggleBill] = useState(false),
    [addGoal, toggleGoal] = useState(false);
  const dates = Array.from({ length: 31 }, (_, i) => ordinal(i + 1));
  return (
    <Shell
      setup
      title="Your starting balance"
      footerError={error}
      footer={<NextStep title="Review my plan" press={next} />}
    >
      <Step n={3} />
      <Art index={2} size={72} />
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
        label="Protected savings"
        icon={PiggyBank}
        number
        currency={p.currency}
        value={reserve}
        set={protect}
      />
      <Field
        label="Bills before payday"
        icon={CalendarDays}
        number
        currency={p.currency}
        value={pending}
        set={hold}
      />
      <T c={gray} size={14}>
        Only include unpaid bills you haven’t listed separately. Clear this
        amount in Accounts when paid.
      </T>
      <Link
        title={addBill ? "Remove bill" : "Add a monthly bill"}
        press={() => toggleBill(!addBill)}
      />
      {addBill && (
        <>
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
        </>
      )}
      <Link
        title={addGoal ? "Remove goal" : "Add a savings goal"}
        press={() => toggleGoal(!addGoal)}
      />
      {addGoal && (
        <>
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
        </>
      )}
    </Shell>
  );
}
export function Plan() {
  const { db, p, L, m, save, reset, resume, now, today } = useApp();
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
    save(buildPlan(limits));
    if (!p.edit) {
      resume(null);
      reset("Home");
      return;
    }
    reset("Ready");
  }
  const [ids] = useState(() => [uid(), uid()]);
  function buildPlan(limits) {
    return {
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
            pendingMinor: p.pendingMinor || 0,
            accounts: [p.primary],
            wallets: reconcile(db, p.primary, p.cash),
            confirmedFrom: now,
            bills: p.bill
              ? [
                  ...db.bills,
                  {
                    id: ids[0],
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
                    id: ids[1],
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
    };
  }
  const [details, expand] = useState(!!p.edit);
  const preview = p.primary
    ? forecast(
        { ...db, ...buildPlan(values.map((v) => (valid(v, true) ? +v : 0))) },
        today,
      )
    : null;
  return (
    <Shell
      setup
      title="Your plan"
      footerError={error}
      footer={<MainButton title="Approve plan" press={finish} />}
    >
      {preview && (
        <>
          <View
            style={{
              overflow: "hidden",
              borderRadius: 24,
              height: 100,
              justifyContent: "center",
            }}
          >
            <Arch top={40} height={130} color={mango} />
            <Arch top={60} height={100} color={teal} />
            <Arch top={85} height={38} color={mint} />
            <Penny size={86} mood={preview.free < 0 ? "concerned" : "happy"} />
          </View>
          <H style={{ textAlign: "center" }} size={21}>
            {preview.free < 0 ? "Shortfall" : "Safe to spend"}
          </H>
          <Big center>{money(Math.abs(preview.free))}</Big>
          <View style={s.split}>
            {[
              money(preview.perDay) + " / day",
              preview.count + " days left",
            ].map((label, i) => (
              <View
                key={i}
                style={[
                  s.fill,
                  s.center,
                  {
                    backgroundColor: i ? "#faefd4" : "#e8f2d8",
                    borderRadius: 22,
                    padding: 10,
                  },
                ]}
              >
                <T b c="#171519" size={15}>
                  {label}
                </T>
              </View>
            ))}
          </View>
          {[
            [Wallet, "Balance", preview.balances],
            [
              CalendarDays,
              "Bills",
              -round(preview.due + (p.pendingMinor || 0) / 100),
            ],
            [PiggyBank, "Savings", -p.protectedMinor / 100],
          ].map(([Icon, label, amount]) => (
            <View style={s.row} key={label}>
              <Icon size={20} color={ink} />
              <T style={s.fill}>{label}</T>
              <T b>{money(amount || 0)}</T>
            </View>
          ))}
        </>
      )}
      <TextButton
        title={details ? "Hide amounts" : "Edit amounts"}
        press={() => expand(!details)}
      />
      {(details || !!error) && (
        <>
          <Panel color="#fff8e8">
            <View style={s.split}>
              <H c="#161419" size={23}>
                Proposed budget
              </H>
              <T
                c="#171519"
                b
                style={{
                  backgroundColor: "#ffd580",
                  borderRadius: 14,
                  padding: 8,
                }}
              >
                Draft
              </T>
            </View>
            <Big color="#161419">{money(p.amount)}</Big>
            <View
              style={{
                flexDirection: "row",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              {values.map((v, i) => (
                <View
                  key={i}
                  style={{
                    height: 21,
                    backgroundColor:
                      [
                        "#ff5c7f",
                        "#ff8b93",
                        "#ffbf40",
                        "#ffab66",
                        "#ffe195",
                        teal,
                      ][i] || teal,
                    flex: valid(v) ? +v : 0,
                  }}
                />
              ))}
            </View>
          </Panel>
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
        </>
      )}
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
      <Penny mood="happy" size={140} />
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
