import { pendingRollover } from "./rolloverLogic";
import { Panel, Banner } from "./Panels";
import { ProfileHome, SettingsGrid, DataHelp, EditProfile } from "./Profile";

import { categoryChanges } from "./categories";
import { CategoryArt, fallbackIcon } from "./CategoryArt";
import { IconPicker } from "./IconPicker";
import { useMotionOff } from "./ui";
import {
  Columns,
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import { GoalTile, Analytics, black } from "./Scenes";
import { Surface } from "./Surface";
import { Breakdown } from "./Finance";
import { thresholds } from "./routines";
import Papa from "papaparse";
import { Penny } from "./Penny";
import React, { useState } from "react";
import { View, Platform, TextInput } from "react-native";
import { exportText } from "./exportText";
import Svg, { Circle as Arc } from "react-native-svg";
import {
  LockKeyhole,
  SlidersHorizontal,
  PiggyBank,
  PlusCircle,
  Coins,
  Target,
  CalendarDays,
  Laptop,
  ChartNoAxesColumn,
  Wallet,
  Download,
  Upload,
  FileText,
  ArrowDownToLine,
  Bell,
  ShieldCheck,
  Folder,
  User,
  Mail,
  ReceiptText,
  Banknote,
  Plus,
  Repeat,
} from "lucide-react-native";
import {
  T,
  H,
  Btn,
  Field,
  Action,
  Link,
  Shell,
  Section,
  Notice,
  s,
  useApp,
  ink,
  lime,
  white,
  mint,
  gray,
  red,
  green,
  pale,
  catIcon,
  billIcon,
  Row,
  Bar,
  Progress,
  Chips,
  Calendar,
  Sheet,
  Circle,
  line,
  Avatar,
  Jump,
  goalIcon,
} from "./ui";
import {
  valid,
  monthName,
  sum,
  round,
  short,
  uid,
  stamp,
  shift,
  saved,
  asDate,
} from "./data";
import { Month, Chart, Spark } from "./Budget";
import { currencies } from "./currencies";
function Summary({ amount, target, title }) {
  const { money } = useApp();
  return (
    <Surface>
      <View style={s.split}>
        <View style={s.fill}>
          {title && <T c="#FFF9EE">{title}</T>}
          <H size={39} c="#FFF9EE">
            {money(amount)}
          </H>
          <T size={19} c="#FFF9EE">
            of {money(target)}
          </T>
        </View>
        {title ? <Spark /> : <Ring ratio={amount / target} />}
      </View>
      <Progress n={amount} total={target} />
    </Surface>
  );
}
function Ring({ ratio }) {
  return (
    <View style={[s.center, { width: 89, height: 89 }]}>
      <Svg width={89} height={89} style={{ position: "absolute" }}>
        <Arc
          cx={44}
          cy={44}
          r={37}
          stroke="#767676"
          strokeWidth={11}
          fill="none"
        />
        <Arc
          cx={44}
          cy={44}
          r={37}
          stroke={lime}
          strokeWidth={11}
          strokeDasharray={[232.48, 232.48]}
          strokeDashoffset={232.48 * (1 - Math.min(ratio, 1))}
          strokeLinecap="round"
          rotation="-90"
          origin="44,44"
          fill="none"
        />
      </Svg>
      <T c={white} b size={20}>
        {Math.round(ratio * 100)}%
      </T>
    </View>
  );
}
export function Goals() {
  const { db, go, money } = useApp();
  return (
    <Shell flush>
      <View style={{ padding: 16, gap: 12 }}>
        <H size={37}>Savings goals</H>
        {db.goals[0] ? (
          <GoalTile g={db.goals[0]} />
        ) : (
          <Penny still={db.still} />
        )}
        {db.goals.slice(1).map((g, i) => (
          <Btn
            key={g.id}
            label={g.name}
            style={[
              s.row,
              {
                padding: 20,
                backgroundColor: i % 2 ? "#e3d5ff" : "#ffe0bf",
                borderRadius: 24,
              },
            ]}
            onPress={() => go("Goal", { id: g.id })}
          >
            <T c={black} b size={20} style={s.fill}>
              {g.name}
            </T>
            <T b c={black} size={20}>
              {money(saved(g))}
            </T>
          </Btn>
        ))}
        {!db.goals.length && (
          <T>Set a target and decide how much to save each month.</T>
        )}
        <Row title="Debt planner" icon={Wallet} press={() => go("Debts")} />
        <Action
          title="New goal"
          icon={PlusCircle}
          press={() => go("GoalForm")}
        />
      </View>
    </Shell>
  );
}
export function GoalForm() {
  const { db, save, now, nav, choose, money, p } = useApp(),
    original = db.goals.find((g) => g.id === p.id),
    [name, setName] = useState(original?.name || p.name || ""),
    [amount, setAmount] = useState(
      original ? String(original.target) : p.amount || "",
    ),
    [months, change] = useState(
      original
        ? Math.max(
            1,
            12 * (+original.deadline.slice(0, 4) - +now.slice(0, 4)) +
              Number(original.deadline.slice(5)) -
              Number(now.slice(5)),
          )
        : 6,
    ),
    [error, warn] = useState("");
  const deadline = shift(now, months),
    monthly =
      Math.ceil(
        (Math.max(0, (Number(amount) || 0) - (original ? saved(original) : 0)) *
          100) /
          months,
      ) / 100;
  function submit() {
    if (!name.trim() || !valid(amount))
      return warn("Enter a name and a positive target.");
    if (original) {
      if (+amount < saved(original))
        return warn("Target cannot be below existing savings.");
      save({
        goals: db.goals.map((g) =>
          g.id === original.id
            ? { ...g, name: name.trim(), target: +amount, monthly, deadline }
            : g,
        ),
      });
      nav.goBack();
      return;
    }
    const goal = {
      id: uid(),
      name: name.trim(),
      target: +amount,
      monthly,
      deadline,
      deposits: [],
      initial: 0,
    };
    save({ goals: [...db.goals, goal] });
    nav.replace("Goal", { id: goal.id });
  }
  return (
    <Shell
      brand
      setup
      footerError={error}
      footer={
        <Action title={original ? "Save goal" : "Create goal"} press={submit} />
      }
    >
      <H>{original ? "Edit goal" : "Create goal"}</H>
      <T>Set a savings goal and plan how to reach it.</T>

      <Field
        label="Goal name"
        icon={Laptop}
        value={name}
        set={setName}
        placeholder="Laptop"
      />
      <Field
        label="Target amount"
        number
        icon={Target}
        value={amount}
        set={setAmount}
        placeholder="1500"
      />
      <Field
        label="Deadline"
        icon={CalendarDays}
        value={monthName(deadline, true)}
        press={() =>
          choose(
            "Deadline",
            Array.from({ length: 120 }, (_, i) =>
              monthName(shift(now, i + 1), true),
            ),
            months - 1,
            (i) => change(i + 1),
          )
        }
      />
      <Row
        title="Monthly amount"
        sub={months + " contributions"}
        value={money(monthly)}
        icon={Repeat}
      />
    </Shell>
  );
}
export function Goal() {
  const { db, p, go, money, today, month, now, save } = useApp(),
    g = db.goals.find((g) => g.id === p.id);
  const [all, more] = useState(false),
    [withdraw, setWithdraw] = useState(null);
  if (!g)
    return (
      <Shell title="Goal">
        <T>This goal is unavailable.</T>
      </Shell>
    );
  const next = g.schedule?.find(
      (d) => d >= today && !g.deposits.some((t) => t.date === d),
    ),
    left = round(g.target - saved(g)),
    Icon = goalIcon(g);
  return (
    <Shell title="Savings goal">
      <Banner title={g.name} art="jar" tone={3} />
      <T c={gray}>
        {g.id === "fund"
          ? "Your safety net for unexpected expenses."
          : "Target date · " + monthName(g.deadline, true)}
      </T>
      {left <= 0 && db.showPenny !== false && (
        <Penny
          personality={db.personality}
          celebrate
          look={db.look}
          mood="happy"
          size={155}
          still={db.still}
        />
      )}
      <Summary amount={saved(g)} target={g.target} />
      <View style={s.row}>
        <Icon size={30} color={ink} />
        <View style={s.fill}>
          <T b size={21}>
            {left > 0 ? money(left) + " to go" : "Goal reached"}
          </T>
          <T c={gray}>
            {g.id === "fund"
              ? "Aim for 3–6 months of essential expenses."
              : money(g.monthly) + " per month"}
          </T>
        </View>
      </View>
      {next && left > 0 && (
        <T>
          Next check-in · {short(next)}
          {g.notify ? "" : " · In-app only"}
        </T>
      )}
      {left > 0 && (
        <Action
          icon={PlusCircle}
          title={
            g.deposits.length
              ? "Add contribution"
              : "Add your first contribution"
          }
          press={() => {
            month(now);
            go("Deposit", { id: g.id });
          }}
        />
      )}
      <Row title="Edit goal" press={() => go("GoalForm", { id: g.id })} />
      {saved(g) > 0 && (
        <Row title="Withdraw from goal" press={() => setWithdraw("")} />
      )}
      {withdraw !== null && (
        <Sheet title="Withdraw from goal" close={() => setWithdraw(null)}>
          <T>
            Up to {money(saved(g))}. This reduces goal progress. No bank
            transfer is made.
          </T>
          <Field
            number
            icon={Coins}
            label="Amount"
            value={withdraw}
            set={setWithdraw}
          />
          <Action
            title="Confirm withdrawal"
            disabled={!valid(withdraw) || Number(withdraw) > saved(g)}
            press={() => {
              save({
                goals: db.goals.map((x) =>
                  x.id === g.id
                    ? {
                        ...x,
                        deposits: [
                          {
                            date: today,
                            amount: Number(withdraw),
                            withdrawal: true,
                          },
                          ...x.deposits,
                        ],
                      }
                    : x,
                ),
              });
              setWithdraw(null);
            }}
          />
        </Sheet>
      )}
      <Section
        title={all ? "Contribution history" : "Recent contributions"}
        action={all ? "Show less" : "See all"}
        press={g.deposits.length > 3 ? () => more(!all) : null}
      />
      {g.deposits.slice(0, all ? undefined : 3).map((d, i) => (
        <Row
          key={i}
          title={short(d.date)}
          sub={d.date.slice(0, 4)}
          icon={CalendarDays}
          value={(d.withdrawal ? "−" : "+") + money(d.amount)}
        />
      ))}
      {!g.deposits.length && (
        <Banner
          title="No contributions yet"
          hint="Your deposits will appear here."
          art="savingCat"
        />
      )}
    </Shell>
  );
}
export function Deposit() {
  const { db, p, save, m, L, today, now, nav, money, choose, monthPicker } =
      useApp(),
    [id, pick] = useState(p.id),
    [v, set] = useState(""),
    [error, warn] = useState("");
  const g = db.goals.find((x) => x.id === id),
    n = valid(v) ? Number(v) : 0;
  function submit() {
    if (!g || !n || n > L.available || n > round(g.target - saved(g)))
      return warn(
        "Enter a positive amount within your savings allocation and goal target.",
      );
    const deposit = { amount: n, date: m === now ? today : stamp(m, L.until) };
    save({
      goals: db.goals.map((x) =>
        x.id !== id
          ? x
          : {
              ...x,
              deposits: [deposit, ...x.deposits].sort((a, b) =>
                b.date.localeCompare(a.date),
              ),
            },
      ),
    });
    if (id === p.id) nav.goBack();
    else nav.replace("Goal", { id });
  }
  if (g)
    return (
      <Shell
        brand
        setup
        footerError={error}
        footer={<Action title={"Contribute " + money(n)} press={submit} />}
      >
        <Print id="goal" label="Goal details" max={160} />
        <H>{g.name}</H>
        <T b>
          {money(saved(g))} of {money(g.target)} ·{" "}
          {Math.round((saved(g) / g.target) * 100)}%
        </T>
        <View
          style={{ height: 14, backgroundColor: paint[4], borderRadius: 9 }}
        >
          <View
            style={{
              height: 14,
              backgroundColor: paint[6],
              borderRadius: 9,
              width: Math.min(100, (saved(g) / g.target) * 100) + "%",
            }}
          />
        </View>
        <T b size={21}>
          Add a contribution
        </T>
        <View
          style={{
            backgroundColor: paint[0],
            borderRadius: 13,
            padding: 10,
            borderWidth: 2,
          }}
        >
          <Figure size={32}>
            {v || "0"} {db.currency}
          </Figure>
        </View>
        <Pad blue value={v} set={set} />
        <T>
          {money(L.available)} available · {monthName(m)}
        </T>
      </Shell>
    );
  return (
    <Shell
      brand
      setup
      footerError={error}
      footer={<Action title="Save contribution" press={submit} />}
    >
      <H>Add savings</H>
      <T>Contribute to your {g.name}.</T>
      <T c={gray}>
        Contributions track progress. Update protected savings in Accounts if
        the money is still held in spendable funds.
      </T>
      <Field
        label="Amount"
        icon={Coins}
        value={v}
        set={set}
        number
        placeholder="200"
      />
      <Field
        label="To goal"
        icon={goalIcon(g)}
        value={g.name}
        press={() =>
          choose(
            "To goal",
            db.goals.map((t) => t.name),
            db.goals.indexOf(g),
            (i) => pick(db.goals[i].id),
          )
        }
      />
      <Field
        label="From allocation"
        icon={CalendarDays}
        value={monthName(m, true) + " savings"}
        press={monthPicker}
      />
      <View style={[s.dark, s.row]}>
        <View style={s.fill}>
          <T c={white}>New total</T>
          <H c={white}>{money(round(saved(g) + n))}</H>
          <T c={white}>of {money(g.target)}</T>
        </View>
        <View style={s.fill}>
          <H c={lime} size={28}>
            {money(round(L.available - n))}
          </H>
          <T c={white}>left to allocate</T>
        </View>
      </View>
    </Shell>
  );
}
export function Insights() {
  const { go } = useApp();
  return (
    <Shell title="Reports and trends">
      <View style={{ gap: 12 }}>
        <Analytics />
        <Action title="Monthly review" light press={() => go("Review")} />

        <Row title="Net worth" press={() => go("Worth")} />
        <Row title="Stress test" press={() => go("Stress")} />
        <Row title="Purchase simulator" press={() => go("Simulation")} />
        <Row
          title="Spending changes"
          sub="Compare periods and review recurring costs"
          icon={ChartNoAxesColumn}
          press={() => go("Trends")}
        />
        <Row
          title="Penny Wrapped"
          icon={CalendarDays}
          press={() => go("Wrapped")}
        />
        <Row
          title="Payday forecast"
          icon={CalendarDays}
          press={() => go("Forecast")}
        />
        <Action
          icon={FileText}
          title="View report"
          press={() => go("Report")}
        />
      </View>
    </Shell>
  );
}
export function Report() {
  const { L, m, money, db } = useApp(),
    [error, warn] = useState("");
  const metrics = [
    ["Income", L.income, Download],
    ["Spending", L.spent, Upload],
    ["Savings reserved", L.reserve, PiggyBank],
    [
      L.remaining < 0 ? "Over budget" : "Left to spend",
      Math.abs(L.remaining),
      Wallet,
    ],
  ];
  async function download() {
    const csv = [
      ["Period", m],
      ["Currency", db.currency],
      ...metrics.map((v) => v.slice(0, 2)),
      ["Bills outstanding", L.due],
      ["After bills", round(L.remaining - L.due)],
    ]
      .map((x) => x.join(","))
      .join("\n");
    try {
      await exportText("Penny-" + m + ".csv", csv, "text/csv");
    } catch {
      warn("Could not share this report. Try again.");
    }
  }
  return (
    <Shell top>
      <Jump title="Monthly report">
        <Month />
      </Jump>
      <T c={gray}>
        Through {short(stamp(m, L.until))} · {db.currency}
      </T>
      {[0, 2].map((k) => (
        <View key={k} style={s.row}>
          {metrics.slice(k, k + 2).map(([title, n, Icon], i) => (
            <View
              key={i}
              style={[
                s.panel,
                s.fill,
                { backgroundColor: i + k === 3 ? lime : white, minHeight: 140 },
              ]}
            >
              <Icon color={ink} size={29} />
              <T b size={18}>
                {title}
              </T>
              <T b size={22} numberOfLines={1} adjustsFontSizeToFit>
                {money(n)}
              </T>
            </View>
          ))}
        </View>
      ))}
      <View style={s.dark}>
        <H c={white} size={21}>
          Spending vs. income
        </H>
        {[L.spent, L.income].map((v, i) => (
          <View key={i} style={s.row}>
            <T c={white} size={14}>
              {i ? "Income" : "Spending"}
            </T>
            <View style={s.fill}>
              <View
                style={{
                  height: 14,
                  width: (v / Math.max(L.income, L.spent, 1)) * 100 + "%",
                  borderRadius: 4,
                  backgroundColor: i ? white : lime,
                }}
              />
            </View>
            <T b c={white}>
              {money(v)}
            </T>
          </View>
        ))}
      </View>
      <Notice text={error} />
      <Action icon={ArrowDownToLine} title="Export report" press={download} />
    </Shell>
  );
}
export function Notifications() {
  const { db, L, go, m, money, save, today } = useApp(),
    [filter, select] = useState(0);
  React.useEffect(() => {
    if (!db.read) save({ read: true });
  }, []);
  const rows = [],
    seen = db.openedNotices || [];
  if (pendingRollover(db, today))
    rows.push([
      "roll" + m,
      "Review unused money",
      "Check your balances before approval.",
      "Rollover",
      undefined,
      true,
    ]);
  if (db.alerts[0])
    for (const a of thresholds(L, db.threshold ?? 80))
      rows.push([
        "limit" + m + "-" + a.i + "-" + a.spent,
        db.names[a.i],
        money(a.spent) + " of " + money(a.limit),
        "Category",
        { i: a.i },
        true,
      ]);
  if (db.alerts[1])
    for (const b of L.pending)
      rows.push([
        "bill" + b.id + stamp(m, b.day),
        b.name + " due " + short(stamp(m, b.day)),
        money(b.price) +
          " · " +
          (b.day < L.until
            ? "Overdue"
            : b.day === L.until
              ? "Due today"
              : "Upcoming"),
        "Bills",
        { billId: b.id, period: m, occurrence: b.occurrence },
        true,
      ]);
  rows.push([
    "week" + today,
    "Weekly reflection",
    "Review your week",
    "Reflection",
  ]);
  if (db.alerts[2])
    rows.push([
      "plan" + m,
      monthName(m) + " budget created",
      "Your monthly budget is ready.",
      "Budget",
    ]);
  const visible = rows.filter(
    ([key, , , , , action]) =>
      filter === 0 || (filter === 1 ? action : seen.includes(key)),
  );
  return (
    <Shell title="Notifications">
      <Chips
        items={["All", "Action needed", "Read"]}
        index={filter}
        change={select}
      />
      {!visible.length && (
        <T>
          {filter === 1
            ? "Nothing needs your attention."
            : "No opened notifications yet."}
        </T>
      )}
      {visible.map(([key, title, sub, route, params]) => (
        <Row
          key={key}
          title={title}
          sub={sub}
          icon={seen.includes(key) ? CalendarDays : Bell}
          box={!seen.includes(key)}
          press={() => {
            if (!seen.includes(key))
              save({ openedNotices: [...seen.slice(-99), key] });
            go(route, params);
          }}
        />
      ))}
      <Row
        title="Manage notifications"
        sub="Phone reminders and in-app alerts"
        icon={Bell}
        press={() => go("Preferences", { reminders: true })}
      />
    </Shell>
  );
}
export function Settings() {
  const {
      widgetFigures,
      toggleWidgets,
      guard,
      db,
      p,
      save,
      go,
      choose,
      reset,
      demo,
      begin,
    } = useApp(),
    [section, open] = useState(p.section || ""),
    [email, setEmail] = useState(db.email),
    [items, set] = useState([]),
    [icons, setIcons] = useState([]),
    [picking, pickIcon] = useState(-1),
    still = useMotionOff(),
    [error, warn] = useState("");
  const close = () => {
    warn("");
    open("");
  };
  function edit(k) {
    pickIcon(-1);
    setIcons(
      db.names
        .slice(0, -1)
        .map((_, i) => db.categoryIcons?.[i] || fallbackIcon(i)),
    );
    set(k === "Categories" ? db.names.slice(0, -1) : db.accounts);
    open(k);
  }
  async function download() {
    try {
      await exportText(
        "Penny-data.json",
        JSON.stringify(db, null, 2),
        "application/json",
      );
      close();
    } catch {
      warn("Data export could not start.");
    }
  }
  async function transactions() {
    const data = db.rows.map((t) => [
      t.day,
      t.name,
      t.amount * (t.cat === -1 || t.refund ? 1 : -1),
      t.to ? "Transfer" : t.refund ? "Refund" : db.names[t.cat] || "Income",
      t.method,
      t.to || "",
      t.note || "",
    ]);
    try {
      await exportText(
        "Penny-transactions.csv",
        Papa.unparse(
          [
            [
              "Date",
              "Name",
              "Amount",
              "Category",
              "Account",
              "Destination",
              "Note",
            ],
            ...data,
          ],
          { escapeFormulae: true },
        ),
        "text/csv",
      );
      close();
    } catch {
      warn("Could not export transactions.");
    }
  }
  function submit() {
    if (section === "Email") {
      if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()))
        return warn("Enter a valid email or leave email blank.");
      save({ email: email.trim() });
    } else {
      const list = items.map((t) => t.trim());
      if (
        list.some((v) => !v) ||
        new Set(list.map((v) => v.toLowerCase())).size !== list.length
      )
        return warn("Use a different name for each item.");
      if (section === "Categories") {
        try {
          save(categoryChanges(db, list, icons));
        } catch (e) {
          return warn(e.message);
        }
      } else save({ accounts: list });
    }
    close();
  }
  if (p.page === "Edit profile") return <EditProfile />;

  const dataHelp = p.page === "Data & help";
  const groups = [
    [
      "Account & privacy",
      [
        ["Email", Mail, () => open("Email")],
        ["WhatsApp", Mail, () => go("WhatsApp")],
        !demo && ["Profile photo", User, () => go("Portrait")],
        !demo && [
          "Google Drive backup",
          Upload,
          () => go("Backup", { drive: true }),
        ],
        !demo && ["Account & sync", ShieldCheck, () => go("Auth")],
        ["Privacy", LockKeyhole, () => go("Security")],
        [
          "Privacy Policy",
          ShieldCheck,
          () => go("Legal", { document: "privacy" }),
        ],
        [
          "Terms & Conditions",
          FileText,
          () => go("Legal", { document: "terms" }),
        ],
        Platform.OS === "android" &&
          !demo && [
            widgetFigures ? "Hide widget amounts" : "Show widget amounts",
            Wallet,
            toggleWidgets,
            guard || db.hidden ? "Hidden" : undefined,
          ],
      ],
    ],
    [
      "Budget",
      [
        [
          "Budget cycle",
          CalendarDays,
          () => go("Income", { edit: true }),
          db.frequency,
        ],
        [
          "Budget currency",
          Coins,
          () =>
            choose(
              "Currency · amounts won’t convert",
              currencies,
              currencies.indexOf(db.currency),
              (i) => save({ currency: currencies[i] }),
            ),
          db.currency,
        ],
        ["Categories", Folder, () => edit("Categories")],

        [
          "Smart rules",
          SlidersHorizontal,
          () => go("Rules"),
          db.suggestPercent ? db.suggestPercent + "% savings" : "Off",
        ],
      ],
    ],
  ];
  const group = groups.find(([title]) => title === p.page);
  return (
    <Shell
      title={p.page === "Budget" ? "Budget settings" : p.page || "Profile"}
      setup={!!p.page}
    >
      {dataHelp ? (
        <DataHelp onExport={() => open("Export data")} />
      ) : group ? (
        <SettingsGrid items={group[1].filter(Boolean)} />
      ) : (
        <>
          <ProfileHome />
          {demo && (
            <Action
              light
              title="Exit demo"
              press={() => {
                begin(false);
                reset("Welcome");
              }}
            />
          )}
        </>
      )}
      {!group && (
        <T
          size={14}
          c={gray}
          style={{ textAlign: "center", paddingVertical: 12 }}
        >
          Made with{" "}
          <T c="#9637c9" size={16}>
            ♥
          </T>{" "}
          by Stalon Wangechi
        </T>
      )}
      {!!section && (
        <Sheet
          key={section === "Categories" ? picking : -1}
          title={
            section === "Categories" && picking >= 0
              ? "Choose an icon"
              : section
          }
          close={
            section === "Categories" && picking >= 0
              ? () => pickIcon(-1)
              : close
          }
        >
          {section === "Email" && (
            <Field
              label="Email"
              value={email}
              set={setEmail}
              icon={Mail}
              autoCapitalize="none"
            />
          )}
          {section === "Privacy" && (
            <T>Demo changes are temporary and never sync.</T>
          )}
          {section === "Export data" && (
            <>
              <T>
                Export your profile, budget and transaction history as a JSON
                file. Keep the file private.
              </T>
              <Action title="Export JSON" press={download} />
              <Action
                light
                title="Export transactions CSV"
                press={transactions}
              />
            </>
          )}
          {section === "Categories" && picking >= 0 && (
            <IconPicker
              value={icons[picking]}
              cancel={() => pickIcon(-1)}
              select={(name) => {
                setIcons(icons.map((v, i) => (i === picking ? name : v)));
                pickIcon(-1);
              }}
            />
          )}
          {section === "Categories" && picking < 0 && (
            <>
              <T size={14} c={gray}>
                Tap an icon to change it. New categories start with a zero
                limit.
              </T>
              {items.map((v, i) => (
                <View key={i} style={s.row}>
                  <Btn
                    label={"Choose icon for " + (v || "category " + (i + 1))}
                    onPress={() => pickIcon(i)}
                    style={[
                      s.center,
                      {
                        width: 48,
                        height: 48,
                        borderRadius: 15,
                        backgroundColor: paint[i % 5],
                      },
                    ]}
                  >
                    <CategoryArt
                      name={icons[i]}
                      size={25}
                      color={ink}
                      still={still}
                    />
                  </Btn>
                  <View style={s.fill}>
                    <Field
                      label={"Category " + (i + 1)}
                      placeholder="Category name"
                      autoFocus={
                        i === items.length - 1 && i >= db.names.length - 1 && !v
                      }
                      value={v}
                      set={(value) =>
                        set(items.map((a, j) => (i === j ? value : a)))
                      }
                    />
                  </View>
                  {i >= db.names.length - 1 && (
                    <Link
                      title="Undo"
                      press={() => {
                        set(items.filter((_, j) => j !== i));
                        setIcons(icons.filter((_, j) => j !== i));
                      }}
                    />
                  )}
                </View>
              ))}
              <Link
                title="Add category"
                icon={Plus}
                press={() => {
                  set([...items, ""]);
                  setIcons([...icons, "Folder"]);
                  warn("");
                }}
              />
            </>
          )}
          {section === "Accounts" &&
            items.map((v, i) => (
              <Field
                key={i}
                icon={Wallet}
                label={"Payment method " + (i + 1)}
                value={v}
                set={(value) => set(items.map((a, j) => (i === j ? value : a)))}
              />
            ))}
          {section === "Accounts" && (
            <Link
              title="Add account"
              icon={Plus}
              press={() => set([...items, ""])}
            />
          )}
          <Notice text={error} />
          {(section !== "Categories" || picking < 0) &&
            ["Categories", "Accounts", "Email"].includes(section) && (
              <Action title="Save changes" press={submit} />
            )}
        </Sheet>
      )}
    </Shell>
  );
}
