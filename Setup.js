import {RateFields,rateError} from "./SavingsRate";
import { palette } from "./ui";
import { monthFromCash } from "./depthLogic";
import { LegalLinks } from "./LegalScreens";
import { resizePlan } from "./categories";
import * as Symbols from "lucide-react-native";
import { TextInput as Edit } from "react-native";
import {
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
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
import { forecast, flexibleIncome, coverageWeeks } from "./data";
import { Arch, mango, Panel, Big, Art, teal } from "./Scenes";

import { Penny } from "./Penny";
import { cents, reconcile } from "./wallet";
import React, { useState } from "react";
import { View, Platform, TextInput, Pressable } from "react-native";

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
  flexibleIncome,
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
    <Shell setup flush>
      <View
        style={{ flexGrow: 1, justifyContent: "center", gap: 12, padding: 18 }}
      >
        <Pressable
          accessibilityLabel="Try demo"
          accessibilityHint="Hold Penny to try a sample budget"
          onLongPress={() => {
            begin(true);
            reset("Home");
          }}
        >
          <Print id="welcome" label="Penny. What’s the plan today?" />
        </Pressable>
        <Strip
          Icon={Symbols.UserRound}
          title="Create account"
          on={() => {
            begin(false);
            go("Auth", { mode: "register" });
          }}
        />
        <Strip
          Icon={Symbols.Lock}
          color={7}
          title="Sign in"
          on={() => {
            begin(false);
            go("Auth", { mode: "login" });
          }}
        />
        <Strip
          Icon={Symbols.Orbit}
          color={2}
          title={user || draft ? title : "Continue as guest"}
          on={() => {
            begin(false);
            if (user) reset("Home");
            else go(draft?.step || "Personal", draft?.params);
          }}
        />
        <LegalLinks />
        {Platform.OS === "web" && (
          <TextButton
            title="Try demo"
            press={() => {
              begin(true);
              reset("Home");
            }}
          />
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

  return (
    <Shell setup flush footer={<MainButton title="Continue" press={next} />}>
      <View
        style={{ padding: 20, gap: 14, flexGrow: 1, justifyContent: "center" }}
      >
        <Print id="personal" label="What should I call you?" />
        <Edit
          accessibilityLabel="Name"
          style={{
            borderWidth: 1.5,
            borderRadius: 12,
            fontFamily: "Title",
            fontSize: 19,
            padding: 13,
          }}
          value={form.name}
          onChangeText={field("name").set}
          maxLength={48}
          placeholder="Your name"
        />
        <T b size={24}>
          Choose my tone
        </T>
        {["Warm", "Playful", "Direct"].map((x, i) => (
          <Strip
            key={x}
            title={x}
            sub={
              [
                "Supportive and encouraging",
                "Light, fun, and cheerful",
                "Simple, clear, and to the point",
              ][i]
            }
            color={[0, 4, 3][i]}
            Icon={[Symbols.Heart, Symbols.Smile, Symbols.SlidersHorizontal][i]}
            selected={form.personality === x}
            on={() => field("personality").set(x)}
          />
        ))}
      </View>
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
      flush
      footer={
        <>
          <MainButton title="Continue" press={() => next()} />
          <MainButton light title="Skip" press={() => next(true)} />
        </>
      }
    >
      <View
        style={{ padding: 18, gap: 10, flexGrow: 1, justifyContent: "center" }}
      >
        <Print id="focus" label="What matters most?" />
        {["Cover bills", "Save more", "Pay down debt", "Spend less"].map(
          (x, i) => (
            <Strip
              key={x}
              title={x}
              sub={
                [
                  "Keep up with essentials",
                  "Build a bigger buffer",
                  "Make progress faster",
                  "Be more mindful with spending",
                ][i]
              }
              Icon={
                [
                  Symbols.ReceiptText,
                  Symbols.Coins,
                  Symbols.CreditCard,
                  Symbols.ShoppingBag,
                ][i]
              }
              color={[3, 2, 1, 4][i]}
              selected={focus === x}
              on={() => choose(x)}
            />
          ),
        )}
      </View>
    </Shell>
  );
}
export function Income() {
  const { p, db, go, L, m, now, resume, today, user } = useApp();
  const [amount, set] = useState(user || p.edit ? String(L.planned) : ""),
    [freq, frequency] = useState(db.frequency),
    [weeks, setWeeks] = useState(
      coverageWeeks.includes(db.coverageWeeks) ? db.coverageWeeks : 4,
    ),
    [day, payday] = useState(db.payday),
    [second, secondDay] = useState(db.secondDay || 15),
    [currency, code] = useState(db.currency),
    [source, setSource] = useState(db.source || "Salary"),
    [irregular, date] = useState(db.frequency === "Irregular" ? db.anchor : ""),
    [error, warn] = useState("");
  const choices = Array.from({ length: 31 }, (_, i) => ordinal(i + 1));
  const flexible = freq === flexibleIncome;
  const anchorMonth = now;
  const weekly = ["Weekly", "Every two weeks"].includes(freq);
  function next() {
    if (!flexible && !valid(amount))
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
      amount: flexible ? sum(db.plans[m] || db.base) : +amount,
      coverageWeeks: weeks,
      source: flexible ? "Variable income" : source.trim() || "Salary",
      frequency: freq,
      payday: day,
      secondDay: second,
      currency,
      anchor: flexible
        ? null
        : freq === "Irregular"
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
      brand
      footerError={error}
      footer={<MainButton title="Continue" press={next} />}
    >
      {flexible ? (
        <H>Plan from my balance</H>
      ) : (
        <Print id="income" label="Your payday" max={290} />
      )}
      <Select
        label="Pay frequency"
        items={frequencies}
        value={freq}
        set={(v) => {
          frequency(v);
          warn("");
        }}
        icon={Repeat}
      />
      {flexible ? (
        <>
          <Panel color={palette.tones[2]}>
            <T b c="#161419">
              No income estimate or payday needed
            </T>
            <T c="#161419">
              Penny uses money you already have, after bills and reserves.
              Record freelance payments as income when they arrive.
            </T>
          </Panel>
          <Select
            label="How long should your money last?"
            items={coverageWeeks.map((n) =>
              n === 1 ? "1 week" : n + " weeks",
            )}
            value={weeks === 1 ? "1 week" : weeks + " weeks"}
            set={(v) => setWeeks(parseInt(v, 10))}
            icon={CalendarDays}
          />
        </>
      ) : (
        <>
          <Link
            title="I have no fixed income"
            press={() => {
              frequency(flexibleIncome);
              warn("");
            }}
          />
          <Field
            label="Income source"
            icon={BriefcaseBusiness}
            value={source}
            set={setSource}
          />
          <Field
            label="Monthly income"
            currency={currency}
            number
            icon={Wallet}
            value={amount}
            placeholder="0.00"
            set={set}
            selectTextOnFocus
          />
        </>
      )}
      <Select label="Currency" items={currencies} value={currency} set={code} />
      {!p.edit && !db.confirmed && (
        <TextButton
          title="Set up with Penny Chat"
          press={() =>
            go("Companion", {
              setupPlan: true,
              currency,
              profile: Object.fromEntries(
                ["name", "email", "nickname", "personality", "focus", "country"]
                  .filter((k) => p[k])
                  .map((k) => [k, p[k]]),
              ),
            })
          }
        />
      )}
      {flexible ? null : freq === "Irregular" ? (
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
  const [name, setName] = useState("Checking"),
    [cash, setCash] = useState(""),
    [reserve, protect] = useState("0"),
    [location, setLocation] = useState("Inside this balance"),
    [fund, setFund] = useState(p.currency === "KES" ? "Ziidi" : "Savings"),
    [pending, hold] = useState(""),
    [includeBills, showBills] = useState(!!p.edit),
    [bill, label] = useState(""),
    [price, cost] = useState(""),
    [day, due] = useState(1),
    [goal, targetName] = useState(""),
    [target, setTarget] = useState(""),
    [error, warn] = useState("");
  const [rate,setRate] = useState({});
  const separate = location === "Separate account" && +reserve > 0;
  const protectedHere = separate ? 0 : +reserve;
  const savingsFields = (
    <>
      <Select
        label="Where are your savings?"
        icon={PiggyBank}
        items={["Inside this balance", "Separate account"]}
        value={location}
        set={setLocation}
      />
      {location === "Separate account" ? (
        <>
          <Field
            label="Savings account name"
            icon={Wallet}
            value={fund}
            set={setFund}
          />
          <RateFields value={rate} set={setRate} />
          <T>
            These savings stay separate. Penny won’t subtract them from {name}.
          </T>
        </>
      ) : (
        <T>
          Only enter savings already included in {name}. For money held
          elsewhere, choose Separate account.
        </T>
      )}
    </>
  );
  function next() {
    if (
      !name.trim() ||
      !valid(cash.replace(/^-/, ""), true) ||
      (includeBills && !valid(pending || "0", true)) ||
      !valid(reserve || "0", true)
    )
      return warn(
        "Enter your balance, even if it’s zero. Optional amounts can be blank or positive.",
      );
    if (separate && rateError(rate)) return warn(rateError(rate));
    if (protectedHere > Math.max(0, +cash))
      return warn(
        "Savings inside this balance cannot exceed it. Choose Separate account if your savings are elsewhere.",
      );
    if (
      separate &&
      (!fund.trim() || fund.trim().toLowerCase() === name.trim().toLowerCase())
    )
      return warn("Use a different name for your savings account.");
    if (addBill && (bill.trim() || price) && (!valid(price) || !bill.trim()))
      return warn("Enter both the bill name and amount.");
    if (addGoal && (goal.trim() || target) && (!valid(target) || !goal.trim()))
      return warn("Enter both the goal and its target.");
    const params = {
      ...p,
      amount:
        p.frequency === flexibleIncome
          ? Math.max(
              0,
              round(+cash - protectedHere - (includeBills ? +pending : 0)),
            )
          : p.amount,
      primary: name.trim(),
      cash: +cash,
      protectedMinor: cents(protectedHere),
      separateSavings: separate
        ? { name: fund.trim(), amount: +reserve, rate }
        : null,
      pendingMinor: includeBills ? cents(+pending) : 0,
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
  if (!p.edit)
    return (
      <Shell
        setup
        flush
        footerError={error}
        footer={<MainButton title="Review my plan" press={next} />}
      >
        <View
          style={{
            flexGrow: 1,
            padding: 18,
            gap: 18,
            justifyContent: "center",
          }}
        >
          <Print id="balance" label="Your balance" />
          <Field
            label="Spending account name"
            icon={Wallet}
            value={name}
            set={setName}
          />
          {[
            "Balance today",
            "Protected savings",
            ...(includeBills
              ? [
                  p.frequency === flexibleIncome
                    ? "Pending payments"
                    : "Bills before payday",
                ]
              : []),
          ].map((t, i) => (
            <Strip
              key={i}
              Icon={[Symbols.Landmark, Symbols.Shield, Symbols.ReceiptText][i]}
              title={t}
              color={[1, 0, 3][i]}
            >
              <Edit
                accessibilityLabel={t}
                selectTextOnFocus
                keyboardType="decimal-pad"
                style={{
                  width: "42%",
                  fontFamily: "Title",
                  fontSize: 18,
                  textAlign: "right",
                  paddingVertical: 16,
                }}
                value={[cash, reserve, pending][i]}
                placeholder="0"
                onChangeText={[setCash, protect, hold][i]}
              />
            </Strip>
          ))}
          {savingsFields}
          <Link
            title={
              includeBills
                ? "Skip bills for now"
                : "Set aside money for bills (optional)"
            }
            press={() => {
              showBills(!includeBills);
              hold("");
              warn("");
            }}
          />
          <T c={gray}>
            {includeBills
              ? "This is a temporary hold. Clear it in Accounts → Savings & reserves when you pay or add these bills individually."
              : "You can add monthly bills later from Home → Bills."}
          </T>
        </View>
      </Shell>
    );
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
      {savingsFields}
      <Field
        label="Bills before payday (optional)"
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
  const { db, p, L, m, save, reset, resume, now, today, nav } = useApp();
  const flexible = p.frequency === flexibleIncome;
  const [editing, focus] = useState(-1);
  const [values, set] = useState(() =>
      (flexible && p.edit && db.confirmed
        ? db.plans[m] || db.base
        : p.edit && p.amount === L.planned
          ? L.limits
          : db.names.length === 6
            ? allocate(p.amount, p.focus)
            : resizePlan(db.plans[m] || db.base, p.amount)
      ).map(String),
    ),
    [error, warn] = useState("");
  const money = (v) => fmt(v, p.currency),
    delta = round(p.amount - sum(values.map((v) => (valid(v, true) ? +v : 0))));
  function finish() {
    if (!values.every((x) => valid(x, true)))
      return warn("Use zero or a positive amount with up to two decimals.");
    if (!flexible && delta !== 0)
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
    reset(flexible ? "Home" : "Ready");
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

          "source",
          "coverageWeeks",
          "secondDay",
          "anchor",
        ]
          .filter((k) => p[k] !== undefined)
          .map((k) => [k, p[k]]),
      ),
      ...(p.challenge ? { priorityNote: p.challenge } : {}),
      ...(p.primary
        ? {
            confirmed: true,
            protectedMinor: p.protectedMinor,
            pendingMinor: p.pendingMinor || 0,
            accounts: p.separateSavings
              ? [p.primary, p.separateSavings.name]
              : [p.primary],
            wallets: p.separateSavings
              ? reconcile(
                  { ...db, wallets: reconcile(db, p.primary, p.cash) },
                  p.separateSavings.name,
                  p.separateSavings.amount,
                  false,
                  "Savings",
                ).map(w => w.name === p.separateSavings.name ? {...w,rate:p.separateSavings.rate} : w)
              : reconcile(db, p.primary, p.cash),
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
  if (preview && !p.edit)
    return (
      <Shell
        flush
        setup
        footerError={error}
        footer={
          <>
            <MainButton title="Approve plan" press={finish} />
            <MainButton light title="Edit amounts" press={() => nav.goBack()} />
          </>
        }
      >
        <View
          style={{
            padding: 20,
            gap: 10,
            flexGrow: 1,
            justifyContent: "center",
          }}
        >
          <Print id="plan" label="Your plan" />
          {flexible && (
            <Strip
              color={2}
              title="Weekly guide"
              value={money(round(preview.perDay * 7), true)}
            />
          )}
          {!!p.separateSavings && (
            <T>
              {p.separateSavings.name} · {money(p.separateSavings.amount)} held
              separately
            </T>
          )}
          <MathRows f={preview} money={money} />
        </View>
      </Shell>
    );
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
            <Big color="#161419">
              {money(flexible ? round(p.amount - delta) : p.amount)}
            </Big>
            {flexible && (
              <T c="#161419">
                These monthly category targets are separate from your cash-based
                weekly guide. Change them as needed. No future income is
                assumed.
              </T>
            )}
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
          {flexible && db.confirmed && m === now && (
            <>
              <Action
                light
                title="Recalculate from available cash"
                press={() => {
                  const proposal = monthFromCash(
                    {
                      ...db,
                      frequency: flexibleIncome,
                      coverageWeeks: p.coverageWeeks,
                    },
                    today,
                  );
                  if (proposal) set(proposal.map(String));
                }}
              />
              <T>
                Keep spending already recorded and cover this month’s unpaid
                bills. Divide the daily guide for the remaining days across
                other categories. Review before approving.
              </T>
            </>
          )}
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
              {flexible
                ? "Monthly targets"
                : money(Math.abs(delta)) +
                  (delta < 0 ? " over" : " left to assign")}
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
