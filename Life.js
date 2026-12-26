import { Figure } from "./Paper";
import { Image, useWindowDimensions } from "react-native";
import {
  ReceiptText,
  Repeat2,
  ChevronRight,
  ChevronDown,
} from "lucide-react-native";
import { asDate, occurrences } from "./data";
import { palette } from "./ui";
import { Banner } from "./Panels";
import { skies } from "./skies";
import React, { useState } from "react";
import { View, ScrollView, Share } from "react-native";
import {
  Coins,
  Heart,
  MessageCircle,
  CalendarDays,
  Clock,
  Gift,
  Sun,
  BookOpen,
  ShoppingBag,
  ArrowUpRight,
  User,
} from "lucide-react-native";
import {
  Shell,
  T,
  H,
  Action,
  Btn,
  Link,
  Row,
  Field,
  Section,
  Notice,
  Chips,
  s,
  gray,
  ink,
  red,
  pale,
  white,
  useApp,
} from "./ui";
import { Penny, Habitat } from "./Penny";
import { Select } from "./Setup";
import {
  forecast,
  short,
  valid,
  uid,
  round,
  monthName,
  shift,
  days,
  stamp,
  sum,
} from "./data";
import { cents, major } from "./wallet";
import { later, outlook, recap, parseEntry } from "./projections";
export function Studio() {
  const { db, today, save, go, month, now, dark, hour } = useApp();
  const [line, set] = useState(""),
    draft = parseEntry(line);
  const journal = db.journal || [],
    moods = ["Calm", "Unsure", "Stressed"];
  const [note, write] = useState(""),
    [mood, choose] = useState(0);
  return (
    <Shell setup title="Penny’s world">
      <Habitat db={db} dark={dark} hour={hour}>
        <Penny
          onPress={() => go("Companion")}
          personality={db.personality}
          size={154}
          mood={
            line
              ? "curious"
              : mood === 2
                ? "encouraging"
                : mood === 1
                  ? "thinking"
                  : "happy"
          }
          look={db.look}
          still={db.still}
        />
      </Habitat>
      <T>
        {db.buddy || "Penny"} ·{" "}
        {db.personality === "Playful"
          ? "Tap me for a little leap!"
          : db.personality === "Direct"
            ? "Tap for a nod."
            : "Tap me to say hello."}
      </T>
      <T c={gray} size={14}>
        {journal.length
          ? journal.length + " check-in days · Your garden is growing."
          : "Each check-in day adds a flower to your garden, up to eight."}
      </T>
      <Row
        icon={Sun}
        title="Financial weather"
        sub="Payday ritual, Save instead and recovery"
        press={() => go("Coach")}
      />
      <Row
        icon={CalendarDays}
        title="Daily briefing"
        press={() => go("Briefing")}
      />
      <Row
        icon={BookOpen}
        title="Weekly reflection"
        sub={db.challenge ? "View your challenge" : "Try a seven-day challenge"}
        press={() => go("Reflection")}
      />
      <Row icon={Heart} title="Money memories" press={() => go("Memories")} />
      <Row icon={Sun} title="Customise Penny" press={() => go("Closet")} />
      <Row
        icon={Clock}
        title="Financial time machine"
        sub="Explore your next year"
        press={() => go("Timeline")}
      />
      <Row
        icon={Gift}
        title="Wish list"
        press={() => go("Wishes")}
        value={String(db.wishes?.length || 0)}
      />
      <Row icon={BookOpen} title="Penny Wrapped" press={() => go("Wrapped")} />
      <Row
        icon={MessageCircle}
        title="Talk to Penny"
        press={() => go("Companion")}
      />
      <Section title="Quick entry" />
      <Field
        label="Spent or received"
        icon={Coins}
        value={line}
        set={set}
        placeholder="Spent 25 on lunch"
      />
      <Action
        title={draft ? "Review " + draft.name : "Review entry"}
        disabled={!draft}
        press={() => {
          month(now);
          go("Entry", draft);
        }}
      />
      <Section title="How does money feel today?" />
      <Chips items={moods} index={mood} change={choose} />
      <T c={gray}>
        {
          [
            "What worked well today?",
            "What would help you feel more prepared?",
            "Let’s start small. Check your next bill first.",
          ][mood]
        }
      </T>
      <Field label="Reflection" icon={Heart} value={note} set={write} />
      <T size={13} c={gray}>
        Reflections are included in budget backups. They stay out of AI
        requests.
      </T>
      <Action
        title="Save check-in"
        press={() => {
          save({
            woods: true,
            journal: [
              { date: today, mood: moods[mood], note },
              ...journal.filter((j) => j.date !== today),
            ],
          });
          write("");
        }}
      />
      {journal.map((j) => (
        <Row
          key={j.date}
          title={short(j.date) + " · " + j.mood}
          sub={j.note || "Checked in"}
        />
      ))}
      {!!journal.length && (
        <Link
          title="Remove latest check-in"
          press={() => save({ journal: journal.slice(1) })}
        />
      )}
    </Shell>
  );
}
export function Closet() {
  const { db, save, dark, hour } = useApp();
  return (
    <Shell setup title="Customise Penny">
      <Habitat db={db} dark={dark} hour={hour}>
        <Penny
          personality={db.personality}
          size={165}
          look={db.look}
          still={db.still}
        />
      </Habitat>
      <Select
        label="Landscape"
        value={db.habitat || "Garden"}
        items={[
          "Garden",
          "Coast",
          "Alpine",
          ...(db.woods || db.journal?.length ? ["Firefly woods"] : []),
          ...(db.grove || db.memories?.length ? ["Cherry grove"] : []),
        ]}
        set={(habitat) => save({ habitat })}
      />
      <T c={gray}>
        A check-in unlocks Firefly woods. Keeping a money memory unlocks Cherry
        grove.
      </T>
      <Select
        label="Accessory"
        value={db.look || "Classic"}
        items={["Classic", "Glasses", "Bow", "Crown"]}
        set={(look) => save({ look })}
      />
      <Select
        label="Daylight palette"
        value={db.sky || "Automatic"}
        items={["Automatic", ...Object.keys(skies)]}
        set={(sky) => save({ sky })}
      />
      <Select
        label="Night palette"
        value={db.night || "Midnight"}
        items={["Midnight", "Aurora"]}
        set={(night) => save({ night })}
      />
      <T c={gray}>
        Automatic follows the time of day. Choose Dark in Preferences to use the
        night palette.
      </T>
      <Field
        label="Companion nickname"
        icon={User}
        value={db.buddy || ""}
        set={(buddy) => save({ buddy })}
        placeholder="Penny"
        maxLength={18}
      />
    </Shell>
  );
}
export function Timeline() {
  const { db, today, money, save, go } = useApp(),
    f = forecast(db, today);
  const [range, pick] = useState(1),
    [index, select] = useState(0),
    [daily, rate] = useState(String(f?.perDay || 0)),
    [price, buy] = useState("0"),
    [change, adjust] = useState("0");
  const horizons = [7, 30, 180, 365],
    n = horizons[range];
  const ok =
    valid(daily, true) &&
    valid(price, true) &&
    valid(change.replace(/^-/, ""), true);
  const rows = React.useMemo(
    () => (ok ? outlook(db, today, n, +daily, +price, +change) : []),
    [db, today, n, daily, price, change, ok],
  );
  const point = rows[index],
    low = rows.find((r) => r.scenario < 0),
    saved = db.scenarios || [];
  const scale = Math.max(1, ...rows.map((r) => Math.abs(r.scenario)));
  return (
    <Shell setup title="Financial time machine">
      <Banner
        title="Compare your future balance"
        hint="Tap a date to see the effect of your changes. Your budget stays unchanged."
        tone={2}
        art="calendarCat"
      />
      {!f ? (
        <Action
          title="Confirm payday"
          press={() => go("Income", { edit: true })}
        />
      ) : (
        <>
          <Chips
            items={["7 days", "30 days", "6 mo", "1 year"]}
            index={range}
            change={(i) => {
              pick(i);
              select(0);
            }}
          />
          {point ? (
            <View
              style={[
                s.panel,
                {
                  backgroundColor: palette.tones[3],
                  borderRadius: 20,
                  padding: 14,
                },
              ]}
            >
              <T>
                {short(point.date)}, {point.date.slice(0, 4)} · estimated close
              </T>
              <H size={34} c={point.scenario < 0 ? red : ink}>
                {money(point.scenario, true)}
              </H>
              <T c={gray}>Without changes · {money(point.baseline, true)}</T>
              <ScrollView key={range} horizontal>
                <View style={{ flexDirection: "row" }}>
                  {rows.map((r, i) => (
                    <Btn
                      key={i}
                      label={short(r.date) + " " + money(r.scenario)}
                      onPress={() => select(i)}
                      style={{
                        width: 44,
                        alignItems: "center",
                        justifyContent: "flex-end",
                        height: 109,
                        backgroundColor: index === i ? pale : white,
                        borderRadius: 12,
                        gap: 6,
                      }}
                    >
                      <View
                        style={{
                          width: 12,
                          borderRadius: 6,
                          height: Math.max(
                            3,
                            (74 * Math.abs(r.scenario)) / scale,
                          ),
                          backgroundColor: r.scenario < 0 ? red : ink,
                        }}
                      />
                      <T size={12}>{r.date.slice(5).replace("-", "/")}</T>
                    </Btn>
                  ))}
                </View>
              </ScrollView>
              {point.items.map((e, i) => (
                <View key={i} style={s.split}>
                  <T>{e.label}</T>
                  <T b>{money(e.value)}</T>
                </View>
              ))}
              <T c={low ? red : gray}>
                {low
                  ? "First projected shortfall · " + short(low.date)
                  : "No shortfall in this estimate."}
              </T>
            </View>
          ) : (
            <Notice text="Check the amounts. Only the monthly change may be negative." />
          )}
          <Field
            label="Daily spending excluding bills"
            number
            icon={Coins}
            value={daily}
            set={rate}
          />
          <Field
            label="Purchase today"
            number
            icon={ShoppingBag}
            value={price}
            set={buy}
          />
          <Field
            label="Monthly change from next month"
            icon={CalendarDays}
            value={change}
            set={adjust}
          />
          <T c={gray}>
            Starts with spendable funds less protected savings and earlier
            unpaid bills. Includes scheduled pay and bills on their dates.
            Future savings and unscheduled income are excluded. Swipe the chart
            and tap a day.
          </T>
          <Action
            title="Save scenario"
            disabled={!ok}
            press={() =>
              save({
                scenarios: [
                  { id: uid(), daily, price, change, range },
                  ...saved,
                ],
              })
            }
          />
          {saved.map((x) => (
            <View key={x.id}>
              <Row
                title={money(+x.price) + " today · " + money(+x.daily) + "/day"}
                sub={money(+x.change) + " monthly change"}
                press={() => {
                  rate(x.daily);
                  buy(x.price);
                  adjust(x.change);
                  pick(x.range);
                  select(0);
                }}
              />
              <Link
                title="Remove scenario"
                press={() =>
                  save({ scenarios: saved.filter((v) => v.id !== x.id) })
                }
              />
            </View>
          ))}
        </>
      )}
    </Shell>
  );
}
export function Wishes() {
  const { db, today, save, money, go } = useApp(),
    list = db.wishes || [];
  const [name, set] = useState(""),
    [price, cost] = useState(""),
    [delay, wait] = useState(1);
  return (
    <Shell setup title="Wish list">
      <Field icon={Gift} label="Something you want" value={name} set={set} />
      <Field icon={Coins} label="Price" number value={price} set={cost} />
      <Chips
        items={["Tomorrow", "2 days", "30 days"]}
        index={delay}
        change={wait}
      />
      <Action
        title="Save for later"
        disabled={!name.trim() || !valid(price)}
        press={() => {
          save({
            wishes: [
              {
                id: uid(),
                name: name.trim(),
                price: cents(+price),
                date: later(today, [1, 2, 30][delay]),
              },
              ...list,
            ],
          });
          set("");
          cost("");
        }}
      />
      {list.map((w) => {
        const amount = major(w.price),
          f = forecast(db, today, amount);
        return (
          <View key={w.id} style={s.panel}>
            <H size={21}>
              {w.name} · {money(amount)}
            </H>
            <T>
              {today >= w.date ? "Ready to review" : "Revisit " + short(w.date)}
            </T>
            {f && (
              <T c={f.free < 0 ? red : gray}>
                {money(f.free)} left after buying · {money(f.perDay)} per day
              </T>
            )}
            <Link
              title="Save instead"
              press={() => go("Coach", { price: String(amount), wish: w.id })}
            />
            <Link
              title="Make a savings goal"
              press={() =>
                go("GoalForm", { name: w.name, amount: String(amount) })
              }
            />
            <Link
              title="Remove wish"
              press={() => save({ wishes: list.filter((v) => v.id !== w.id) })}
            />
          </View>
        );
      })}
    </Shell>
  );
}
export function Wrapped() {
  const { db, today, now, money } = useApp(),
    [period, pick] = useState(1);
  const start = [later(today, -6), now + "-01", today.slice(0, 4) + "-01-01"][
      period
    ],
    r = recap(db, start, today);
  return (
    <Shell title="Penny Wrapped" setup>
      <Chips items={["7 days", "Month", "Year"]} index={period} change={pick} />
      <Penny size={138} mood="happy" look={db.look} still={db.still} />
      <H>{r.count} entries</H>
      <T>
        {short(start)} – {short(today)} · Transfers excluded
      </T>
      {[
        ["Income received", r.income],
        ["Net spending", r.spent],
        ["Goal contributions", r.saved],
      ].map(([title, v]) => (
        <Row key={title} title={title} value={money(v, true)} />
      ))}
      <Section title="Top merchants" />
      {r.merchants.slice(0, 5).map(([title, v]) => (
        <Row key={title} title={title} value={money(v)} />
      ))}
      <Section title="Highest spending days" />
      {r.days.slice(0, 5).map(([date, v]) => (
        <Row key={date} title={short(date)} value={money(v)} />
      ))}
      <Action
        title="Share without amounts"
        press={() =>
          Share.share({
            message:
              "My Penny recap · " +
              short(start) +
              " – " +
              short(today) +
              " · " +
              r.count +
              " entries recorded.",
          }).catch(() => {})
        }
      />
    </Shell>
  );
}

