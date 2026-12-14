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
  ArrowRight,
  Ellipsis,
  Pencil,
  Search,
  SlidersHorizontal,
  Store,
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
  asDate,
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
    <View style={s.panel}>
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
              : db.names[t.cat] || "Income"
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
  const f = forecast(db, today),
    tip = guidance(db, today, f);
  const [open, expand] = useState(false);
  const hide = db.hidden;
  const visible = (n) => (hide ? "••••" : money(n, true));
  const label =
    f?.free < 0 ? "Shortfall before payday" : "Available until payday";
  const current = m === now;
  const records = current ? L : ledger(db, now, today);
  const navigate = (name) => {
    month(now);
    go(name);
  };
  return (
    <Shell top tab={0}>
      <View style={{ alignItems: "center", gap: 3 }}>
        {db.showPenny !== false && (
          <Penny
            personality={db.personality}
            look={db.look}
            onLongPress={() => navigate("Studio")}
            size={152}
            mood={
              (hour < 6 || hour >= 22) && tip.mood !== "concerned"
                ? "resting"
                : tip.mood
            }
            still={db.still}
            onPress={() => navigate("Companion")}
          />
        )}
        {f ? (
          <>
            <Btn
              label="Explain available balance"
              outer={{ width: "100%" }}
              onPress={() => expand(!open)}
              style={{ alignItems: "center", gap: 2 }}
            >
              <View style={[s.row, { gap: 5 }]}>
                <T size={15} c={gray}>
                  {label}
                </T>
                <ChevronDown color={gray} size={16} />
              </View>
              <Balance value={visible(f.free)} negative={f.free < 0} />
            </Btn>
            <Btn
              label="Payday forecast"
              onPress={() => navigate("Forecast")}
              style={[s.row, { minHeight: 44, gap: 7 }]}
            >
              <CalendarDays size={17} color={ink} />
              <T b size={15} style={{ flexShrink: 1, textAlign: "center" }}>
                {f.count} {f.count === 1 ? "day" : "days"} to{" "}
                {short(f.next.day)} · {visible(f.perDay)}/day
              </T>
              <ChevronRight color={ink} size={16} />
            </Btn>
          </>
        ) : (
          <>
            <H size={26}>Confirm your payday</H>
            <T style={{ textAlign: "center", marginBottom: 12 }}>
              I need a pay schedule and your current balance to calculate what’s
              available.
            </T>
            <Action
              title="Confirm details"
              press={() => {
                month(now);
                go("Income", { edit: true });
              }}
            />
          </>
        )}
      </View>
      {open && f && !hide && (
        <View style={s.panel}>
          {[
            ["Spendable balances", f.balances],
            ["Unpaid before payday", -f.due],
            ["Protected savings", -f.protected],
            ["Available", f.free],
          ].map(([title, v]) => (
            <View style={s.split} key={title}>
              <T>{title}</T>
              <T b>{visible(v)}</T>
            </View>
          ))}
          <T size={14} c={gray}>
            I divide positive funds by {f.count} days, including today. Expected
            pay stays out until you record it.
          </T>
        </View>
      )}
      {f && !hide && !open && (
        <Btn
          label="Penny’s suggestion"
          onPress={() => navigate("Companion")}
          style={[
            s.row,
            {
              backgroundColor: "#ffffff22",
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 12,
            },
          ]}
        >
          <View style={s.fill}>
            <T style={{ lineHeight: 23 }}>{voice(db, tip.text)}</T>
          </View>
          <ChevronRight size={19} color={ink} />
        </Btn>
      )}
      <View style={s.split}>
        <Link title="Penny’s world" press={() => navigate("Studio")} />
        <Link title="Time machine" press={() => navigate("Timeline")} />
      </View>
      <View style={[s.row, { gap: 8 }]}>
        {[
          ["Accounts", Wallet, "Wallets"],
          ["Bills", CalendarDays, "Bills"],
          ["Forecast", ChartNoAxesColumn, "Forecast"],
        ].map(([title, Icon, page]) => (
          <Btn
            key={page}
            label={title}
            outer={s.fill}
            onPress={() => navigate(page)}
            style={[
              s.center,
              {
                backgroundColor: white,
                borderRadius: 19,
                gap: 6,
                minHeight: 76,
              },
            ]}
          >
            <Icon size={22} color={ink} />
            <T size={14} b>
              {title}
            </T>
          </Btn>
        ))}
      </View>
      {hide ? (
        <Action title="Show balances" press={() => save({ hidden: false })} />
      ) : (
        <>
          {f && (
            <View style={{ gap: 1 }}>
              <Btn
                onPress={() => navigate("Wallets")}
                style={[s.split, { paddingHorizontal: 5, minHeight: 46 }]}
              >
                <T c={gray} style={s.fill}>
                  Spendable accounts
                </T>
                <T b>{money(f.balances, true)}</T>
              </Btn>
              {f.bills.length > 0 && (
                <Btn
                  onPress={() => navigate("Bills")}
                  style={[s.split, { paddingHorizontal: 5, minHeight: 46 }]}
                >
                  <T c={gray} style={s.fill}>
                    {f.bills.length} unpaid{" "}
                    {f.bills.length === 1 ? "bill" : "bills"} before payday
                  </T>
                  <T b>{money(-f.due, true)}</T>
                </Btn>
              )}
              {f.protected > 0 && (
                <Btn
                  onPress={() => navigate("Wallets")}
                  style={[s.split, { paddingHorizontal: 5, minHeight: 46 }]}
                >
                  <T c={gray} style={s.fill}>
                    Protected savings
                  </T>
                  <T b>{money(-f.protected, true)}</T>
                </Btn>
              )}
            </View>
          )}
          <Row
            title="Daily briefing"
            icon={Sun}
            press={() => navigate("Briefing")}
          />
          <View>
            <Section
              title="Recent activity"
              press={() => navigate("Activity")}
            />
            <TxList recent rows={records.rows.slice(0, 4)} />
          </View>
          <Row
            title={monthName(now) + " spending"}
            sub={money(records.spent) + " spent of " + money(records.budget)}
            value={
              money(Math.abs(records.remaining)) +
              (records.remaining < 0 ? " over" : " left")
            }
            press={() => navigate("Budget")}
          >
            <View style={{ marginTop: 9 }}>
              <Bar value={records.spent / records.budget} />
            </View>
          </Row>
          <Row
            title="Hide Home amounts"
            icon={EyeOff}
            press={() => save({ hidden: true })}
          />
        </>
      )}
    </Shell>
  );
}
function Categories() {
  const { db, L, go, money } = useApp();
  return (
    <View style={{ gap: 8 }}>
      {L.used.map((n, i) => {
        const limit = L.limits[i],
          left = round(limit - n),
          Icon = catIcon(i, db.names.length);
        return (
          <Btn
            key={i}
            label={db.names[i]}
            onPress={() => go("Category", { i })}
            style={[s.tile, { paddingHorizontal: 12, gap: 9 }]}
          >
            <View style={s.box}>
              <Icon color={ink} size={25} />
            </View>
            <View style={[s.fill, { gap: 5 }]}>
              <View style={s.split}>
                <T b size={17} style={{ flexShrink: 1 }}>
                  {db.names[i]}
                </T>
                <T size={14}>
                  {money(n)} / {money(limit)}
                </T>
              </View>
              <Bar value={n / limit} />
              <T size={13} c={left < 0 ? red : gray}>
                {left === 0
                  ? "Fully used"
                  : money(Math.abs(left)) +
                    (left > 0 ? " left" : " over budget")}
              </T>
            </View>
            <ChevronRight size={17} color={ink} />
          </Btn>
        );
      })}
    </View>
  );
}
export function Budget() {
  const { go, L, money, db } = useApp();
  return (
    <Shell top tab={1}>
      <Month suffix=" Budget" />
      <Row
        title="Envelopes and calendar"
        icon={CalendarDays}
        press={() => go("Envelopes")}
      />
      <View
        style={[
          s.split,
          {
            padding: 20,
            borderRadius: 20,
            backgroundColor: lime,
            overflow: "hidden",
          },
        ]}
      >
        <H size={24} style={s.fill}>
          {money(L.remaining)} left of {money(L.budget)}
        </H>
        {db.showPenny !== false && (
          <Penny
            personality={db.personality}
            size={94}
            mood={L.remaining < 0 ? "concerned" : "calm"}
            still={db.still}
          />
        )}
      </View>
      <Categories />
      <Action
        icon={ArrowLeftRight}
        title="Move budget"
        press={() => go("Move")}
      />
      <Row
        icon={CalendarDays}
        title="Recurring bills"
        press={() => go("Bills")}
      />
      <Row
        icon={Pencil}
        title="Edit monthly plan"
        press={() => go("Income", { edit: true })}
      />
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
      tab={1}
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
      title="Move budget"
      tab={1}
      footer={<Action dark title="Confirm move" press={confirm} />}
    >
      <View>
        <View style={s.panel}>
          <View style={[s.row, s.center]}>
            <H size={23}>Move</H>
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
                  fontSize: 28,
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
      <Notice text={error} />
    </Shell>
  );
}
export function Activity() {
  const { p, L, db, today, choose, money, go } = useApp(),
    [type, filter] = useState(0),
    [q, search] = useState(""),
    [category, select] = useState(p.i ?? -1);
  const rows = L.rows.filter(
    (t) =>
      (category === -1 || category === t.cat) &&
      (type === 0 || (type === 1 ? t.cat >= 0 : t.cat === -1)) &&
      [t.name, t.note, db.names[t.cat]]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <Shell top tab={0}>
      <View style={s.split}>
        <H>Activity</H>
        <Link title="Import CSV" press={() => go("ImportCSV")} />
      </View>
      <Month />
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
      {category !== -1 && <T b>{db.names[category]}</T>}
      {!rows.length && <T>No matching entries for this month.</T>}
      {[...new Set(rows.map((t) => t.day))].map((day) => {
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
              <T b>
                {net > 0 ? "+" : ""}
                {money(net, true)}
              </T>
            </View>
            <TxList rows={dayRows} />
          </View>
        );
      })}
    </Shell>
  );
}
export function Entry() {
  const { db, p, m, L, save, nav, choose, when, reset } = useApp(),
    item = db.rows.find((t) => t.id === p.id);
  const [kind, toggle] = useState(
      item?.to ? 2 : item?.refund ? 3 : item?.cat === -1 || p.income ? 1 : 0,
    ),
    [part, splitAmount] = useState(""),
    [second, splitCategory] = useState(4),
    [to, destination] = useState(item?.to || db.accounts[1]),
    income = kind === 1,
    transfer = kind === 2,
    refund = kind === 3,
    [cat, select] = useState(item && item.cat >= 0 ? item.cat : 1),
    [name, merchant] = useState(item?.name || p.name || ""),
    [amount, set] = useState(item ? item.amount.toFixed(2) : p.amount || ""),
    [day, date] = useState(item ? +item.day.slice(-2) : L.until),
    [method, pay] = useState(
      db.accounts.includes(item?.method) ? item.method : db.accounts[0],
    ),
    [note, write] = useState(item?.note || p.note || ""),
    [error, warn] = useState("");
  function submit() {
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
    if (!item && kind === 0 && part) {
      if (!valid(part) || +part >= +amount || second === cat)
        return warn(
          "Choose a different category and an amount below the total.",
        );
      const extra = {
        ...t,
        id: uid(),
        cat: second,
        amount: +part,
        splitId: t.id,
      };
      save({
        rows: [
          { ...t, amount: round(t.amount - extra.amount), splitId: t.id },
          extra,
          ...db.rows,
        ],
      });
      return nav.replace("Details", { id: t.id });
    }
    save({ rows: [t, ...db.rows.filter((r) => r.id !== t.id)] });
    if (item) nav.goBack();
    else nav.replace("Details", { id: t.id });
  }
  const what = ["expense", "income", "transfer", "refund"][kind];
  return (
    <Shell
      title={(item ? "Edit " : "Add ") + what}
      setup
      footer={<Action title={"Save " + what} press={submit} />}
    >
      {db.showPenny !== false && (
        <Penny
          personality={db.personality}
          look={db.look}
          size={92}
          mood={amount ? "curious" : "idle"}
          still={db.still}
        />
      )}
      {!item?.bill && (
        <Chips
          dark
          items={["Spend", "Income", "Move", "Refund"]}
          index={kind}
          change={toggle}
        />
      )}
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
              fontSize: Math.min(46, 290 / Math.max(1, amount.length)),
              flex: 0,
              minWidth: 130,
              maxWidth: "75%",
              textAlign: "center",
              width: Math.max(130, amount.length * 31),
            },
          ]}
          value={amount}
          onChangeText={set}
          maxLength={12}
        />
      </View>
      <View style={{ gap: 7 }}>
        {transfer ? (
          <Field
            label="To account"
            icon={Wallet}
            value={to || "Add another account"}
            press={() =>
              choose("To account", db.accounts, db.accounts.indexOf(to), (i) =>
                destination(db.accounts[i]),
              )
            }
          />
        ) : (
          <Field
            label={income ? "Source" : "Merchant"}
            icon={Store}
            value={name}
            set={merchant}
            placeholder={income ? "Client payment" : "Fresh Market"}
          />
        )}
        {!income && !transfer && (
          <Field
            label="Category"
            icon={Tag}
            value={db.names[cat]}
            press={() => choose("Category", db.names.slice(0, -1), cat, select)}
          />
        )}
        {!item && kind === 0 && (
          <>
            <Field
              icon={Coins}
              number
              label="Split amount (optional)"
              value={part}
              set={splitAmount}
            />
            {!!part && (
              <>
                <Field
                  icon={Tag}
                  label="Second category"
                  value={db.names[second]}
                  press={() =>
                    choose(
                      "Second category",
                      db.names.slice(0, -1),
                      second,
                      splitCategory,
                    )
                  }
                />
                <T>
                  Two entries will be saved. Edit or delete each separately.
                </T>
              </>
            )}
          </>
        )}
        <Field
          label="Date"
          icon={CalendarDays}
          value={short(stamp(m, day))}
          press={() => when(monthName(m, true), day, date, L.until)}
        />
        <Field
          label={transfer ? "From account" : "Account"}
          icon={Banknote}
          value={method}
          press={() =>
            choose(
              "Payment method",
              db.accounts,
              db.accounts.indexOf(method),
              (i) => pay(db.accounts[i]),
            )
          }
        />
        <Field
          label="Note"
          icon={MessageSquareText}
          placeholder="Add a note (optional)"
          value={note}
          set={write}
        />
      </View>
      <Notice text={error} />
      {!item && (
        <Capture
          apply={(d) => {
            toggle(d.income ? 1 : 0);
            merchant(d.name);
            set(d.amount);
            splitAmount("");
          }}
        />
      )}
    </Shell>
  );
}
export function Details() {
  const { p, db, go, L, nav, money, save, deleted } = useApp(),
    t = L.rows.find((r) => r.id === p.id);
  if (!t)
    return (
      <Shell title="Details">
        <T>Entry no longer available.</T>
      </Shell>
    );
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
      <View style={s.dark}>
        <View style={s.split}>
          <View style={s.fill}>
            <H size={26} c={white}>
              {t.name}
            </H>
            <T c={white}>{auto ? "Planned income" : "Receipt"}</T>
            <H size={38} c={white}>
              {money(t.amount, true)}
            </H>
          </View>
          <Spark />
        </View>
        <View
          style={{
            borderTopWidth: 1,
            borderStyle: "dashed",
            borderColor: white,
          }}
        />
        <View style={{ flexDirection: "row", alignSelf: "flex-end", gap: 3 }}>
          {Array.from({ length: 24 }, (_, i) => (
            <View
              key={i}
              style={{
                width: i % 4 === 0 ? 3 : 1,
                height: 22,
                backgroundColor: white,
              }}
            />
          ))}
        </View>
      </View>
      <View style={{ backgroundColor: white, borderRadius: 20 }}>
        {[
          ["Category", Tag, t.to ? "Transfer" : db.names[t.cat] || "Income"],
          ["Date", CalendarDays, short(t.day)],
          ["Payment", Banknote, t.method || "Unspecified"],
          ["Note", MessageSquareText, t.note || "None"],
        ].map(([title, Icon, v]) => (
          <Row
            key={title}
            title={title}
            value={v}
            icon={Icon}
            press={auto ? null : edit}
          />
        ))}
      </View>
      <Link
        title="Keep a money memory"
        press={() => go("Memories", { entry: t.id })}
      />
      <Action
        title={auto ? "Edit monthly income" : "Edit " + kind}
        icon={Pencil}
        press={edit}
      />
      {!auto && (
        <Action
          title="Delete"
          light
          icon={Trash2}
          press={() => {
            deleted(t);
            save({ rows: db.rows.filter((r) => r.id !== t.id) });
            nav.goBack();
          }}
        />
      )}
    </Shell>
  );
}
export function Bills() {
  const [account, payFrom] = useState(0);
  const { db, L, m, now, month, monthPicker, money, save, when, go } = useApp(),
    [draft, set] = useState(null),
    [error, warn] = useState("");
  const close = () => {
    set(null);
    warn("");
  };
  function commit() {
    if (!draft.name.trim() || !valid(draft.price))
      return warn("Enter a bill name and amount.");
    save({
      bills: [
        ...db.bills.filter((b) => b.id !== draft.id),
        { ...draft, id: draft.id || uid(), price: +draft.price },
      ],
    });
    close();
  }
  function paid() {
    save({
      rows: [
        {
          name: draft.name,
          id: uid(),
          bill: draft.id,
          period: draft.period || m,
          amount: +draft.price,
          day: stamp(m, L.until),
          cat: 3,
          method: db.accounts[account],
        },
        ...db.rows,
      ],
    });
    close();
  }
  return (
    <Shell top tab={1}>
      <View style={s.split}>
        <H style={s.fill}>Recurring bills</H>
      </View>
      <View style={s.panel}>
        <View style={s.split}>
          <Circle
            icon={ChevronLeft}
            label="Previous month"
            press={() => month(shift(m, -1))}
          />
          <Month />
          {m < now ? (
            <Circle
              icon={ChevronRight}
              label="Next month"
              press={() => month(shift(m, 1))}
            />
          ) : (
            <View style={{ width: 46 }} />
          )}
        </View>
        <Calendar
          m={m}
          marked={L.pending.map((b) => Math.min(days(m), b.day))}
        />
      </View>
      {m === now &&
        overdue(db, now + "-01").map((b) => (
          <Row
            key={b.id + b.period}
            title={b.name}
            sub={"Overdue · " + short(b.date) + " " + b.date.slice(0, 4)}
            value={money(b.price)}
            press={() => set({ ...b, price: String(b.price) })}
          />
        ))}
      <Section title={"Next bills · " + money(L.due)} />
      <T c={gray}>
        Annual estimate ·{" "}
        {money(
          sum(
            db.bills
              .filter((b) => b.start <= m && (!b.end || b.end > m))
              .map((b) => b.price * 12),
          ),
        )}{" "}
        at current rates
      </T>
      {!L.pending.length && <T>No unpaid bills for this month.</T>}
      {L.pending.map((b) => (
        <Row
          key={b.id}
          icon={billIcon(b)}
          title={b.name}
          sub={
            (b.day < L.until ? "Overdue · " : "Due ") + short(stamp(m, b.day))
          }
          box
          value={money(b.price, true)}
          press={() => set({ ...b, price: String(b.price) })}
        />
      ))}
      <Action
        title="Add bill"
        icon={Plus}
        press={() => set({ name: "", price: "", day: 1, start: m })}
      />
      {L.rows.some((t) => t.bill) && (
        <Section
          title="Paid this month"
          press={() => go("Activity", { i: 3 })}
        />
      )}
      {L.rows
        .filter((t) => t.bill)
        .map((t) => (
          <Transaction key={t.id} t={t} />
        ))}
      {draft && (
        <Sheet
          title={draft.id ? "Recurring bill" : "Add monthly bill"}
          close={close}
        >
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
          <T b>Due on the {ordinal(draft.day)} of each month</T>
          <View style={s.panel}>
            <Calendar
              m={m}
              selected={draft.day}
              choose={(day) => set({ ...draft, day })}
            />
          </View>
          <Notice text={error} />
          {!draft.period && <Action title="Save bill" press={commit} />}
          {draft.id && (
            <>
              <T b>Pay from</T>
              {db.accounts.map((a, i) => (
                <Row
                  key={a}
                  title={a}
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
              {!draft.period && (
                <Link
                  title="Stop recurring from this month"
                  press={() => {
                    save({
                      bills: db.bills.map((b) =>
                        b.id === draft.id ? { ...b, end: m } : b,
                      ),
                    });
                    close();
                  }}
                />
              )}
            </>
          )}
        </Sheet>
      )}
    </Shell>
  );
}
