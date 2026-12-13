import React, { useState } from "react";
import {
  View,
  ScrollView,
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
  T,
  H,
  Btn,
  Field,
  Action,
  Link,
  Art,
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
const frequencies = ["Monthly", "Twice a month", "Every two weeks", "Weekly"];
export function Welcome() {
  const { go, reset, user, begin } = useApp(),
    { height, width } = useWindowDimensions();
  const font = Math.min(width * 0.131, height * 0.067, 61);
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: cover }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={{
            flexGrow: 1,
            justifyContent: "space-between",
            alignSelf: "center",
            width: "100%",
            maxWidth: 515,
            paddingHorizontal: 26,
            paddingTop: 24,
            paddingBottom: 17,
            gap: 12,
          }}
        >
          <Logo size={33} />
          <Art
            id="welcome"
            h={Math.min(446, height * 0.445, width * 1.02)}
            style={{ width: "106%" }}
          />
          <View style={{ gap: 14 }}>
            <H
              size={font}
              style={{
                fontFamily: "Display",
                lineHeight: font * 1.02,
                letterSpacing: -font * 0.04,
              }}
            >
              {"Give every\ndollar a job"}
            </H>
            <T size={20} style={{ lineHeight: 26 }}>
              Plan your money, stay on track,{"\n"}and reach your goals.
            </T>
          </View>
          <View style={{ gap: 5 }}>
            <Btn
              label={user ? "Open my budget" : "Get started"}
              onPress={() => {
                begin(false);
                user ? reset("Home") : go("Auth", { mode: "Create account" });
              }}
              style={[s.pill, { backgroundColor: ink, minHeight: 58 }]}
            >
              <T c={white} b size={22}>
                {user ? "Open my budget" : "Get started"}
              </T>
              <View style={{ position: "absolute", right: 20 }}>
                <ArrowRight color={white} />
              </View>
            </Btn>
            <View style={s.split}>
              <Link
                title="Sign in"
                press={() => {
                  begin(false);
                  go("Auth", { mode: "Sign in" });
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
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function Auth() {
  const { user, nav, p, go, reset } = useApp(),
    mode = p.mode,
    signup = mode === "Create account",
    forgot = mode === "Reset password";
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, warn] = useState(""),
    [sent, setSent] = useState(false);
  const switchTo = (mode) => nav.replace("Auth", { mode });
  function next() {
    if (signup && !name.trim()) return warn("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return warn("Enter an email address, like maya@example.com.");
    if (forgot) {
      Keyboard.dismiss();
      setSent(true);
      return;
    }
    if (password.length < 8)
      return warn("Use at least 8 characters for the sample password.");
    setPassword("");
    if (user) reset("Home");
    else
      nav.replace("Income", {
        name: name.trim() || email.split("@")[0],
        email: email.trim(),
      });
  }
  return (
    <Shell setup brand>
      <Art id={forgot ? "income" : signup ? "save" : "ready"} h={156} />
      <H>
        {sent
          ? "Reset link preview"
          : signup
            ? "Create your account"
            : forgot
              ? "Reset password"
              : "Welcome back"}
      </H>
      {sent ? (
        <>
          <T>
            In the connected app, a reset link would go to {email}. No email was
            sent.
          </T>
          <Action title="Back to sign in" press={() => switchTo("Sign in")} />
        </>
      ) : (
        <>
          <T c={gray}>
            Front-end preview. Use sample details. Passwords aren’t saved or
            verified.
          </T>
          {signup && (
            <Field
              label="Name"
              placeholder="Maya Chen"
              value={name}
              set={setName}
              icon={User}
            />
          )}
          <Field
            label="Email address"
            placeholder="maya@example.com"
            value={email}
            set={setEmail}
            icon={Mail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {!forgot && (
            <Field
              label="Password"
              placeholder="At least 8 characters"
              secure
              value={password}
              set={setPassword}
              icon={LockKeyhole}
            />
          )}
          {!signup && !forgot && (
            <Link
              title="Forgot password?"
              press={() => switchTo("Reset password")}
            />
          )}
          <Notice text={error} />
          <Action title={forgot ? "Preview reset link" : mode} press={next} />
          <View style={[s.row, s.center]}>
            <T>
              {signup
                ? "Already have an account?"
                : forgot
                  ? "Remembered it?"
                  : "New to Penny?"}
            </T>
            <Link
              title={signup || forgot ? "Sign in" : "Create account"}
              press={() =>
                switchTo(signup || forgot ? "Sign in" : "Create account")
              }
            />
          </View>
          {!user && !forgot && (
            <View style={s.center}>
              <Link
                title="Continue without an account"
                press={() => nav.replace("Income")}
              />
            </View>
          )}
        </>
      )}
    </Shell>
  );
}
export function Income() {
  const { p, db, choose, go, L } = useApp();
  const [amount, set] = useState(String(L.planned)),
    [freq, frequency] = useState(db.frequency),
    [day, payday] = useState(db.payday),
    [currency, code] = useState(db.currency),
    [error, warn] = useState("");
  function next() {
    if (!valid(amount))
      return warn("Enter monthly take-home pay greater than zero.");
    go("Plan", {
      ...p,
      amount: +amount,
      frequency: freq,
      payday: day,
      currency,
    });
  }
  return (
    <Shell setup brand footer={<Action title="Continue" press={next} />}>
      <Art id="income" h={164} />
      <H>Monthly income</H>
      <T c={gray} size={17}>
        Tell us about your regular income so we can plan your budget.
      </T>
      <View style={s.stack}>
        <Field
          label="Monthly take-home pay"
          currency={currency}
          number
          icon={BriefcaseBusiness}
          value={amount}
          set={set}
          selectTextOnFocus
        />
        <Field
          label="Frequency"
          icon={Repeat}
          value={freq}
          press={() =>
            choose(
              "Pay frequency",
              frequencies,
              frequencies.indexOf(freq),
              (i) => frequency(frequencies[i]),
            )
          }
        />
        <Field
          label="Pay date"
          icon={CalendarDays}
          value={ordinal(day)}
          press={() =>
            choose(
              "First pay date",
              Array.from({ length: 31 }, (_, i) => ordinal(i + 1)),
              day - 1,
              (i) => payday(i + 1),
            )
          }
        />
        <Field
          label="Currency"
          icon={Coins}
          value={currency}
          press={() =>
            choose("Currency", currencies, currencies.indexOf(currency), (i) =>
              code(currencies[i]),
            )
          }
        />
      </View>
      {freq !== "Monthly" && (
        <T>
          Include all paychecks in your monthly total. Penny groups them on the
          first pay date.
        </T>
      )}
      <Notice text={error} />
    </Shell>
  );
}
export function Plan() {
  const { db, p, L, m, save, reset } = useApp();
  const [editing, focus] = useState(-1);
  const [values, set] = useState(() =>
      (p.amount === L.planned
        ? L.limits
        : db.names.length === 6
          ? allocate(p.amount)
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
      name: p.name || db.name,
      email: p.email || db.email,
      planned: true,
      started: db.planned ? db.started : m,
      frequency: p.frequency,
      payday: p.payday,
      currency: p.currency,
      base: p.edit ? db.base : limits,
      plans: { ...db.plans, [m]: limits },
    });
    reset("Ready");
  }
  return (
    <Shell setup brand footer={<Action title="Save budget" press={finish} />}>
      <H>Plan {monthName(m)}</H>
      <T c={gray}>Allocate your income to categories.</T>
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
        <T b size={17}>
          Assign to categories
        </T>
        <T b style={{ backgroundColor: lime, padding: 8, borderRadius: 18 }}>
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
                style={[s.input, { textAlign: "right", minHeight: 38 }]}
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
      <Art id="ready" h={222} />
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
            <T b size={30} c={white} adjustsFontSizeToFit numberOfLines={1}>
              {money(i ? L.reserve : L.budget)}
            </T>
          </View>
        ))}
      </View>
    </Shell>
  );
}
