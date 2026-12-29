import { SubscriptionSuggestions } from "./Envelopes";
import { Panel, Banner } from "./Panels";
import { useIsFocused } from "@react-navigation/native";
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  TextInput,
  Pressable,
  Switch,
  Animated,
  Platform,
} from "react-native";
import {
  Bell,
  Check,
  Square,
  SquareCheck,
  CalendarDays,
  Repeat,
} from "lucide-react-native";
import Svg, { Polyline } from "react-native-svg";
import {
  T,
  H,
  Shell,
  s,
  Action,
  Link,
  Row,
  Field,
  Chips,
  useApp,
  useLayoutScale,
  useMotionOff,
  catIcon,
  billIcon,
} from "./ui";
import { colors as c, Figure, Strip, Print } from "./Paper";
import {
  week,
  cashWeek,
  weeklyFunding,
  splitCash,
  subscriptions,
  divide,
  nextWeekday,
  limitEvents,
} from "./depthLogic";
import {
  forecast,
  shift,
  ledger,
  short,
  stamp,
  asDate,
  uid,
  saved,
  valid,
  monthName,
} from "./data";
import { later } from "./projections";
import { major, cents } from "./wallet";
import { permit } from "./reminder";
const add = (xs) => xs.reduce((a, b) => a + b, 0);
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
function useTween(target) {
  const off = useMotionOff(),
    value = useRef(new Animated.Value(off ? target : 0)).current;
  useEffect(() => {
    if (off) {
      value.setValue(target);
      return;
    }
    const a = Animated.timing(value, {
      toValue: target,
      duration: 320,
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [target, off, value]);
  return value;
}
export function FloatingPenny({ children, paused = false }) {
  const focused = useIsFocused(),
    off = useMotionOff() || paused,
    y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!focused || off) {
      y.setValue(0);
      return;
    }
    const motion = Animated.loop(
      Animated.sequence(
        [-3, 0].map((toValue) =>
          Animated.timing(y, {
            toValue,
            duration: 1750,
            useNativeDriver: Platform.OS !== "web",
            isInteraction: false,
          }),
        ),
      ),
    );
    motion.start();
    return () => motion.stop();
  }, [focused, off, y]);
  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      {children}
    </Animated.View>
  );
}
export function Reveal({ children }) {
  const t = useTween(1);
  return (
    <Animated.View
      style={{
        opacity: t,
        transform: [
          {
            translateY: t.interpolate({
              inputRange: [0, 1],
              outputRange: [9, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
function Track({ ratio, vertical }) {
  const t = useTween(Math.min(1, Math.max(0, ratio || 0)));
  return (
    <View
      style={{
        backgroundColor: vertical ? "transparent" : "#d6bfff",
        borderRadius: 9,
        height: vertical ? 94 : 13,
        justifyContent: "flex-end",
      }}
    >
      <Animated.View
        style={{
          backgroundColor: c[6],
          borderRadius: 9,
          height: "100%",
          [vertical ? "height" : "width"]: t.interpolate({
            inputRange: [0, 1],
            outputRange: ["0%", "100%"],
          }),
        }}
      />
    </View>
  );
}
function Slider({ value, set, max, label }) {
  const [w, width] = useState(1);
  const move = (e) =>
    set(
      Math.max(
        1,
        Math.min(
          max,
          Math.round(
            ((e.nativeEvent.locationX ?? e.nativeEvent.offsetX ?? 0) / w) * max,
          ),
        ),
      ),
    );
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      accessibilityValue={{ now: value, min: 1, max }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        set(
          Math.max(
            1,
            Math.min(
              max,
              value + (e.nativeEvent.actionName === "increment" ? 1 : -1),
            ),
          ),
        )
      }
      onLayout={(e) => width(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={move}
      onResponderMove={move}
      style={{ height: 44, justifyContent: "center", marginHorizontal: 12 }}
    >
      <View pointerEvents="none">
        <Track ratio={value / max} />
        <View
          style={{
            position: "absolute",
            top: -6,
            left: Math.min(1, value / max) * w - 13,
            width: 26,
            height: 26,
            borderRadius: 14,
            backgroundColor: c[0],
            borderWidth: 2,
          }}
        />
      </View>
    </View>
  );
}
function Lines({ values, set, spent }) {
  const { compact } = useLayoutScale();
  const { db, money } = useApp();
  return values.map((v, i) => (
    <Strip
      key={i}
      title={db.names[i]}
      sub={spent ? money(major(spent[i] || 0), true) + " spent" : undefined}
      Icon={catIcon(i, db.names.length)}
      color={[0, 1, 2, 3, 4][i % 5]}
    >
      <TextInput
        accessibilityLabel={db.names[i] + " amount"}
        value={v}
        selectTextOnFocus
        keyboardType="decimal-pad"
        onChangeText={(x) => set(values.map((n, j) => (i === j ? x : n)))}
        style={{
          backgroundColor: "white",
          borderRadius: 10,
          paddingHorizontal: 8,
          paddingVertical: compact ? 4 : 8,
          width: "38%",
          fontFamily: "Title",
          fontSize: 17,
        }}
      />
    </Strip>
  ));
}
export function Pace() {
  const { compact } = useLayoutScale();
  const { today, db, money, go } = useApp(),
    f = forecast(db, today),
    a = week(db, later(today, -6)),
    plan = db.weekPlan;
  if (db.hidden || !f) return <Link title="My week" press={() => go("Week")} />;
  const guide = cents(f.perDay),
    curve = a.daily.map((_, i) => add(a.daily.slice(0, i + 1))),
    peak = Math.max(1, ...curve, guide * 7),
    points = curve
      .map((v, i) => [i * 24 + 24, 64 - (Math.max(0, v) / peak) * 58].join(","))
      .join(" ");
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => go("Week")}
      style={s.split}
    >
      <Reveal>
        <Svg
          width={compact ? 113 : 143}
          height={compact ? 51 : 63}
          viewBox="0 0 172 68"
        >
          <Polyline
            points={"0,64 168," + (64 - ((guide * 7) / peak) * 58)}
            stroke="#ba93ee"
            strokeWidth={3}
            strokeDasharray="5 4"
            fill="none"
          />
          <Polyline
            points={"0,64 " + points}
            stroke={c[6]}
            strokeWidth={3}
            fill="none"
          />
        </Svg>
      </Reveal>
      <View style={s.fill}>
        <T
          b
          style={{
            backgroundColor: c[0],
            padding: 4,
            borderRadius: 10,
            textAlign: "center",
          }}
        >
          {a.total <= guide * 7 ? "On track" : "Above guide"}
        </T>
        <T size={13}>7 days vs daily guide</T>
        <T b>See my week ›</T>
      </View>
    </Pressable>
  );
}
function Week() {
  const { today, db, money, go } = useApp(),
    a = week(db, later(today, -6)),
    high = Math.max(...a.daily, 0),
    p = db.weekPlan,
    active = p && today >= p.start && today <= later(p.start, 6);
  const [day, pick] = useState(null);
  return (
    <Shell brand>
      <Print id="myweek" label="My week" max={242} />
      <T b>Spent · Last 7 days</T>
      <Figure>{money(major(a.total))}</Figure>
      <View style={s.row}>
        {a.daily.map((n, i) => (
          <Pressable key={i} style={s.fill} onPress={() => pick(i)}>
            <Track vertical ratio={n / high} />
            <T b style={{ textAlign: "center" }}>
              {days[asDate(a.dates[i]).getDay()][0]}
            </T>
          </Pressable>
        ))}
      </View>
      <T b>
        {day !== null
          ? short(a.dates[day]) + " · " + money(major(a.daily[day]))
          : high
            ? days[asDate(a.dates[a.daily.indexOf(high)]).getDay()] +
              " was your biggest day."
            : "No net spending yet."}
      </T>
      {active && (
        <Strip
          title={"Plan through " + short(later(p.start, 6))}
          value={
            money(major(add(p.amounts) - week(db, p.start).total)) + " left"
          }
        />
      )}
      <H size={22}>Category highlights</H>
      {a.categories.map((n, i) =>
        n || (active && p.amounts[i]) ? (
          <Row
            key={i}
            icon={catIcon(i)}
            title={db.names[i]}
            value={money(major(n))}
            sub={active ? "Plan " + money(major(p.amounts[i] || 0)) : undefined}
            press={() => go("Category", { i })}
          />
        ) : null,
      )}
      <Action
        style={{ backgroundColor: c[0] }}
        title={active ? "Edit weekly plan" : "Plan next week"}
        press={() => go("WeeklyPlan")}
      />
    </Shell>
  );
}
function FlexibleWeek({ cash }) {
  const { money, save, nav, db } = useApp();
  const [values, set] = useState(() =>
    db.names.slice(0, -1).map((_, i) => String(major(cash.amounts[i] || 0))),
  );
  const amounts = values.map((v) => (valid(v, true) ? cents(+v) : 0));
  const { unused, unassigned } = weeklyFunding(
    cash,
    amounts,
    cash.active ? db.weekPlan.savingMinor : 0,
  );
  const invalid = values.some((v) => v !== "" && !valid(v, true));
  const distribute = (n) =>
    set(splitCash(cash, n).map((v) => String(major(v))));
  return (
    <Shell
      title="Plan my week"
      footerError={
        invalid
          ? "Enter positive amounts or zero."
          : unassigned < 0
            ? money(major(-unassigned), true) +
              " still needs funding. Saving a target does not add cash."
            : ""
      }
      footer={
        <Action
          title="Save weekly plan"
          disabled={invalid}
          press={() => {
            save({
              weekPlan: {
                ...db.weekPlan,
                start: cash.start,
                amounts,
                savingMinor: cash.active ? db.weekPlan?.savingMinor : undefined,
              },
            });
            nav.goBack();
          }}
        />
      }
    >
      <Panel tone={2}>
        <T b>
          {short(cash.start)} – {short(later(cash.start, 6))} · {cash.daysLeft}{" "}
          {cash.daysLeft === 1 ? "day" : "days"} left
        </T>
        <Figure size={34}>{money(major(cash.available), true)}</Figure>
        <T>
          Available after bills due now and reserves. Keep some for later weeks.
        </T>
      </Panel>
      <T b size={20}>
        Suggested for the remaining days · {money(major(cash.suggested), true)}
      </T>
      <T>
        Set a limit for each category, including what you already spent. Only
        the unused part needs cash. Blank means zero.
      </T>
      <Action
        light
        title="Split the suggestion equally"
        press={() => distribute(cash.suggested)}
      />
      {!!(cash.active && db.weekPlan.savingMinor) && (
        <T b>Savings target · {money(major(db.weekPlan.savingMinor))}</T>
      )}
      <Lines values={values} set={set} spent={cash.spent.categories} />
      <Link title="Clear unspent amounts" press={() => distribute(0)} />
      <Strip
        color={2}
        title="Left to spend in this plan"
        value={money(major(unused), true)}
      />
      <Strip
        color={unassigned < 0 ? 0 : 4}
        title={unassigned < 0 ? "Over available cash" : "Unassigned cash"}
        value={money(major(Math.abs(unassigned)), true)}
      />
    </Shell>
  );
}
function WeeklyPlan() {
  const { db, today } = useApp();
  const cash = cashWeek(db, today);
  return cash ? <FlexibleWeek cash={cash} /> : <ScheduledWeek />;
}
function ScheduledWeek() {
  const { today, db, money, save, nav } = useApp(),
    f = forecast(db, today),
    p = db.weekPlan,
    start = p && today <= later(p.start, 6) ? p.start : today,
    initial =
      start === p?.start
        ? p.amounts
        : divide(cents(f?.perDay || 0) * 7, db.names.length - 1);
  const [values, set] = useState(
    db.names.slice(0, -1).map((_, i) => String(major(initial[i] || 0))),
  );
  const amounts = values.map((v) => (valid(v, true) ? cents(+v) : 0)),
    n = add(amounts),
    spent = week(db, start).total,
    remaining =
      cents(f?.free || 0) -
      Math.max(0, n - spent) -
      (p?.start === start ? p.savingMinor || 0 : 0);
  return (
    <Shell
      brand
      footer={
        <Action
          title="Save weekly plan"
          disabled={!n || values.some((v) => !valid(v, true))}
          press={() => {
            save({
              weekPlan: {
                start,
                amounts,
                savingMinor: p?.start === start ? p.savingMinor : undefined,
              },
            });
            nav.goBack();
          }}
        />
      }
    >
      <Print id="planweek" label="Plan my week" />
      <View style={s.split}>
        <View style={s.fill}>
          <Figure size={40}>{money(major(n))}</Figure>
        </View>
        <T b style={{ maxWidth: "48%", textAlign: "right" }}>
          Weekly target{"\n"}
          {short(start)} – {short(later(start, 6))}
        </T>
      </View>
      <Slider
        label="Weekly target"
        value={Math.round(major(n))}
        max={Math.max(1, Math.ceil(f?.free || 1000))}
        set={(v) =>
          set(divide(cents(v), values.length).map((x) => String(major(x))))
        }
      />
      <T>{money(major(Math.floor(n / 7)))} a day · Slider splits equally.</T>
      <Lines values={values} set={set} />
      {f && (
        <Strip
          color={4}
          title={
            later(start, 6) >= f.next.day
              ? "This week crosses payday. Review your plan when paid."
              : money(major(remaining)) +
                (remaining < 0
                  ? " projected shortfall"
                  : " left after this plan")
          }
        />
      )}
    </Shell>
  );
}
export function CategoryView() {
  const {
      p: { i, start, cap, flexible },
      db,
      L,
      m,
      today,
      money,
      go,
    } = useApp(),
    end = start && later(start, 6),
    entries = (
      start
        ? db.rows.filter((t) => !t.to && t.day >= start && t.day <= end)
        : L.spentRows
    ).filter((t) => t.cat === i),
    used = start ? major(week(db, start).categories[i]) : L.used[i],
    limit = start ? cap : L.limits[i],
    prev = start
      ? major(week(db, later(start, -7)).categories[i])
      : ledger(db, shift(m, -1), today).used[i],
    peak = Math.max(1, used, prev);
  return (
    <Shell brand>
      <Strip color={1} title={db.names[i]} Icon={catIcon(i)} />
      <T>
        {start
          ? short(start) + " – " + short(end) + " · Weekly target"
          : monthName(m, true) + " · Monthly limit"}
      </T>
      <Figure size={41}>
        {money(Math.abs(limit - used))} {used > limit ? "over" : "left"}
      </Figure>
      <T b>
        {money(used)} of {money(limit)} spent
      </T>
      <Track ratio={limit ? used / limit : used > 0 ? 1 : 0} />
      {[used, prev].map((v, j) => (
        <View key={j} style={s.stack}>
          <View style={s.split}>
            <T b>
              {start
                ? j
                  ? "Previous week"
                  : "Selected week"
                : monthName(shift(m, -j))}
            </T>
            <T b>{money(v)}</T>
          </View>
          <Track ratio={v / peak} />
        </View>
      ))}
      <Action title="Add expense" press={() => go("Entry", { cat: i })} />
      <H size={23}>Recent transactions</H>
      {!entries.length && <T>No spending in this period.</T>}
      {entries.slice(0, start ? undefined : 3).map((t) => (
        <Row
          key={t.id}
          title={t.name}
          value={(t.refund ? "+" : "") + money(Math.abs(t.amount))}
          sub={short(t.day)}
          press={() => go("Details", { id: t.id })}
        />
      ))}
      {start ? (
        <Row
          title={flexible ? "Edit weekly targets" : "Edit monthly plan"}
          press={() =>
            flexible ? go("WeeklyPlan") : go("Income", { edit: true })
          }
        />
      ) : (
        <>
          <Action
            icon={Bell}
            title={
              db.limitAlerts?.[i] ? "Edit limit alert" : "Set a limit alert"
            }
            style={{ backgroundColor: c[0] }}
            press={() => go("LimitAlert", { i })}
          />
          <Link
            title="View all transactions"
            press={() => go("Activity", { i })}
          />
          <Row title="Move budget limits" press={() => go("Move", { to: i })} />
          <Row title="Edit plan" press={() => go("Income", { edit: true })} />
        </>
      )}
    </Shell>
  );
}
async function enable(demo) {
  if (demo || Platform.OS === "web") return false;
  try {
    return await permit();
  } catch {
    return false;
  }
}
function LimitAlert() {
  const {
      db,
      p: { i },
      money,
      save,
      nav,
      today,
      demo,
      choose,
    } = useApp(),
    a = db.limitAlerts?.[i],
    cap = ledger(db, today.slice(0, 7), today).limits[i];
  const [percent, set] = useState(a?.percent || 80),
    [once, toggle] = useState(a?.once ?? true),
    [quiet, pick] = useState(a?.quiet ?? 0);
  async function commit(remove) {
    const rules = { ...db.limitAlerts };
    if (remove) delete rules[i];
    else rules[i] = { percent, once, quiet };
    save({
      limitAlerts: rules,
      seenLimits: (db.seenLimits || []).filter(
        (k) => k.split("-")[2] !== String(i),
      ),
    });
    nav.goBack();
  }
  return (
    <Shell brand>
      <Reveal>
        <Print id="limit" label="Limit alert" max={250} />
      </Reveal>
      <T b>Tell me when I spend</T>
      <Figure>{money(major(Math.round((cents(cap) * percent) / 100)))}</Figure>
      <Slider label="Alert percentage" value={percent} set={set} max={100} />
      <T>
        {percent}% of my {money(cap)} monthly {db.names[i]} limit
      </T>
      <Strip color={7} title="Notify once per month">
        <Switch
          trackColor={{ true: c[6] }}
          value={once}
          onValueChange={toggle}
        />
      </Strip>
      <Row
        title="Quiet hours"
        value={["9 pm – 8 am", "10 pm – 7 am", "Off"][quiet]}
        press={() =>
          choose(
            "Quiet hours",
            ["9 pm – 8 am", "10 pm – 7 am", "Off"],
            quiet,
            pick,
          )
        }
      />
      <T>In-app alerts appear when you open Penny outside quiet hours.</T>
      <Action title="Save alert" disabled={!cap} press={() => commit(false)} />
      {a && <Link title="Remove alert" press={() => commit(true)} />}
    </Shell>
  );
}
export function Alerts() {
  const { db, today, hour, save, go } = useApp();
  const a = limitEvents(db, today).find(
    (x) =>
      !db.seenLimits?.includes(x.key) &&
      (x.quiet === 2 ||
        (hour >= (x.quiet ? 7 : 8) && hour < (x.quiet ? 22 : 21))),
  );
  return a ? (
    <Strip
      color={3}
      Icon={Bell}
      title={db.names[a.i] + " reached " + a.percent + "%"}
      on={() => {
        save({ seenLimits: [...(db.seenLimits || []).slice(-99), a.key] });
        go("Category", { i: +a.i });
      }}
    />
  ) : null;
}
function Split() {
  const {
    db,
    save,
    money,
    nav,
    p: { entry },
  } = useApp();
  const [values, set] = useState(db.names.slice(0, -1).map(() => "")),
    parts = values.map((v) => (valid(v) ? cents(+v) : 0)),
    left = cents(entry.amount) - add(parts);
  function commit() {
    const rows = parts
      .map((n, i) =>
        n
          ? {
              ...entry,
              id: i === parts.findIndex(Boolean) ? entry.id : uid(),
              amount: major(n),
              cat: i,
              splitId: entry.id,
            }
          : null,
      )
      .filter(Boolean);
    if (save({ rows: [...rows, ...db.rows] }, true) === false) return;
    nav.reset({ index: 1, routes: [{ name: "Home" }, { name: "Activity" }] });
  }
  return (
    <Shell
      brand
      footer={
        <Action
          title="Save split"
          disabled={
            left !== 0 ||
            parts.filter(Boolean).length < 2 ||
            values.some((v) => v && !valid(v, true))
          }
          press={commit}
        />
      }
    >
      <Print id="split" label="Split expense" />
      <Strip title={entry.name} value={money(entry.amount)} color={7} />
      <Lines values={values} set={set} />
      <View style={{ flexDirection: "row" }}>
        {parts.map((v, i) =>
          v ? (
            <View
              key={i}
              style={{ flex: v, height: 18, backgroundColor: c[i % 5] }}
            />
          ) : null,
        )}
      </View>
      <T b>Left to split · {money(major(left))}</T>
    </Shell>
  );
}
function Upcoming() {
  const { db, go, today, money } = useApp(),
    f = forecast(db, today);
  return (
    <Shell brand>
      <Print id="due" label="Upcoming bills" />
      {f ? (
        <>
          <Figure size={42}>{money(f.due)} due</Figure>
          <T b size={22}>
            {f.flexible ? "during this cash plan." : "before payday."}
          </T>
          {f.bills.map((b, i) => (
            <Strip
              key={b.id + b.date}
              color={[1, 4, 2][i % 3]}
              title={b.name}
              sub={short(b.date)}
              Icon={billIcon(b)}
              value={money(b.price)}
              on={() =>
                go("Bills", {
                  billId: b.id,
                  occurrence: b.occurrence,
                  period: b.date.slice(0, 7),
                })
              }
            />
          ))}
          <View style={s.row}>
            <T b style={s.fill}>
              Each payment reduces Safe to spend on its due date.
            </T>
            <Reveal>
              <Print id="calendarCat" max={120} />
            </Reveal>
          </View>
        </>
      ) : (
        <Link
          title="Confirm payday and balance"
          press={() => go("Income", { edit: true })}
        />
      )}
    </Shell>
  );
}
function SubscriptionList() {
  const { db, save, go, today, money, choose, demo } = useApp(),
    list = subscriptions(db, today),
    n = add(list.map((b) => cents(b.price)));
  function manage() {
    const active = db.bills.filter(
      (b) =>
        (!b.frequency || b.frequency === "Monthly") &&
        (!b.end || b.end > today.slice(0, 7)),
    );
    if (!active.length) return go("Bills");
    choose(
      "Toggle subscription",
      active.map((b) => (b.subscription ? "✓ " : "") + b.name),
      -1,
      (i) =>
        save({
          bills: db.bills.map((b) =>
            b.id === active[i].id ? { ...b, subscription: !b.subscription } : b,
          ),
        }),
    );
  }
  return (
    <Shell brand>
      <Print id="subs" label="Subscriptions" />
      <Panel>
        <Figure size={32}>{money(major(n))} a month</Figure>
        <T b size={20}>
          That’s {money(major(n * 12))} a year at current rates.
        </T>
      </Panel>
      <T>
        A subscription is a monthly bill that renews, like a music plan. The
        total above is already part of Bills. Don’t subtract it again or add a
        second bill.
      </T>
      <T>
        For an existing bill, choose it below to track renewals. Removing the
        label won’t cancel the service.
      </T>
      {list.map((b, i) => (
        <Row
          key={b.id}
          icon={billIcon(b)}
          title={b.name}
          value={money(b.price)}
          sub={"Next renewal · " + short(b.date)}
          press={() =>
            go("Bills", {
              billId: b.id,
              occurrence: b.occurrence,
              period: b.date.slice(0, 7),
            })
          }
        />
      ))}
      {list.length ? (
        <>
          <Action title="Compare savings" press={() => go("Trim")} />
        </>
      ) : (
        <Banner
          title="No subscriptions yet"
          hint="Add a subscription or choose an existing monthly bill."
          art="calendarCat"
          tone={1}
        />
      )}
      <Action
        title="Add subscription"
        press={() => go("Bills", { create: true, subscription: true })}
      />
      {db.bills.some((b) => !b.end || b.end > today.slice(0, 7)) && (
        <Action light title="Choose monthly bills" press={manage} />
      )}
      <SubscriptionSuggestions />
    </Shell>
  );
}
function Trim() {
  const { db, save, today, money, demo } = useApp(),
    [ids, set] = useState([]),
    [msg, note] = useState(""),
    list = subscriptions(db, today),
    selected = list.filter((x) => ids.includes(x.id)),
    annual = add(selected.map((x) => cents(x.price))) * 12;
  async function schedule() {
    const ok = await enable(demo);
    const date = later(today, 1);
    save({ reviewSubs: { date, ids, notify: ok } });
    note("Review saved for " + short(date) + (ok ? "." : " · In-app only."));
  }
  return (
    <Shell brand>
      <Print id="trim" label="Trim my bills" />
      {list.map((b) => (
        <Strip
          key={b.id}
          title={b.name}
          value={money(b.price)}
          color={7}
          Icon={ids.includes(b.id) ? SquareCheck : Square}
          on={() => {
            note("");
            set(
              ids.includes(b.id)
                ? ids.filter((x) => x !== b.id)
                : [...ids, b.id],
            );
          }}
        />
      ))}
      <Strip
        color={4}
        title={money(major(annual)) + " a year"}
        sub={
          annual
            ? "If you cancel " + selected.map((b) => b.name).join(", ")
            : "Choose subscriptions to compare."
        }
      />
      <T>This won’t cancel your subscription.</T>
      <Action title="Remind me to review" disabled={!annual} press={schedule} />
      <T>{msg}</T>
    </Shell>
  );
}
export function Purchase({ amount }) {
  const { money, go } = useApp(),
    [mode, set] = useState(1);
  if (!(amount > 0)) return null;
  return (
    <>
      <Chips items={["Buy now", "Save first"]} index={mode} change={set} />
      {mode ? (
        <Reveal>
          <View style={s.row}>
            <Print id="savingCat" max={85} />
            <View style={s.fill}>
              <Strip
                color={4}
                title={
                  "Try " +
                  money(major(Math.ceil(cents(amount) / 4))) +
                  " a week for 4 weeks."
                }
              />
            </View>
          </View>
          <Action
            title="Preview plan"
            style={{ backgroundColor: c[0] }}
            press={() => go("SaveFirst", { amount })}
          />
        </Reveal>
      ) : (
        <Action
          title="Review expense"
          press={() => go("Entry", { amount: String(amount) })}
        />
      )}
    </>
  );
}
function SaveFirst() {
  const { p, db, save, nav, money, today, choose, demo } = useApp(),
    [name, set] = useState(""),
    [day, pick] = useState(5),
    [offset, delay] = useState(0),
    [busy, wait] = useState(false);
  const start = later(nextWeekday(today, day), offset * 7),
    parts = divide(cents(p.amount), 4);
  async function create() {
    if (busy || !name.trim()) return;
    wait(true);
    const notify = await enable(demo);
    const schedule = parts.map((_, i) => later(start, i * 7));
    const g = {
      id: uid(),
      name: name.trim(),
      target: p.amount,
      monthly: major(
        Math.ceil(
          cents(p.amount) / new Set(schedule.map((d) => d.slice(0, 7))).size,
        ),
      ),
      initial: 0,
      deadline: schedule[3].slice(0, 7),
      deposits: [],
      schedule,
      notify,
    };
    save({ goals: [g, ...db.goals] });
    nav.replace("CheckIn", { id: g.id });
  }
  return (
    <Shell
      brand
      footer={
        <Action
          title="Create goal"
          disabled={busy || !name.trim()}
          press={create}
        />
      }
    >
      <Reveal>
        <Print id="saveFirst" label="Save first" max={232} />
      </Reveal>
      <Field
        label="Goal name"
        value={name}
        set={set}
        placeholder="Headphones"
      />
      <Strip color={4} title={money(p.amount) + " goal"} />
      <View style={s.split}>
        {parts.map((n, i) => (
          <View
            key={i}
            style={[
              s.fill,
              { backgroundColor: c[4], paddingVertical: 10, borderRadius: 22 },
            ]}
          >
            <T
              b
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ textAlign: "center" }}
            >
              {money(major(n))}
            </T>
          </View>
        ))}
      </View>
      <Row
        icon={Repeat}
        title={"Every " + days[day]}
        press={() => choose("Repeat weekly", days, day, pick)}
      />
      <Row
        icon={CalendarDays}
        title="First deposit"
        value={short(start)}
        press={() =>
          choose(
            "First deposit",
            [0, 1, 2, 3].map((i) =>
              short(later(nextWeekday(today, day), 7 * i)),
            ),
            offset,
            delay,
          )
        }
      />
      <T>Reminders only. You move the money.</T>
    </Shell>
  );
}
export function Reminders() {
  const { db, today, go, save, appearance } = useApp(),
    g = db.goals.find(
      (g) =>
        g.schedule?.includes(today) &&
        saved(g) < g.target &&
        !g.deposits.some((d) => d.date === today),
    );
  return (
    <>
      {db.reviewSubs?.date <= today && (
        <Link
          color={appearance.heading}
          title="Review subscriptions"
          press={() => {
            save({ reviewSubs: null });
            go("Subscriptions");
          }}
        />
      )}
      {g && (
        <Link
          color={appearance.heading}
          title={"Check in · " + g.name}
          press={() => go("CheckIn", { id: g.id })}
        />
      )}
    </>
  );
}
export const depthPages = {
  Week,
  WeeklyPlan,
  LimitAlert,
  Split,
  Upcoming,
  Subscriptions: SubscriptionList,
  Trim,
  SaveFirst,
};
