import React, { useMemo, useState, useEffect, useRef } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Path, Circle } from "react-native-svg";
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react-native";
import {
  Shell,
  Sheet,
  T,
  Btn,
  Chips,
  Row,
  Action,
  useApp,
  useMotionOff,
  s,
  useLayoutScale,
} from "./ui";
import { short, stamp, sum } from "./data";
import { period, breakdown, segments } from "./periodStats";
const colors = [
  "#ff752c",
  "#8954d9",
  "#169d87",
  "#ed4978",
  "#3672e4",
  "#e3a012",
  "#9c5d45",
  "#629826",
  "#bf479c",
];
const units = ["Week", "Month", "Quarter"];

function Ring({ groups, money, income }) {
  const reduced = useMotionOff(),
    { compact } = useLayoutScale();
  const values = useMemo(() => groups.map((g) => g.value), [groups]);
  const [frame, draw] = useState(() => values.map(() => 0)),
    last = useRef(frame);
  useEffect(() => {
    const from = last.current;
    if (reduced) {
      last.current = values;
      draw(values);
      return;
    }
    let id, start;
    function tick(time) {
      start ??= time;
      const t = Math.min(1, (time - start) / 440);
      const k = 1 - (1 - t) ** 3;
      last.current =
        t === 1
          ? values
          : values.map((v, i) => (from[i] || 0) * (1 - k) + k * v);
      draw(last.current);
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [values, reduced]);
  const amounts = reduced ? values : frame;
  const size = compact ? 202 : 242;
  return (
    <View
      accessible
      accessibilityLabel={
        (income ? "Income " : "Net spending ") + money(sum(values), true)
      }
      style={[s.center, { width: size, height: size, alignSelf: "center" }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 240 240">
        {!amounts.some((v) => v > 0) && (
          <Circle
            cx={120}
            cy={120}
            r={92}
            fill="none"
            stroke="#e9dfd4"
            strokeWidth={27}
          />
        )}
        {segments(amounts).map(
          (arc, i) =>
            arc && (
              <Path
                key={i}
                d={arc.path}
                fill="none"
                stroke={colors[i % colors.length]}
                strokeWidth={arc.width}
                strokeLinecap="round"
              />
            ),
        )}
      </Svg>
      <View style={[s.center, { position: "absolute", width: "60%" }]}>
        <T size={13}>{income ? "Income" : "Net spending"}</T>
        <T
          b
          size={28}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{ width: "100%", textAlign: "center" }}
        >
          {money(
            frame === values || reduced
              ? sum(amounts)
              : Math.round(sum(amounts)),
          )}
        </T>
      </View>
    </View>
  );
}

export function Insights() {
  const { db, m, today, month, money, choose, go, p, nav } = useApp();
  const [day, setDay] = useState(
      (p.month || m) === today.slice(0, 7) ? today : stamp(p.month || m, 31),
    ),
    [mode, setMode] = useState(1),
    [income, setIncome] = useState(0),
    [account, pick] = useState(p.account || null),
    [history, show] = useState(null);
  const unit = units[mode],
    range = useMemo(() => period(day, unit), [day, unit]);
  const data = useMemo(
    () => breakdown(db, range, income, account),
    [db, range, income, account],
  );
  const canNext = range.end < today;
  function move(step) {
    if (step > 0 && !canNext) return;
    const next = period(day, unit, step);
    setDay(next.end > today ? today : next.end);
    show(null);
  }
  const swipe = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-14, 14])
    .runOnJS(true)
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 34) move(e.translationX < 0 ? 1 : -1);
    });
  const list =
    history === null
      ? []
      : history === -1
        ? data.rows
        : data.groups[history]?.items || [];
  return (
    <Shell title="Spending">
      <Chips
        items={["Activity", "Analytics", "Replay"]}
        index={1}
        change={(i) => {
          if (i !== 1) {
            month(day.slice(0, 7));
            nav.replace(i === 0 ? "Activity" : "Replay", {
              account,
              filters: p.filters,
              ...(i === 0 ? p.filters : {}),
            });
          }
        }}
      />
      <Row
        icon={Wallet}
        title={account || "All accounts"}
        press={() =>
          choose(
            "Accounts",
            ["All accounts", ...db.accounts],
            db.accounts.indexOf(account) + 1,
            (i) => {
              pick(db.accounts[i - 1] || null);
              show(null);
            },
          )
        }
      />
      <Chips
        items={["Expenses", "Income"]}
        index={income}
        change={(i) => {
          setIncome(i);
          show(null);
        }}
      />
      <Chips
        items={units}
        index={mode}
        change={(i) => {
          setMode(i);
          show(null);
        }}
      />
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View collapsable={false}>
          <View style={s.split}>
            <Btn
              label="Previous period"
              onPress={() => move(-1)}
              style={{ padding: 11 }}
            >
              <ChevronLeft color="#201712" />
            </Btn>
            <Btn
              label="Return to current period"
              onPress={() => {
                setDay(today);
                show(null);
              }}
              style={{ paddingVertical: 12 }}
            >
              <T b>{range.label}</T>
            </Btn>
            <Btn
              label="Next period"
              disabled={!canNext}
              onPress={() => move(1)}
              style={{ padding: 11 }}
            >
              <ChevronRight color={canNext ? "#201712" : "#b7ada1"} />
            </Btn>
          </View>
          <Ring groups={data.groups} money={money} income={income} />
        </View>
      </GestureDetector>
      {!data.rows.length && (
        <T>No {income ? "income" : "expenses"} recorded in this period.</T>
      )}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          backgroundColor: income ? "#def4e7" : "#efe4ff",
          borderRadius: 20,
          padding: 8,
        }}
      >
        {data.groups.map(({ name, value, items }, i) => (
          <Btn
            key={i}
            outer={{ width: "50%" }}
            selected={history === i}
            label={name + ", " + money(value, true)}
            disabled={!items.length}
            onPress={() => show(history === i ? null : i)}
            style={{
              padding: 8,
              borderRadius: 14,
              backgroundColor: history === i ? "#fff9ef" : "transparent",
            }}
          >
            <View style={[s.row, { gap: 6 }]}>
              <View
                style={{
                  height: 11,
                  width: 11,
                  borderRadius: 6,
                  backgroundColor: colors[i % colors.length],
                }}
              />
              <T size={14} style={s.fill}>
                {name}
              </T>
            </View>
            <T b size={16} style={{ marginLeft: 17 }}>
              {money(value, true)}
            </T>
          </Btn>
        ))}
      </View>
      {data.groups.some((g) => g.value < 0) && (
        <T>Refunds reduce the total. The ring shows only positive amounts.</T>
      )}
      {!!data.rows.length && (
        <Action
          title={
            history === -1 ? "Hide history" : "History · " + data.rows.length
          }
          press={() => show(history === -1 ? null : -1)}
        />
      )}
      {history !== null && (
        <Sheet
          title={history === -1 ? "History" : data.groups[history]?.name}
          close={() => show(null)}
        >
          <T>{range.label}</T>
          {list.map((t) => (
            <Row
              key={t.id}
              title={t.name}
              sub={short(t.day) + " · " + t.method}
              value={(t.refund ? "+" : "") + money(t.amount, true)}
              press={() => {
                show(null);
                go("Details", { id: t.id });
              }}
            />
          ))}
        </Sheet>
      )}
      <Row
        title="Reports and trends"
        sub={"Monthly report · " + day.slice(0, 7)}
        press={() => {
          month(day.slice(0, 7));
          go("Insights", { detail: true });
        }}
      />
    </Shell>
  );
}
