import { palette } from "./ui";
import { AccountPicker } from "./AccountPicker";
import { QuickAdd } from "./ui";
import { Place } from "./Replay";
import { balance, major } from "./wallet";
import { Banner, Tiles, Panel as Tint } from "./Panels";

import {
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import { Hero, Panel, teal, black, Spending, BillTotal } from "./Scenes";
import { later } from "./projections";
import { Surface, Caption } from "./Surface";
import { Dashboard } from "./Finance";
import { Capture } from "./Capture";
import { Sun } from "lucide-react-native";
import { Penny } from "./Penny";
import { Balance, voice } from "./Tools";
import { ChartNoAxesColumn, EyeOff } from "lucide-react-native";
import { Sparkle } from "lucide-react-native";
import React, { useState } from "react";
import { View, TextInput, ScrollView, Keyboard } from "react-native";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  ShoppingCart,
  CalendarDays,
  Bell,
  Repeat,
  ArrowRight,
  Ellipsis,
  Pencil,
  Search,
  SlidersHorizontal,
  Tag,
  Banknote,
  MessageSquareText,
  Trash2,
  Plus,
  Coins,
  ReceiptText,
  ArrowLeftRight,
  Check,
  Wallet,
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
  useLayoutScale,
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
} from "./ui";
import {
  valid,
  overdue,
  forecast,
  guidance,
  ledger,
  monthName,
  sum,
  round,
  short,
  weekly,
  uid,
  stamp,
  days,
  shift,
  ordinal,
} from "./data";
export function Month({ suffix = "" }) {
  const { m, now, monthPicker } = useApp();
  return (
    <Btn
      label="Choose month"
      onPress={monthPicker}
      style={[s.row, { gap: 4, minHeight: 42 }]}
    >
      <H size={26}>
        {monthName(m, m.slice(0, 4) !== now.slice(0, 4))}
        {suffix}
      </H>
      <ChevronDown color={ink} />
    </Btn>
  );
}
export function Spark() {
  return <Sparkle color={lime} fill={lime} size={28} strokeWidth={1} />;
}
export function Chart({ rows }) {
  const [selected, inspect] = useState(null);
  const { L, m, money } = useApp(),
    data = weekly(rows, L.until),
    max = Math.max(...data.map((w) => w.total), 1);
  return (
    <View style={[s.panel, { backgroundColor: palette.tones[2] }]}>
      <H size={20}>Weekly spending</H>
      <View style={s.split}>
        {data.map(({ start, end, total }) => (
          <Btn
            label={"Days " + start + " to " + end + ", " + money(total)}
            selected={selected === start}
            onPress={() => inspect(start === selected ? null : start)}
            key={start}
            outer={s.fill}
            style={[
              s.center,
              { minHeight: 144, justifyContent: "flex-end", gap: 5 },
            ]}
          >
            <T size={14} b adjustsFontSizeToFit numberOfLines={1}>
              {money(total)}
            </T>
            <View
              style={{
                height: Math.max(2, (total / max) * 94),
                width: "70%",
                borderRadius: 7,
                backgroundColor: selected === start ? ink : lime,
              }}
            />
            <T c={gray} size={12}>
              {start}–{end}
            </T>
          </Btn>
        ))}
      </View>
      {selected != null &&
        rows
          .filter(
            (t) =>
              +t.day.slice(-2) >= selected && +t.day.slice(-2) < selected + 7,
          )
          .map((t) => (
            <View key={t.id} style={s.split}>
              <T style={s.fill}>{t.name}</T>
              <T b>{money(t.amount)}</T>
            </View>
          ))}
      <T size={13} c={gray}>
        Through {short(stamp(m, L.until))}
      </T>
    </View>
  );
}
function Transaction({ t, recent = false }) {
  const { db, today, money, go } = useApp();
  return (
    <Row
      icon={catIcon(t.cat, db.names.length)}
      box
      title={t.name}
      sub={
        recent
          ? t.day === today
            ? "Today"
            : short(t.day)
          : t.to
            ? "Transfer"
            : t.refund
              ? "Refund"
              : t.channel || db.names[t.cat] || "Income"
      }
      value={
        (t.to ? "↔ " : t.cat < 0 || t.refund ? "+" : "−") +
        money(Math.abs(t.amount), true)
      }
      accent={t.cat < 0 ? green : ink}
      arrow={false}
      press={() => go("Details", { id: t.id })}
    />
  );
}
function TxList({ rows, recent }) {
  return (
    <View
      style={{ backgroundColor: white, borderRadius: 20, overflow: "hidden" }}
    >
      {rows.length ? (
        rows.map((t, i) => (
          <React.Fragment key={t.id}>
            {i > 0 && <View style={s.rule} />}
            <Transaction t={t} recent={recent} />
          </React.Fragment>
        ))
      ) : (
        <T style={{ padding: 18 }}>No transactions here yet.</T>
      )}
    </View>
  );
}
function Remaining({ amount }) {
  const { money } = useApp();
  return (
    <H c={white} size={39}>
      {amount === 0
        ? "Fully used"
        : money(Math.abs(amount)) + (amount > 0 ? " left" : " over")}
    </H>
  );
}
export function Home() {
  const { L, go, money, db, today, m, now, month, save, hour } = useApp();
  const hide = db.hidden;
  const records = m === now ? L : ledger(db, now, today);
  function navigate(name) {
    month(now);
    go(name);
  }
  return (
    <Shell flush background={teal}>
      <Hero />
      <Panel style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <View style={s.split}>
          {["Budget", "Accounts", "Spending"].map((title, i) => (
            <Btn
              key={title}
              label={title}
              outer={s.fill}
              style={[
                s.center,
                {
                  paddingVertical: 12,
                  minHeight: 46,
                  backgroundColor: ["#ffb4c3", "#ffe39b", "#ddd1ff"][i],
                  borderRadius: 20,
                },
              ]}
              onPress={() => navigate(["Budget", "Wallets", "Activity"][i])}
            >
              <T b size={15} c={black}>
                {title}
              </T>
            </Btn>
          ))}
        </View>
        <Row title="Payday" icon={Wallet} press={() => navigate("Payday")} />
        <Row
          title="Forecast & simulations"
          icon={ChartNoAxesColumn}
          press={() => navigate("Projection")}
        />
        <Row
          title="Bill calendar"
          icon={CalendarDays}
          press={() => navigate("Bills")}
        />
        {!hide && (
          <View>
            <Section
              title="Recent activity"
              press={() => navigate("Activity")}
            />
            <TxList recent rows={records.rows.slice(0, 4)} />
          </View>
        )}
        <Row
          title="Penny’s world"
          icon={Sun}
          sub="Companion, check-ins and more"
          press={() => navigate("Studio")}
        />
        <Row
          title="Daily briefing"
          icon={CalendarDays}
          press={() => navigate("Briefing")}
        />
        {!hide && (
          <Row
            title={monthName(now) + " spending"}
            sub={money(records.spent) + " spent of " + money(records.budget)}
            press={() => navigate("Budget")}
          >
            <Bar value={records.budget ? records.spent / records.budget : 0} />
          </Row>
        )}
      </Panel>
    </Shell>
  );
}
export function Budget() {
  const { db, go, L, today, money, save, m, now } = useApp();
  const [mode, set] = useState(1);
  const end = m === now ? today : stamp(m, 31),
    start = later(end, -6);
  return (
    <Shell flush background={teal}>
      <View style={{ padding: 16, gap: 12 }}>
        <H c={ink} size={34}>
          Budget
        </H>
        <Chips items={["Weekly", "Monthly"]} index={mode} change={set} />
        <T c={ink}>
          {mode
            ? monthName(m, true)
            : short(start) + " – " + short(end) + " · prorated limits"}
        </T>
        {L.used.map((n, i) => {
          const v = mode
            ? n
            : sum(
                db.rows
                  .filter(
                    (t) =>
                      t.cat === i && !t.to && t.day >= start && t.day <= end,
                  )
                  .map((t) => (t.refund ? -t.amount : t.amount)),
              );
          const cap = mode
            ? L.limits[i]
            : round(
                sum(
                  Array.from({ length: 7 }, (_, j) => {
                    const k = later(start, j).slice(0, 7);
                    return (db.plans[k] || db.base)[i] / days(k);
                  }),
                ),
              );
          const Icon = catIcon(i, db.names.length),
            pct = cap > 0 ? Math.round((100 * v) / cap) : v > 0 ? null : 0;
          return (
            <Btn
              key={i}
              label={db.names[i]}
              onPress={() => go("Category", { i })}
            >
              <Panel
                color={
                  ["#ff839d", "#fffbed", "#ffcc55", "#d6c5ff", "#a3ebd4"][i % 5]
                }
                style={{ paddingVertical: 10, gap: 6 }}
              >
                <View style={s.row}>
                  <Icon size={20} color={black} />
                  <T b c={black} size={17} style={s.fill}>
                    {db.names[i]}
                  </T>
                  <T
                    b
                    c={black}
                    style={{
                      padding: 5,
                      backgroundColor: "#ffffffab",
                      borderRadius: 22,
                    }}
                  >
                    {pct === null ? "Unfunded" : pct + "%"}
                  </T>
                </View>
                <View
                  style={{
                    height: 11,
                    borderRadius: 9,
                    backgroundColor: "#00000019",
                  }}
                >
                  <View
                    style={{
                      height: 11,
                      width: Math.min(100, Math.max(0, pct ?? 100)) + "%",
                      borderRadius: 10,
                      backgroundColor: ["white", teal, "#aa600a"][i % 3],
                    }}
                  />
                </View>
                <T c={black} size={14}>
                  {money(v)} of {money(cap)}
                </T>
              </Panel>
            </Btn>
          );
        })}
        <Action
          title={db.rollFrom ? "Rollover settings · On" : "Set up rollover"}
          light
          press={() => go("Rollover")}
        />
      </View>
      <Panel>
        <Action
          title="Move money"
          icon={ArrowLeftRight}
          press={() => go("Move")}
        />
        <Row title="Recovery plan" press={() => go("Recovery")} />
        <Row title="Envelopes and calendar" press={() => go("Envelopes")} />
        <Row title="Recurring bills" press={() => go("Bills")} />
        <Row
          title="Edit monthly plan"
          press={() => go("Income", { edit: true })}
        />
      </Panel>
    </Shell>
  );
}
export function Category() {
  const {
      p: { i },
      L,
      db,
      go,
      money,
      choose,
    } = useApp(),
    rows = L.spentRows.filter((t) => t.cat === i);
  function options() {
    choose(
      "Category options",
      ["Move budget", "Edit monthly plan", "All transactions"],
      -1,
      (n) =>
        n === 0
          ? go("Move", { to: i })
          : n === 1
            ? go("Income", { edit: true })
            : go("Activity", { i }),
    );
  }
  return (
    <Shell
      title={db.names[i]}
      right={<Circle label="Options" icon={Ellipsis} press={options} />}
    >
      <View style={s.dark}>
        <View style={s.split}>
          <View style={s.fill}>
            <Remaining amount={round(L.limits[i] - L.used[i])} />
            <T c={white}>
              {money(L.used[i])} spent of {money(L.limits[i])}
            </T>
          </View>
          <Spark />
        </View>
        <Progress n={L.used[i]} total={L.limits[i]} />
      </View>
      <Chart rows={rows} />
      <View>
        <Section title="Transactions" press={() => go("Activity", { i })} />
        <TxList rows={rows.slice(0, 3)} />
      </View>
      <Action
        title="Edit limit"
        icon={Pencil}
        press={() => go("Move", { to: i })}
      />
      {i === 3 && (
        <Row
          title="Recurring bills"
          icon={CalendarDays}
          press={() => go("Bills")}
        />
      )}
    </Shell>
  );
}
export function Move() {
  const { compact } = useLayoutScale();
  const { db, p, L, money, choose, save, m, nav } = useApp(),
    [to, dest] = useState(p.to ?? 1),
    [from, source] = useState(p.to === 4 ? 1 : 4),
    [value, set] = useState("50"),
    [error, warn] = useState("");
  const names = db.names.slice(0, -1),
    next = L.limits.map((v, i) =>
      round(
        v +
          (valid(value) ? Number(value) : 0) *
            ((i === to ? 1 : 0) - (i === from ? 1 : 0)),
      ),
    );
  const available = Math.max(
    0,
    round(L.limits[from] - Math.max(0, L.used[from], L.carry[from])),
  );
  const allowed = valid(value) && to !== from && +value <= available;
  function confirm() {
    if (!valid(value) || to === from || next[from] < Math.max(0, L.used[from]))
      return warn(
        "Choose two different categories and move only unspent money.",
      );
    if (next[from] < L.carry[from])
      return warn(
        "Only this month’s allocation can move. Carried funds stay in their envelope.",
      );
    save({
      plans: { ...db.plans, [m]: next.map((v, i) => round(v - L.carry[i])) },
    });
    nav.goBack();
  }
  return (
    <Shell
      brand
      footerError={error}
      footer={
        <Action
          disabled={!allowed}
          title={valid(value) ? "Move " + money(+value) : "Move money"}
          press={confirm}
        />
      }
    >
      <H>Move budget limits</H>
      <Tint tone={2}>
        <T>Only budget limits change. Your account balances stay the same.</T>
        <T b>
          {money(available)} available from {names[from]}
        </T>
      </Tint>
      <View style={s.row}>
        {[from, to].map((x, j) => (
          <View
            key={j}
            style={[
              s.fill,
              s.center,
              {
                borderRadius: 16,
                padding: compact ? 6 : 14,
                backgroundColor: paint[j ? 0 : 1],
              },
            ]}
          >
            {React.createElement(catIcon(x), { size: 32 })}
            <T b>{names[x]}</T>
          </View>
        ))}
      </View>
      <View>
        <View style={[s.panel, compact && { padding: 3, gap: 4 }]}>
          <View style={[s.row, s.center]}>
            <H size={23}>Amount</H>
            <TextInput
              style={[
                s.input,
                {
                  flex: 0,
                  backgroundColor: lime,
                  borderRadius: 22,
                  padding: 8,
                  textAlign: "center",
                  minWidth: 85,
                  fontSize: 23,
                },
              ]}
              accessibilityLabel="Transfer amount"
              keyboardType="decimal-pad"
              value={value}
              onChangeText={set}
              selectTextOnFocus
            />
            <T b size={20}>
              {db.currency}
            </T>
          </View>
          {[from, to].map((i, j) => (
            <Field
              key={j}
              label={j ? "To" : "From"}
              icon={catIcon(i)}
              value={names[i]}
              press={() =>
                choose(j ? "Move to" : "Move from", names, i, j ? dest : source)
              }
            />
          ))}
        </View>
      </View>
      {!allowed ? (
        <T>
          Choose different categories and enter an amount within the available
          limit.
        </T>
      ) : (
        <Tint tone={3}>
          <H size={21}>New limits</H>
          {[from, to].map((i, j) => (
            <View key={j} style={s.tile}>
              <T b size={18} style={s.fill}>
                {names[i]}
              </T>
              <T c={gray} style={{ textDecorationLine: "line-through" }}>
                {money(L.limits[i])}
              </T>
              <ArrowRight size={18} color={ink} />
              <T
                b
                size={18}
                style={{ padding: 6, backgroundColor: lime, borderRadius: 15 }}
              >
                {money(next[i])}
              </T>
            </View>
          ))}
        </Tint>
      )}
    </Shell>
  );
}
export function Activity() {
  const { p, L, db, m, today, choose, money, go, demo, nav } = useApp(),
    [account, pickAccount] = useState(p.account || null),
    [sort, order] = useState(p.sort || 0),
    [type, filter] = useState(p.type || 0),
    [q, search] = useState(p.query || ""),
    [chart, showChart] = useState(false),
    [category, select] = useState(p.i ?? -1);
  const rows = (
    p.bill ? db.rows.slice().sort((a, b) => b.day.localeCompare(a.day)) : L.rows
  ).filter(
    (t) =>
      (!p.bill || t.bill === p.bill) &&
      (!account || account === t.method || account === t.to) &&
      (category === -1 || category === t.cat) &&
      (type === 0 || (type === 1 ? t.cat >= 0 : t.cat === -1)) &&
      [t.name, t.note, db.names[t.cat]]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <Shell title={p.bill ? "Payment history" : "Spending"}>
      {!p.bill && (
        <Chips
          items={["Activity", "Analytics", "Replay"]}
          index={0}
          change={(i) =>
            i &&
            nav.replace(i === 1 ? "Insights" : "Replay", {
              account,
              filters: { i: category, sort, query: q, type },
            })
          }
        />
      )}
      {!p.bill ? <Month /> : <T>All payment dates</T>}
      <AccountPicker value={account} onChange={pickAccount} />
      <Link
        title={sort ? "Largest first" : "Newest first"}
        press={() => order(1 - sort)}
      />
      <View style={s.wrap}>
        <Link
          title={chart ? "Hide weeks" : "By week"}
          press={() => showChart(!chart)}
        />

        {!demo && <Link title="Import CSV" press={() => go("ImportCSV")} />}
      </View>
      {chart && (
        <>
          <T>Tap a week to see expenses across all categories.</T>
          <Chart key={m} rows={L.spentRows} />
        </>
      )}
      <View style={s.tile}>
        <Search color={gray} />
        <TextInput
          accessibilityLabel="Search transactions"
          style={[s.input, { fontSize: 17, fontFamily: "Body" }]}
          value={q}
          onChangeText={search}
          placeholder="Search transactions"
          placeholderTextColor={gray}
        />
      </View>
      <View style={s.row}>
        <View style={s.fill}>
          <Chips
            items={["All", "Expenses", "Income"]}
            index={type}
            change={(i) => {
              filter(i);
              select(-1);
            }}
          />
        </View>
        <Circle
          icon={SlidersHorizontal}
          label="Filter category"
          press={() =>
            choose(
              "Filter by category",
              ["All categories", ...db.names.slice(0, -1)],
              category + 1,
              (i) => {
                select(i - 1);
                filter(0);
              },
            )
          }
        />
      </View>
      {(category !== -1 || q || type !== 0) && (
        <Link
          title={
            (category !== -1 ? db.names[category] + " · " : "") +
            "Clear filters"
          }
          press={() => {
            select(-1);
            search("");
            filter(0);
          }}
        />
      )}
      {!rows.length && <T>No matching entries for this month.</T>}
      {sort ? (
        <TxList rows={[...rows].sort((a, b) => b.amount - a.amount)} />
      ) : (
        [...new Set(rows.map((t) => t.day))].map((day) => {
          const dayRows = rows.filter((t) => t.day === day),
            net = sum(
              dayRows.map((t) =>
                t.to ? 0 : t.cat < 0 || t.refund ? t.amount : -t.amount,
              ),
            );
          return (
            <View key={day} style={{ backgroundColor: pale, borderRadius: 18 }}>
              <View style={[s.split, { padding: 12 }]}>
                <T b>
                  {day === today ? "Today, " : ""}
                  {short(day)}
                </T>
                {dayRows.length > 1 && (
                  <T b>
                    {net > 0 ? "+" : ""}
                    {money(net, true)}
                  </T>
                )}
              </View>
              <TxList rows={dayRows} />
            </View>
          );
        })
      )}
    </Shell>
  );
}
export function Entry() {
  const {
      db,
      p,
      m: selected,
      today,
      save,
      nav,
      choose,
      when,
      reset,
      money,
    } = useApp(),
    activeAccounts = db.accounts.filter(
      (name) =>
        !db.wallets?.find((w) => w.name === name)?.archived ||
        db.rows.some(
          (t) => t.id === p.id && (t.method === name || t.to === name),
        ),
    ),
    item = db.rows.find((t) => t.id === p.id),
    m = item?.day.slice(0, 7) || (p.useMonth ? selected : today.slice(0, 7)),
    L = ledger(db, m, today);
  const [kind, toggle] = useState(
      item?.to || p.transfer
        ? 2
        : item?.refund || p.refund
          ? 3
          : item?.cat === -1 || p.income
            ? 1
            : 0,
    ),
    [to, destination] = useState(
      item?.to ||
        activeAccounts.find((a) => a !== (p.account || activeAccounts[0])),
    ),
    income = kind === 1,
    transfer = kind === 2,
    refund = kind === 3,
    [cat, select] = useState(item && item.cat >= 0 ? item.cat : (p.cat ?? 1)),
    [name, merchant] = useState(item?.name || p.name || ""),
    [amount, set] = useState(item ? item.amount.toFixed(2) : p.amount || ""),
    [day, date] = useState(item ? +item.day.slice(-2) : L.until),
    [method, pay] = useState(
      activeAccounts.includes(item?.method)
        ? item.method
        : p.account || activeAccounts[0],
    ),
    [note, write] = useState(item?.note || p.note || ""),
    [error, warn] = useState("");
  const funds = balance(db, method);
  const available =
    funds === null
      ? "Confirm balance in Accounts"
      : "Available · " +
        money(
          major(
            funds - (db.wallets?.find((w) => w.name === method)?.held || 0),
          ),
          true,
        );
  const [quick, showQuick] = useState(false),
    [review, showReview] = useState(false);
  function submit(split = false, confirmed = false) {
    if (transfer && (!to || to === method))
      return warn("Choose two different accounts. Add accounts from Home.");
    if ((!name.trim() && !transfer) || !valid(amount))
      return warn("Enter a name and an amount greater than zero.");
    const t = {
      ...item,
      id: item?.id || uid(),
      day: stamp(m, day),
      amount: +amount,
      cat: transfer ? -2 : income ? -1 : cat,
      refund,
      to: transfer ? to : undefined,
      name: transfer ? "Transfer to " + to : name.trim(),
      method,
      note,
    };
    if (
      transfer &&
      !confirmed &&
      !item &&
      funds !== null &&
      funds - (db.wallets?.find((w) => w.name === method)?.held || 0) >=
        Math.round(+amount * 100)
    ) {
      showReview(true);
      return;
    }
    if (split === true) return nav.navigate("Split", { entry: t });
    if (
      save({ rows: [t, ...db.rows.filter((r) => r.id !== t.id)] }, !item, {
        entry: t,
        pay,
      }) === false
    )
      return;
    if (nav.canGoBack()) nav.goBack();
    else reset("Home");
  }
  const [advanced, more] = useState(!!p.capture);
  const optionsScroll = React.useRef(null);
  const what = ["expense", "income", "transfer", "refund"][kind];
  const expanded = !!item || advanced;
  return (
    <Shell
      setup
      brand
      scrollRef={advanced ? optionsScroll : undefined}
      footerError={error}
      footer={<Action title={"Save " + what} press={submit} />}
    >
      {quick && (
        <QuickAdd
          extraOnly
          close={() => showQuick(false)}
          open={(name, params) => {
            if (name === "Entry") {
              toggle(
                params?.income
                  ? 1
                  : params?.transfer
                    ? 2
                    : params?.refund
                      ? 3
                      : 0,
              );
              more(!!params?.capture);
            } else nav.replace(name, params);
          }}
        />
      )}
      {review && (
        <Sheet title="Review transfer" close={() => showReview(false)}>
          <T>
            {method} · {money(major(funds), true)} →{" "}
            {money(major(funds) - Number(amount), true)}
          </T>
          <T>
            {to} · {money(major(balance(db, to)), true)} →{" "}
            {money(major(balance(db, to)) + Number(amount), true)}
          </T>
          <T>Penny records this transfer. It does not send money.</T>
          <Action
            title="Confirm transfer"
            press={() => {
              showReview(false);
              submit(false, true);
            }}
          />
        </Sheet>
      )}
      {!item && <Link title="More actions" press={() => showQuick(true)} />}
      {!item && kind === 0 ? (
        <Print id="expense" label="Add expense" />
      ) : (
        <H>{(item ? "Edit " : "Add ") + what}</H>
      )}
      {!item?.bill && (
        <Chips
          items={["Spend", "Income", "Transfer", "Refund"]}
          index={kind}
          change={(index) => {
            toggle(index);
            warn("");
          }}
        />
      )}
      {item ? (
        <View style={[s.row, s.center, { gap: 3 }]}>
          <H size={34}>{db.currency === "USD" ? "$" : db.currency}</H>
          <TextInput
            accessibilityLabel="Amount"
            placeholder="0.00"
            placeholderTextColor={gray}
            keyboardType="decimal-pad"
            style={[
              s.input,
              {
                fontSize: Math.max(
                  16,
                  Math.min(29, 240 / Math.max(1, amount.length)),
                ),
                flex: 0,
                flexBasis: "auto",
                flexShrink: 1,
                minWidth: Math.min(190, Math.max(102, amount.length * 21)),
                maxWidth: "75%",
                textAlign: "center",
                width: Math.max(102, amount.length * 24),
              },
            ]}
            value={amount}
            onChangeText={set}
            maxLength={12}
          />
        </View>
      ) : (
        <Figure size={44}>
          {amount || "0.00"} {db.currency}
        </Figure>
      )}
      {!income && !transfer && (
        <Strip
          title={db.names[cat]}
          Icon={catIcon(cat)}
          color={0}
          on={() => choose("Category", db.names.slice(0, -1), cat, select)}
        />
      )}
      {!transfer && (
        <TextInput
          accessibilityLabel={income ? "Income source" : "Merchant"}
          style={[s.input, { flex: 0, minHeight: 44, borderBottomWidth: 1 }]}
          placeholder={income ? "Income source" : "Merchant"}
          value={name}
          onChangeText={merchant}
        />
      )}
      <Strip
        title={transfer ? "From · " + method : method}
        sub={available}
        color={2}
        on={() =>
          choose(
            "Account",
            activeAccounts,
            activeAccounts.indexOf(method),
            (i) => pay(activeAccounts[i]),
          )
        }
      />
      {transfer && (
        <>
          <Strip
            title={"To · " + (to || "Add another account")}
            color={0}
            on={() =>
              choose(
                "To account",
                activeAccounts,
                activeAccounts.indexOf(to),
                (i) => destination(activeAccounts[i]),
              )
            }
          />
          <T>
            Move the money with your bank or wallet first. Transfers between
            spendable accounts leave Safe to spend unchanged. Moving money into
            or out of an excluded account changes it. Protected savings stay the
            same.
          </T>
        </>
      )}
      {!item && (
        <>
          <Pad value={amount} set={set} />
          <View style={s.split}>
            {kind === 0 && (
              <Link title="Split expense" press={() => submit(true)} />
            )}
            <Link
              title={advanced ? "Fewer options" : "More options"}
              press={() => more(!advanced)}
            />
          </View>
        </>
      )}
      {expanded && (
        <>
          <Field
            label="Date"
            icon={CalendarDays}
            value={short(stamp(m, day))}
            press={() => when(monthName(m, true), day, date, L.until)}
          />

          <Field
            label="Note"
            icon={MessageSquareText}
            placeholder="Add a note (optional)"
            value={note}
            set={write}
          />
          {!item && (
            <Capture
              apply={(d) => {
                toggle(d.income ? 1 : 0);
                merchant(d.name);
                set(d.amount);
              }}
            />
          )}
        </>
      )}
    </Shell>
  );
}
export function Details() {
  const { p, db, go, nav, money, save, deleted } = useApp(),
    t = db.rows.find((r) => r.id === p.id);
  if (!t)
    return (
      <Shell title="Details">
        <T>Entry no longer available.</T>
      </Shell>
    );
  const [confirmDelete, confirm] = useState(false);
  const kind = t.to
      ? "transfer"
      : t.refund
        ? "refund"
        : t.cat < 0
          ? "income"
          : "expense",
    auto = t.id.startsWith("salary-"),
    edit = () =>
      auto ? go("Income", { edit: true }) : go("Entry", { id: t.id });
  return (
    <Shell title={kind[0].toUpperCase() + kind.slice(1) + " details"} setup>
      <Surface style={{ alignItems: "center", paddingVertical: 30 }}>
        <Banknote size={35} color="#F3BC51" />
        <Caption color="#CEE6D8">
          {auto ? "PLANNED INCOME" : kind.toUpperCase()}
        </Caption>
        <H size={24} c="#FFF9EE">
          {t.name}
        </H>
        <H size={38} c="#FFF9EE">
          {money(t.amount, true)}
        </H>
        <T c="#D7E8D7">{short(t.day)}</T>
      </Surface>
      <View style={{ backgroundColor: white, borderRadius: 20 }}>
        {[
          ["Category", Tag, t.to ? "Transfer" : db.names[t.cat] || "Income"],
          ["Date", CalendarDays, short(t.day)],
          ...(t.party
            ? [[t.cat === -1 ? "Sender" : "Recipient", Tag, t.party]]
            : []),
          ...(t.channel ? [["Payment type", Banknote, t.channel]] : []),
          ["Payment", Banknote, t.method || "Unspecified"],
          ["Note", MessageSquareText, t.note || "None"],
        ].map(([title, Icon, v]) => (
          <Row
            key={title}
            title={title}
            value={v}
            icon={Icon}
            press={auto || t.debtId ? null : edit}
          />
        ))}
      </View>
      {(t.mpesaAfter != null ||
        t.savingsAfter != null ||
        t.ziidiAfter != null) && (
        <Tint tone={2}>
          <T b>{t.automatic ? "Automatically recorded" : "Receipt balances"}</T>
          <T size={14}>Reported just after this transaction</T>
          {t.mpesaAfter != null && (
            <T b>M-PESA · {db.hidden ? "••••" : money(t.mpesaAfter, true)}</T>
          )}
          {t.savingsAfter != null && (
            <T b>
              {t.savingsProvider} ·{" "}
              {db.hidden ? "••••" : money(t.savingsAfter, true)}
            </T>
          )}
          {t.ziidiAfter != null && (
            <T b>Ziidi · {db.hidden ? "••••" : money(t.ziidiAfter, true)}</T>
          )}
        </Tint>
      )}
      <Link
        title="Share to WhatsApp"
        press={() => go("WhatsApp", { id: t.id })}
      />
      <Place key={t.id} t={t} />
      <Link
        title="Keep a money memory"
        press={() => go("Memories", { entry: t.id })}
      />
      {!t.debtId && (
        <Action
          title={auto ? "Edit monthly income" : "Edit " + kind}
          icon={Pencil}
          press={edit}
        />
      )}
      {!auto && <Link title="Delete" press={() => confirm(true)} />}
      {confirmDelete && (
        <Sheet title="Delete transaction?" close={() => confirm(false)}>
          <T>
            {t.name} · {money(t.amount, true)}
          </T>
          <Action
            title="Confirm deletion"
            light
            icon={Trash2}
            press={() => {
              if (
                save({ rows: db.rows.filter((r) => r.id !== t.id) }) === false
              )
                return;
              confirm(false);
              deleted(t);
              nav.goBack();
            }}
          />
        </Sheet>
      )}
    </Shell>
  );
}
export function Bills() {
  const [planOnly, limitToPlan] = useState(false);
  const [account, payFrom] = useState(0),
    [view, changeView] = useState(0);
  const { db, L, m, now, today, choose, money, save, go, p, nav } = useApp(),
    [step, next] = useState(1),
    [message, report] = useState(""),
    [interest, fee] = useState(""),
    [editing, edit] = useState(!!p.billId && (p.period > now || !!p.schedule)),
    [stopping, stop] = useState(false),
    [draft, set] = useState(() => {
      if (p.create) return newBill(m);
      if (!p.billId) return null;
      const period = p.period || m;
      if (period > now || p.schedule) {
        const scheduled = db.bills.find(
          (b) =>
            b.id === p.billId &&
            b.start <= period &&
            (!b.end || b.end > period),
        );
        return scheduled
          ? { ...scheduled, price: String(scheduled.price) }
          : null;
      }
      const b = (
        period === m
          ? L.pending
          : period < now && m === now
            ? overdue(db, now + "-01").filter((x) => x.period === period)
            : []
      ).find(
        (x) =>
          x.id === p.billId && (!p.occurrence || p.occurrence === x.occurrence),
      );
      return b ? { ...b, price: String(b.price) } : null;
    }),
    [error, warn] = useState("");
  React.useEffect(() => {
    payFrom(Math.max(0, db.accounts.indexOf(draft?.method)));
  }, [draft?.id, draft?.method]);
  const frequencies = [
    "Once",
    "Weekly",
    "Monthly",
    "Quarterly",
    "Annual",
    "Custom",
  ];
  const schedule = draft && (
    <>
      {!draft.subscription && (
        <Row
          title="Frequency"
          value={draft.frequency || "Monthly"}
          press={() =>
            choose(
              "Frequency",
              frequencies,
              frequencies.indexOf(draft.frequency || "Monthly"),
              (i) => set({ ...draft, frequency: frequencies[i] }),
            )
          }
        />
      )}
      {draft.frequency === "Custom" && (
        <Field
          number
          icon={CalendarDays}
          label="Repeat every N days"
          value={String(draft.interval || "")}
          set={(interval) => set({ ...draft, interval })}
        />
      )}
      <Row
        title="Pay from"
        value={draft.method || "Choose account"}
        press={() =>
          choose(
            "Account",
            db.accounts,
            db.accounts.indexOf(draft.method),
            (i) => set({ ...draft, method: db.accounts[i] }),
          )
        }
      />
      <Row
        icon={Bell}
        title="Bill reminders"
        value={draft.silent ? "Off" : "Use phone settings"}
        press={() => set({ ...draft, silent: !draft.silent })}
      />
      {draft.id && (
        <Row
          title="Pause tracking"
          value={draft.paused ? "Yes" : "No"}
          press={() =>
            set({
              ...draft,
              paused: !draft.paused,
              pausedFrom: !draft.paused ? m : undefined,
              skipped:
                draft.paused && draft.pausedFrom && draft.pausedFrom < m
                  ? [...(draft.skipped || []), [draft.pausedFrom, m]]
                  : draft.skipped,
            })
          }
        />
      )}
    </>
  );
  const debt = db.debts?.find((d) => d.id === draft?.debtId);
  function newBill(start) {
    return {
      name: p.name || "",
      price: p.price || "",
      day: 1,
      start,
      subscription: !!p.subscription,
      debtId: p.debtId,
    };
  }
  const close = () => {
    edit(false);
    stop(false);
    payFrom(0);
    fee("");
    if (((p.billId && draft?.id === p.billId) || p.create) && nav.canGoBack()) {
      nav.goBack();
      return;
    }
    next(1);
    set(null);
    warn("");
  };
  function commit() {
    if (
      draft.frequency === "Custom" &&
      !/^[1-9]\d{0,2}$/.test(String(draft.interval))
    )
      return warn("Enter a repeat interval of 1 to 999 days.");
    if (!draft.name.trim() || !valid(draft.price))
      return warn("Enter a bill name and amount.");
    save({
      bills: [
        ...db.bills.filter((b) => b.id !== draft.id),
        { ...draft, id: draft.id || uid(), price: +draft.price },
      ],
    });
    report(draft.name.trim() + " saved. Select the bill to record a payment.");

    close();
  }
  function paid() {
    const principalMinor = debt
      ? Math.round(Number(draft.price) * 100) -
        Math.round(Number(interest) * 100)
      : 0;
    if (
      debt &&
      (!valid(interest, true) ||
        principalMinor < 0 ||
        principalMinor > debt.balance)
    )
      return warn(
        "Enter the actual interest and fees. Principal must fit the remaining debt.",
      );
    if (
      m !== now ||
      editing ||
      !db.accounts[account] ||
      db.rows.some(
        (t) =>
          t.bill === draft.id &&
          (t.period || t.day.slice(0, 7)) ===
            (draft.occurrence || draft.period || m),
      )
    )
      return warn("Check the month, paying account and payment history.");
    if (
      save(
        {
          rows: [
            {
              name: draft.name,
              id: uid(),
              bill: draft.id,
              ...(debt ? { debtId: debt.id, principalMinor } : {}),
              period: draft.occurrence || draft.period || m,
              amount: +draft.price,
              day: stamp(m, L.until),
              cat: 3,
              method: db.accounts[account],
            },
            ...db.rows,
          ],
        },
        true,
      ) === false
    )
      return;
    report(draft.name + " marked paid.");
    close();
  }
  const payments = L.rows.filter((t) => t.bill);
  const plan = m === now ? forecast(db, today) : null;
  const filtered = planOnly && plan && view === 0;
  const pending = filtered
    ? L.pending.filter((b) => stamp(m, b.day) < plan.next.day)
    : L.pending;
  const nextBill = L.pending.find((b) => stamp(m, b.day) >= today);
  const late = L.pending.filter((b) => stamp(m, b.day) < today);
  return (
    <Shell title="Bills & subscriptions">
      <View style={[s.split, { flexWrap: "wrap" }]}>
        <Month />
        <Link
          icon={CalendarDays}
          title="Calendar"
          press={() => go("Envelopes", { calendar: true })}
        />
      </View>
      <Tint tone={0}>
        <View style={s.row}>
          <View style={s.fill}>
            <T b size={17}>
              Left to pay
            </T>
            <Figure size={35}>{money(L.due, true)}</Figure>
          </View>
          {db.showPenny !== false && <Print id="calendarCat" max={70} />}
        </View>
        <View
          style={[
            s.split,
            {
              flexWrap: "wrap",
              backgroundColor: "#fff9ed",
              borderRadius: 14,
              padding: 11,
            },
          ]}
        >
          <T b size={15}>
            {L.pending.length} unpaid
          </T>
          <T b size={15}>
            {money(sum(payments.map((t) => t.amount)))} paid
          </T>
        </View>
        {late.length > 0 && (
          <T b size={15} c={red}>
            {late.length} overdue · {money(sum(late.map((b) => b.price)))}
          </T>
        )}
        {nextBill ? (
          <T size={15}>
            Next · {nextBill.name} · {short(stamp(m, nextBill.day))}
          </T>
        ) : (
          !late.length && (
            <T size={15}>
              {payments.length
                ? "All caught up for this month."
                : "Add a bill or subscription to track its due date."}
            </T>
          )
        )}
        <Action
          title="Add bill"
          icon={Plus}
          press={() => {
            report("");
            set(newBill(m));
          }}
        />
      </Tint>
      {!!message && (
        <T accessibilityLiveRegion="polite" b>
          {message}
        </T>
      )}
      {p.billId && !draft && (
        <T>
          This payment is outside the selected month or already paid. Check the
          schedule and payment history.
        </T>
      )}
      <Chips
        items={["Upcoming", "Paid", "All"]}
        index={view}
        change={changeView}
      />
      {view === 0 && plan && (
        <Link
          title={
            filtered
              ? "Show full month"
              : plan.flexible
                ? "Only in this plan"
                : "Only before payday"
          }
          press={() => limitToPlan(!planOnly)}
        />
      )}
      {filtered && (
        <T size={14}>
          Showing {pending.length} unpaid this month before{" "}
          {short(plan.next.day)}. Monthly totals above stay the same.
        </T>
      )}
      {view !== 1 && (
        <>
          {m === now && overdue(db, now + "-01").length > 0 && (
            <H size={19}>Past months · excluded from total</H>
          )}
          {m === now &&
            overdue(db, now + "-01").map((b) => (
              <Row
                key={b.id + (b.occurrence || b.period)}
                title={b.name}
                sub={"Overdue · " + short(b.date) + " " + b.date.slice(0, 4)}
                value={money(b.price)}
                press={() => set({ ...b, price: String(b.price) })}
              />
            ))}
          {!!pending.length && (
            <T size={14} c={gray}>
              Bills and subscriptions reduce Safe to spend on their due date.
              Mark paid to record the expense once.
            </T>
          )}
          {pending.map((b) => (
            <Row
              key={b.id + (b.occurrence || "")}
              icon={billIcon(b)}
              title={b.name}
              sub={
                (stamp(m, b.day) < today
                  ? "Overdue · "
                  : stamp(m, b.day) === today
                    ? "Today · "
                    : "Due ") + short(stamp(m, b.day))
              }
              box
              value={money(b.price, true)}
              press={() => set({ ...b, price: String(b.price) })}
            />
          ))}
        </>
      )}
      {view !== 0 && (
        <>
          {!payments.length && <T>No payments recorded for this month.</T>}
          {!!payments.length && (
            <Section
              title={"Paid in " + monthName(m)}
              press={() => go("Activity", { i: 3 })}
            />
          )}
          {payments.map((t) => (
            <Transaction key={t.id} t={t} />
          ))}
        </>
      )}
      <H size={20}>Schedules and reminders</H>
      {db.bills.some((b) => !b.end || b.end > m) && (
        <Row
          title="Manage schedules"
          sub="Edit, pause or resume"
          press={() => {
            const bills = db.bills.filter((b) => !b.end || b.end > m);
            choose(
              "Schedules",
              bills.map((b) => b.name + (b.paused ? " · Paused" : "")),
              -1,
              (i) => {
                edit(true);
                set({ ...bills[i], price: String(bills[i].price) });
              },
            );
          }}
        />
      )}
      <Row
        icon={Repeat}
        title="Subscriptions"
        sub="Manage renewals"
        press={() => go("Subscriptions")}
      />
      <Row
        icon={Bell}
        title="Bill reminders"
        sub={db.remind ? "Phone alerts on" : "Phone alerts off"}
        press={() => go("Preferences", { reminders: true })}
      />
      {draft && !draft.id && (
        <Sheet key={step} title={"Add bill · " + step + " of 3"} close={close}>
          {step === 1 && (
            <>
              <H size={21}>What do you pay for?</H>
              <Chips
                items={["Bill", "Subscription"]}
                index={draft.subscription ? 1 : 0}
                change={(i) =>
                  set({
                    ...draft,
                    subscription: i === 1,
                    frequency: i === 1 ? "Monthly" : draft.frequency,
                  })
                }
              />
              <T>
                {draft.subscription
                  ? "A subscription renews each month, like a streaming plan. It counts once in Bills and also appears in Subscriptions."
                  : "A bill can be a single payment or repeat on a schedule. Saving it schedules the amount without sending money."}
              </T>
              <Field
                label={draft.subscription ? "Subscription name" : "Bill name"}
                placeholder={
                  draft.subscription
                    ? "For example, music plan"
                    : "For example, rent"
                }
                icon={ReceiptText}
                value={draft.name}
                set={(name) => set({ ...draft, name })}
              />
              <Field
                number
                label="Amount per payment"
                icon={Coins}
                value={draft.price}
                set={(price) => set({ ...draft, price })}
              />
              <Notice text={error} />
              <Action
                title="Choose due date"
                press={() => {
                  if (!draft.name.trim() || !valid(draft.price))
                    return warn("Enter a name and an amount above zero.");
                  warn("");
                  set({ ...draft, name: draft.name.trim() });
                  next(2);
                }}
              />
            </>
          )}
          {step === 2 && (
            <>
              <H size={21}>When is it due?</H>
              <T>Starts in {monthName(m, true)}. Choose the first due date.</T>
              <Calendar
                m={m}
                selected={draft.day}
                choose={(day) => set({ ...draft, day })}
              />
              {schedule}
              <Action title="Review bill" press={() => next(3)} />
            </>
          )}
          {step === 3 && (
            <>
              <H size={21}>{draft.name}</H>
              <Row
                title={draft.subscription ? "Subscription" : "Bill"}
                value={money(+draft.price)}
              />
              <Row
                title="Frequency"
                value={
                  draft.frequency === "Custom"
                    ? "Every " + draft.interval + " days"
                    : draft.frequency || "Monthly"
                }
              />
              <Row
                title="First due date"
                value={short(stamp(m, draft.day)) + " " + m.slice(0, 4)}
              />
              <T>
                Saving schedules the bill. Record a payment only after you pay
                it.
              </T>
              <T>
                Phone reminders are {db.remind && !draft.silent ? "on" : "off"}.
                You can change them after saving.
              </T>
              <Notice text={error} />
              <Action title="Save bill" press={commit} />
            </>
          )}
          {step > 1 && <Link title="Back" press={() => next(step - 1)} />}
        </Sheet>
      )}
      {draft?.id && (
        <Sheet title={editing ? "Edit schedule" : draft.name} close={close}>
          {editing ? (
            <>
              <T>
                Changes apply to the recurring schedule. Recorded payments stay
                in your history.
              </T>
              <Chips
                items={["Bill", "Subscription"]}
                index={draft.subscription ? 1 : 0}
                change={(i) =>
                  set({
                    ...draft,
                    subscription: i === 1,
                    frequency: i === 1 ? "Monthly" : draft.frequency,
                  })
                }
              />
              <Field
                icon={ReceiptText}
                label="Bill name"
                value={draft.name}
                set={(name) => set({ ...draft, name })}
              />
              <Field
                icon={Coins}
                number
                label="Amount"
                value={draft.price}
                set={(price) => set({ ...draft, price })}
              />
              {schedule}
              <View style={s.panel}>
                <Calendar
                  m={m}
                  selected={draft.day}
                  choose={(day) => set({ ...draft, day })}
                />
              </View>
              <Notice text={error} />
              {!draft.period && <Action title="Save bill" press={commit} />}
              {stopping ? (
                <>
                  <T>
                    Stop this schedule from {monthName(m, true)}? Recorded
                    payments will stay in your history.
                  </T>
                  <Action
                    title="Confirm stop"
                    press={() => {
                      save({
                        bills: db.bills.map((b) =>
                          b.id === draft.id ? { ...b, end: m } : b,
                        ),
                      });
                      close();
                    }}
                  />
                  <Link title="Keep schedule" press={() => stop(false)} />
                </>
              ) : (
                <Link title="Stop recurring" press={() => stop(true)} />
              )}
            </>
          ) : (
            <>
              <H>
                {money(+draft.price)} ·{" "}
                {short(stamp(draft.period || m, draft.day))}
              </H>
              {!draft.period && (
                <Link
                  title="Edit schedule"
                  press={() => {
                    const original = db.bills.find((b) => b.id === draft.id);
                    set({ ...original, price: String(original.price) });
                    edit(true);
                  }}
                />
              )}
              {db.rows.some((t) => t.bill === draft.id) && (
                <Link
                  title="Payment history"
                  press={() => {
                    set(null);
                    go("Activity", { bill: draft.id });
                  }}
                />
              )}
              {m === now ? (
                <>
                  <T>
                    Record a payment you’ve already made. Penny won’t send
                    money.
                  </T>
                  {debt && (
                    <>
                      <T>
                        {debt.name} · {money(major(debt.balance))} outstanding.
                        Only principal reduces this balance.
                      </T>
                      <Field
                        number
                        label="Interest and fees (enter 0 if none)"
                        icon={Coins}
                        value={interest}
                        set={fee}
                      />
                    </>
                  )}
                  <T b>Pay from</T>
                  {db.accounts.map((a, i) => (
                    <Row
                      key={a}
                      title={a}
                      sub={
                        balance(db, a) === null
                          ? "Balance unconfirmed"
                          : "Balance · " + money(major(balance(db, a)), true)
                      }
                      icon={account === i ? Check : Wallet}
                      arrow={false}
                      press={() => payFrom(i)}
                    />
                  ))}
                  <Action
                    dark
                    title="Mark paid today"
                    disabled={
                      m !== now || !valid(draft.price) || !draft.name.trim()
                    }
                    press={paid}
                  />
                  <Notice text={error} />
                </>
              ) : (
                <T>Select the current month to record payments.</T>
              )}
            </>
          )}
        </Sheet>
      )}
    </Shell>
  );
}
