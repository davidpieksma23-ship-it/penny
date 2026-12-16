import React, { useState } from "react";
import { View, Pressable, PanResponder } from "react-native";
import {
  Shell,
  T,
  H,
  Row,
  Section,
  Chips,
  Action,
  useApp,
  gray,
  ink,
  s,
  catIcon,
} from "./ui";
import { compareSpending, renewals, spendingBars } from "./advice";
import { short, round, sum } from "./data";
import { later } from "./projections";
function HistoryChart({ bars, money }) {
  const [active, select] = useState(bars.length - 1);
  const max = Math.max(0.01, ...bars.map((b) => Math.abs(b.value)));
  const hasRefund = bars.some((b) => b.value < 0);
  const bar = bars[active];
  const range =
    bar.start === bar.end
      ? short(bar.start)
      : short(bar.start) + " – " + short(bar.end);
  const width = React.useRef(1),
    plot = React.useRef(null),
    origin = React.useRef(0);
  const gesture = React.useMemo(() => {
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 6 && Math.abs(g.dy) < Math.abs(g.dx),

      onPanResponderMove: (_, g) =>
        select(
          Math.max(
            0,
            Math.min(
              bars.length - 1,
              Math.floor(
                ((g.moveX - origin.current) * bars.length) / width.current,
              ),
            ),
          ),
        ),
    });
  }, [bars.length]);
  return (
    <View style={s.panel}>
      <Row title={range} value={money(bar.value)} />
      <View
        ref={plot}
        collapsable={false}
        {...gesture.panHandlers}
        onLayout={(e) => {
          width.current = e.nativeEvent.layout.width;
          plot.current?.measureInWindow((x) => {
            origin.current = x;
          });
        }}
        style={{ flexDirection: "row", height: hasRefund ? 144 : 95 }}
      >
        {bars.map((b, i) => (
          <Pressable
            key={b.start}
            accessibilityRole="button"
            accessibilityState={{ selected: i === active }}
            accessibilityLabel={
              short(b.start) + " to " + short(b.end) + ", " + money(b.value)
            }
            onPress={() => select(i)}
            style={{ flex: 1 }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: 2,
                right: 2,
                backgroundColor:
                  i === active ? ink : b.value < 0 ? "#D57552" : "#73A58B",
                borderRadius: 5,
                height: Math.max(
                  2,
                  (Math.abs(b.value) / max) * (hasRefund ? 69 : 90),
                ),
                ...(b.value < 0 ? { top: 72 } : { bottom: hasRefund ? 72 : 0 }),
              }}
            />
          </Pressable>
        ))}
      </View>
      <T size={13} c={gray}>
        Tap or slide across the bars to inspect net spending.
        {hasRefund ? " Bars below zero indicate net refunds." : ""}
      </T>
    </View>
  );
}
export function Trends() {
  const { db, today, money, go } = useApp();
  const [period, pick] = useState(1),
    [open, expand] = useState(-1),
    [exclude, skip] = useState([]);
  const { current, previous, start, prior, categories } = compareSpending(
    db,
    today,
    [7, 30, 90, 365][period],
  );
  const delta = round(current.spent - previous.spent);
  const candidates = renewals(db.rows, today);
  const potential = sum(
    candidates.filter((r) => exclude.includes(r.name)).map((r) => r.annual),
  );
  const label = (d) => short(d) + " " + d.slice(0, 4);
  return (
    <Shell title="Spending changes" setup>
      <Chips
        items={["7 days", "30 days", "90 days", "1 year"]}
        index={period}
        change={pick}
      />
      <View style={s.panel}>
        <T c={gray}>
          {label(start)} – {label(today)}
        </T>
        <H>{money(current.spent)}</H>
        <T>
          {!previous.count
            ? "No earlier entries for comparison."
            : delta === 0
              ? "No change in recorded spending."
              : money(Math.abs(delta)) +
                (delta > 0 ? " more" : " less") +
                " than the previous period."}
        </T>
      </View>
      <HistoryChart
        key={period}
        money={money}
        bars={spendingBars(current.days, start, [7, 30, 90, 365][period])}
      />
      <Row
        title="Previous spending"
        sub={label(prior) + " – " + label(later(start, -1))}
        value={money(previous.spent)}
      />
      <Row title="Income received" value={money(current.income)} />
      <Row
        title="Net cash flow"
        value={money(round(current.income - current.spent))}
      />
      <Row title="Goal contributions" value={money(current.saved)} />
      <Section title="Where it went" />
      <T c={gray}>
        Tap a category for purchases and refunds. Transfers are excluded.
        Missing entries can affect comparisons.
      </T>
      {categories.map((g) => (
        <React.Fragment key={g.i}>
          <Row
            title={g.name}
            icon={catIcon(g.i, db.names.length)}
            value={money(g.current)}
            sub={"Previously " + money(g.previous)}
            press={() => expand(open === g.i ? -1 : g.i)}
          />
          {open === g.i && (
            <View style={s.panel}>
              {!g.rows.length && <T>No purchases recorded.</T>}
              {g.rows.map((t) => (
                <Row
                  key={t.id}
                  title={t.name}
                  sub={label(t.day)}
                  value={money(t.refund ? -t.amount : t.amount)}
                />
              ))}
            </View>
          )}
        </React.Fragment>
      ))}
      <Section title="Recurring cost review" />
      <T c={gray}>
        Three monthly charges with the same name and a payment in the last 40
        days suggest a recurring cost. Annual estimates use the latest price.
        Tap to model cancelling a service.
      </T>
      {candidates.map((r) => (
        <Row
          key={r.name}
          title={r.name}
          value={money(r.annual) + "/yr"}
          sub={
            (exclude.includes(r.name) ? "Selected · " : "") +
            money(r.latest.amount) +
            "/mo · " +
            (r.change === 0
              ? "Unchanged"
              : (r.change > 0 ? "Up " : "Down ") + money(Math.abs(r.change)))
          }
          press={() =>
            skip(
              exclude.includes(r.name)
                ? exclude.filter((n) => n !== r.name)
                : [...exclude, r.name],
            )
          }
        />
      ))}
      {!candidates.length ? (
        <T>No recent monthly matches.</T>
      ) : (
        <T>
          Possible annual savings of {money(potential)}. This simulation does
          not cancel services or change bills.
        </T>
      )}
      <Action title="Review bills" press={() => go("Bills")} />
    </Shell>
  );
}
