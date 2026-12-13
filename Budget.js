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
  Art,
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
  const { L, m, money } = useApp(),
    data = weekly(rows, L.until),
    max = Math.max(...data.map((w) => w.total), 1);
  return (
    <View style={s.panel}>
      <H size={20}>Weekly spending</H>
      <View style={s.split}>
        {data.map(({ start, end, total }) => (
          <View
            key={start}
            style={[s.fill, s.center, { justifyContent: "flex-end", gap: 5 }]}
          >
            <T size={14} b adjustsFontSizeToFit numberOfLines={1}>
              {money(total)}
            </T>
            <View
              style={{
                height: Math.max(2, (total / max) * 94),
                width: "70%",
                borderRadius: 7,
                backgroundColor: lime,
              }}
            />
            <T c={gray} size={12}>
              {start}–{end}
            </T>
          </View>
        ))}
      </View>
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
      title={recent ? db.names[t.cat] : t.name}
      sub={
        recent
          ? t.day === today
            ? "Today"
            : short(t.day)
          : db.names[t.cat] || "Income"
      }
      value={(t.cat < 0 ? "+" : "−") + money(t.amount, true)}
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
  const { L, go, money } = useApp();
  return (
    <Shell top tab={0}>
      <View>
        <View style={[s.split, { alignItems: "flex-start" }]}>
          <Month />
          <Art id="home" h={116} style={{ width: "52%" }} />
        </View>
        <View style={s.dark}>
          <View style={s.split}>
            <T c={white} size={20} b>
              {L.remaining < 0
                ? "Over budget"
                : L.remaining === 0
                  ? "Fully used"
                  : "Left to spend"}
            </T>
            <Spark />
          </View>
          <H size={54} c={white} style={{ marginTop: -12 }}>
            {money(Math.abs(L.remaining))}
          </H>
          <T c={white} size={18}>
            {money(L.spent)} spent of {money(L.budget)}
          </T>
          <Progress n={L.spent} total={L.budget} />
          <Btn
            onPress={() => go("Bills")}
            style={[
              s.split,
              { paddingTop: 8, borderTopWidth: 1, borderColor: gray },
            ]}
          >
            <View style={s.fill}>
              <T c={white} size={14}>
                {money(L.due)} in unpaid bills
              </T>
              <T c={lime} b size={17}>
                {money(round(L.remaining - L.due))} after bills
              </T>
            </View>
            <ChevronRight color={white} size={19} />
          </Btn>
        </View>
      </View>
      <Action title="Add expense" icon={PlusCircle} press={() => go("Entry")} />
      <View>
        <Section title="Recent expenses" press={() => go("Activity")} />
        <TxList recent rows={L.spentRows.slice(0, 4)} />
      </View>
      <Row
        icon={CalendarDays}
        title="Recurring bills"
        value={money(L.due)}
        press={() => go("Bills")}
      />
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
  const { go } = useApp();
  return (
    <Shell top tab={1}>
      <Month suffix=" Budget" />
      <View
        style={[
          s.split,
          {
            paddingLeft: 20,
            borderRadius: 20,
            backgroundColor: lime,
            overflow: "hidden",
          },
        ]}
      >
        <H size={24} style={s.fill}>
          Stay on track this month!
        </H>
        <Art id="plan" h={105} style={{ width: 144 }} />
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
          {i === 1 ? <Art id="bag" h={85} style={{ width: 82 }} /> : <Spark />}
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
    if (!valid(value) || to === from || next[from] < L.used[from])
      return warn(
        "Choose two different categories and move only unspent money.",
      );
    save({ plans: { ...db.plans, [m]: next } });
    nav.goBack();
  }
  return (
    <Shell
      title="Move budget"
      tab={1}
      footer={<Action dark title="Confirm move" press={confirm} />}
    >
      <View>
        <Art id="move" h={183} />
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
  const { p, L, db, today, choose, money } = useApp(),
    [type, filter] = useState(0),
    [q, search] = useState(""),
    [category, select] = useState(p.i ?? -1);
  const rows = L.rows.filter(
    (t) =>
      (category === -1 || category === t.cat) &&
      (type === 0 || (type === 1 ? t.cat >= 0 : t.cat < 0)) &&
      [t.name, t.note, db.names[t.cat]]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <Shell top tab={0}>
      <H>Activity</H>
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
          net = sum(dayRows.map((t) => (t.cat < 0 ? t.amount : -t.amount)));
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
  const [income, toggle] = useState(item?.cat === -1),
    [cat, select] = useState(item && item.cat >= 0 ? item.cat : 1),
    [name, merchant] = useState(item?.name || ""),
    [amount, set] = useState(item ? item.amount.toFixed(2) : ""),
    [day, date] = useState(item ? +item.day.slice(-2) : L.until),
    [method, pay] = useState(item?.method || db.accounts[0]),
    [note, write] = useState(item?.note || ""),
    [error, warn] = useState("");
  function submit() {
    if (!name.trim() || !valid(amount))
      return warn("Enter a name and an amount greater than zero.");
    const t = {
      ...item,
      id: item?.id || uid(),
      day: stamp(m, day),
      amount: +amount,
      cat: income ? -1 : cat,
      name: name.trim(),
      method,
      note,
    };
    save({ rows: [t, ...db.rows.filter((r) => r.id !== t.id)] });
    if (item) nav.goBack();
    else nav.replace("Details", { id: t.id });
  }
  const what = income ? "income" : "expense";
  return (
    <Shell
      title={(item ? "Edit " : "Add ") + what}
      setup
      footer={<Action title={"Save " + what} press={submit} />}
    >
      <Art id="entry" h={118} />
      {!item?.bill && (
        <Chips
          dark
          items={["Expense", "Income"]}
          index={+income}
          change={(i) => toggle(!!i)}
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
              fontSize: 49,
              flex: 0,
              minWidth: 106,
              maxWidth: "75%",
              textAlign: "center",
              width: Math.max(106, amount.length * 25),
            },
          ]}
          value={amount}
          onChangeText={set}
          maxLength={12}
        />
      </View>
      <View style={{ gap: 7 }}>
        <Field
          label={income ? "Source" : "Merchant"}
          icon={Store}
          value={name}
          set={merchant}
          placeholder={income ? "Client payment" : "Fresh Market"}
        />
        {!income && (
          <Field
            label="Category"
            icon={Tag}
            value={db.names[cat]}
            press={() => choose("Category", db.names.slice(0, -1), cat, select)}
          />
        )}
        <Field
          label="Date"
          icon={CalendarDays}
          value={short(stamp(m, day))}
          press={() => when(monthName(m, true), day, date, L.until)}
        />
        <Field
          label="Payment"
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
  const kind = t.cat < 0 ? "income" : "expense",
    auto = t.id === "salary",
    edit = () =>
      auto ? go("Income", { edit: true }) : go("Entry", { id: t.id });
  return (
    <Shell
      title={kind === "income" ? "Income details" : "Expense details"}
      setup
    >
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
          {t.cat === 1 ? (
            <Art id="receipt" h={126} style={{ width: 100 }} />
          ) : (
            <Spark />
          )}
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
          ["Category", Tag, db.names[t.cat] || "Income"],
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
          amount: +draft.price,
          day: stamp(m, L.until),
          cat: 3,
          method: db.accounts[0],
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
        <Art id="bill" h={93} style={{ width: "38%" }} />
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
      <Section title={"Next bills · " + money(L.due)} />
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
          <Action title="Save bill" press={commit} />
          {draft.id && (
            <>
              <Action
                dark
                title="Mark paid today"
                disabled={
                  m !== now || !valid(draft.price) || !draft.name.trim()
                }
                press={paid}
              />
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
            </>
          )}
        </Sheet>
      )}
    </Shell>
  );
}