export function Briefing() {
  const { today, db, money, go, now, month } = useApp(),
    f = forecast(db, today);
  const { width, fontScale } = useWindowDimensions(),
    narrow = width / fontScale < 345;
  const [hours, set] = useState(""),
    [price, cost] = useState(""),
    [expanded, expand] = useState(false),
    [details, toggle] = useState(false);
  const week = recap(db, later(today, -6), today),
    day = recap(db, today, today);
  const recurring = db.bills
    .filter((b) => b.frequency !== "Once")
    .map((b) => {
      const payments = Array.from(
        { length: 12 },
        (_, i) => occurrences(b, shift(now, i)).length,
      );
      return {
        ...b,
        current: round(payments[0] * b.price),
        annual: round(sum(payments) * b.price),
      };
    })
    .filter((b) => b.annual > 0);
  const total = sum(recurring.map((b) => b.current));
  const navigate = (name) => {
    month(now);
    go(name);
  };
  const show = (v, full = false) => (db.hidden ? "••••" : money(v, full));
  const hold = !!f?.reviewHold,
    gap = f?.free < 0;
  const card = (tone, padding = 14) => ({
    backgroundColor: palette.tones[tone],
    padding,
    borderRadius: 21,
    gap: 8,
  });
  const Chevron = expanded ? ChevronDown : ChevronRight;
  const minutes =
    valid(hours) && valid(price) ? Math.round((60 * +price) / +hours) : null;
  return (
    <Shell title="Daily briefing" setup>
      <View>
        <View style={s.row}>
          <H size={30} style={{ flexShrink: 1 }}>
            {asDate(today).toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </H>
          <Sun size={36} color={ink} fill="#ffcf46" />
        </View>
        <T>
          {db.personality === "Direct"
            ? "Your numbers today"
            : "Let’s check the money weather."}
        </T>
      </View>
      <View style={card(0, 16)}>
        <View style={s.row}>
          <View style={s.fill}>
            <T b size={19}>
              {!f || hold
                ? "Spending balance"
                : gap
                  ? "Cash shortfall"
                  : "Safe to spend"}
            </T>
            {f ? (
              <Figure size={34}>
                {show(hold ? f.balances : Math.abs(f.free), true)}
              </Figure>
            ) : (
              <T>Confirm your balance to see your daily guide.</T>
            )}
          </View>
          {db.showPenny !== false && (
            <Image
              source={require("./assets/briefing.png")}
              resizeMode="contain"
              style={{ width: narrow ? 74 : 96, height: narrow ? 74 : 96 }}
            />
          )}
        </View>
        {f &&
          !db.hidden &&
          (hold ? (
            <>
              <T b size={21}>
                Check your savings
              </T>
              <T>
                Penny reserved {money(f.reviewHold)} from this balance. Is it in
                a separate account?
              </T>
              <View
                style={[
                  s.split,
                  {
                    flexWrap: "wrap",
                    borderTopWidth: 1,
                    borderColor: ink,
                    paddingTop: 10,
                    marginTop: 5,
                  },
                ]}
              >
                <T b>Reserve gap</T>
                <T b size={19}>
                  {money(-f.free, true)}
                </T>
              </View>
            </>
          ) : gap ? (
            <T>
              Payments due and reserves exceed your spending balance. Review the
              breakdown before spending.
            </T>
          ) : (
            <>
              <T b size={19}>
                {money(f.perDay, true)} a day · {f.count}{" "}
                {f.count === 1 ? "day" : "days"}
              </T>
              <T>
                {f.perDay < week.spent / 7
                  ? "Your recent daily average is above your guide."
                  : "Your recent spending is within your daily guide."}
              </T>
            </>
          ))}
        <Action
          title={
            !f
              ? "Review accounts →"
              : hold && !db.hidden
                ? "Review savings →"
                : "See the breakdown →"
          }
          press={() => navigate(f ? "Safe" : "Wallets")}
        />
      </View>
      <H size={23}>Spending</H>
      <View style={{ flexDirection: narrow ? "column" : "row", gap: 10 }}>
        {[
          [ReceiptText, "Today", day.spent, "Activity"],
          [CalendarDays, "Last 7 days", week.spent, "Week"],
        ].map(([Icon, title, amount, route], i) => (
          <Btn
            key={title}
            outer={narrow ? undefined : s.fill}
            label={title + ", " + show(amount)}
            onPress={() => navigate(route)}
            style={[card(i ? 3 : 2, 12), s.row, { flexGrow: 1 }]}
          >
            <Icon size={27} color={ink} />
            <View style={s.fill}>
              <T b size={15}>
                {title}
              </T>
              <Figure size={23}>{show(amount)}</Figure>
            </View>
          </Btn>
        ))}
      </View>
      <Btn
        label="Recurring costs"
        expanded={expanded}
        onPress={() => expand(!expanded)}
        style={[card(4), s.row]}
      >
        <Repeat2 size={30} color={ink} />
        <View
          style={[
            s.fill,
            { borderLeftWidth: 1, borderColor: ink, paddingLeft: 12 },
          ]}
        >
          <T b size={18}>
            Recurring costs
          </T>
          <T>{show(total)} this month</T>
        </View>
        <Chevron size={22} color={ink} />
      </Btn>
      {expanded && (
        <>
          <T b>
            {show(sum(recurring.map((b) => b.annual)))} over 12 months from{" "}
            {monthName(now, true)}
          </T>
          {recurring.map((b) => (
            <Row
              key={b.id}
              title={b.name}
              sub={b.frequency || "Monthly"}
              value={show(b.current)}
              press={() => navigate("Bills")}
            />
          ))}
          <Link
            title="Review bills and subscriptions"
            press={() => navigate("Bills")}
          />
        </>
      )}
      <View style={s.row}>
        <Clock size={28} color={ink} />
        <View style={s.fill}>
          <H size={22}>Is it worth my time?</H>
          <T size={14}>See how many hours a purchase costs.</T>
        </View>
      </View>
      <View style={{ flexDirection: narrow ? "column" : "row", gap: 10 }}>
        {[
          ["Hourly pay after tax", hours, set],
          ["Purchase price", price, cost],
        ].map(([label, value, change]) => (
          <View key={label} style={narrow ? undefined : s.fill}>
            <Field
              label={label}
              number
              value={value}
              set={change}
              placeholder={db.currency}
              style={{ paddingHorizontal: 10, borderColor: ink, flexGrow: 1 }}
            />
          </View>
        ))}
      </View>
      {minutes !== null ? (
        <View style={card(2)}>
          <T b size={19}>
            {minutes === 0
              ? "Less than a minute"
              : [
                  minutes >= 60 ? Math.floor(minutes / 60) + " hr" : "",
                  minutes % 60 ? (minutes % 60) + " min" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}{" "}
            of work
          </T>
        </View>
      ) : (
        !!hours &&
        !!price && <T>Enter positive amounts with up to two decimal places.</T>
      )}
      <Row
        title="Payday review"
        press={() => toggle(!details)}
        icon={CalendarDays}
        arrow={false}
      >
        <T b>{details ? "−" : "+"}</T>
      </Row>
      {details && (
        <>
          <Action
            title="Review income entry"
            press={() => {
              month(now);
              go("Entry", { income: true, name: db.source || "Salary" });
            }}
          />
          <Link
            title="Review spending limits"
            press={() => navigate("Budget")}
          />
          <Link title="Review goals" press={() => navigate("Goals")} />
        </>
      )}
    </Shell>
  );
}
