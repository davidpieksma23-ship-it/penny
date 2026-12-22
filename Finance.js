import React, { useState } from "react";
import { View } from "react-native";
import { Surface, Caption } from "./Surface";
import Svg, { Circle } from "react-native-svg";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Zap,
  Plus,
  ChevronDown,
  EyeOff,
  Eye,
  Clock,
} from "lucide-react-native";
import { s, Btn, T, H, ink, white, gray, green, useApp } from "./ui";
import { Penny } from "./Penny";
import { Balance } from "./Tools";
import { asDate, short, sum, round, forecast, guidance } from "./data";
import { later, recap } from "./projections";
const gold = "#F3BC51",
  cream = "#FFFAED",
  forest = "#2457ef";
export const accents = [
  "#185642",
  "#EFBA50",
  "#D57350",
  "#4C987B",
  "#AAC4AA",
  "#986942",
];
function Week() {
  const { today, db, money, dark } = useApp();
  const [day, pick] = useState(null);
  const start = later(today, -6),
    week = recap(db, start, today),
    before = recap(db, later(today, -13), later(today, -7)),
    lookup = new Map(week.days);
  const list = Array.from({ length: 7 }, (_, i) => {
    const date = later(start, i);
    return { date, n: lookup.get(date) || 0 };
  });
  const peak = Math.max(...list.map((t) => t.n), 0),
    selected = day || list.find((t) => t.n === peak)?.date;
  const change =
    before.spent > 0
      ? Math.round(((week.spent - before.spent) * 100) / before.spent)
      : null;
  return (
    <View
      style={[s.panel, { gap: 6, paddingHorizontal: 17, paddingVertical: 13 }]}
    >
      <View style={s.split}>
        <Caption>SPENDING · LAST 7 DAYS</Caption>
        {change !== null && (
          <View
            style={{
              borderRadius: 20,
              backgroundColor: change > 0 ? "#FAE6D6" : "#E0EEDB",
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <T b size={11} c={change > 0 ? "#85442A" : forest}>
              {change > 0 ? "↗ " : change < 0 ? "↘ " : ""}
              {Math.abs(change)}% vs prior
            </T>
          </View>
        )}
      </View>
      <H size={27} numberOfLines={1} adjustsFontSizeToFit>
        {money(week.spent, true)}
      </H>
      <View style={[s.split, { gap: 10 }]}>
        {list.map((t) => (
          <Btn
            key={t.date}
            outer={s.fill}
            label={short(t.date) + " " + money(t.n)}
            selected={selected === t.date}
            onPress={() => pick(day === t.date ? null : t.date)}
            style={{
              height: 70,
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 6,
            }}
          >
            <View
              style={{
                height: Math.max(4, (t.n / Math.max(peak, 0.01)) * 48),
                width: "75%",
                borderRadius: 7,
                backgroundColor:
                  selected === t.date
                    ? gold
                    : t.n < 0
                      ? "#DA8766"
                      : dark
                        ? "#4D826C"
                        : "#C4D6B9",
              }}
            />
            <T b={selected === t.date} size={11} c={gray}>
              {["S", "M", "T", "W", "T", "F", "S"][asDate(t.date).getDay()]}
            </T>
          </Btn>
        ))}
      </View>
      <T size={12} c={gray}>
        {day
          ? short(day) + " · " + money(lookup.get(day) || 0, true)
          : peak
            ? short(selected) + " was your highest day · " + money(peak, true)
            : "No positive spending days this week"}
      </T>
    </View>
  );
}
export function Dashboard({ navigate, hide, toggle, open, expand }) {
  const { db, money, today, hour, go, month, now } = useApp();
  const f = forecast(db, today),
    tip = guidance(db, today, f);
  const amount = (n) => (hide ? "••••" : money(n, true));
  function entry(params) {
    month(now);
    go("Entry", params);
  }
  return (
    <>
      <Surface style={{ gap: 10 }}>
        <View style={s.split}>
          <View style={{ flex: 1, gap: 8 }}>
            <Btn
              label="Explain available balance"
              onPress={() => expand(!open)}
              style={{ gap: 7 }}
            >
              <View style={[s.row, { gap: 4 }]}>
                <Caption color="#D6EBDD">
                  {f?.free < 0 ? "PAYDAY SHORTFALL" : "UNTIL PAYDAY"}
                </Caption>
                <ChevronDown color={cream} size={14} />
              </View>
              {f ? (
                <Balance compact value={amount(f.free)} negative={f.free < 0} />
              ) : (
                <T b c={cream}>
                  Confirm your payday
                </T>
              )}
            </Btn>
            {f && (
              <Btn label="Payday forecast" onPress={() => navigate("Forecast")}>
                <T c="#E2EDDF" size={13}>
                  {f.count} {f.count === 1 ? "day" : "days"} to{" "}
                  {short(f.next.day)} · {amount(f.perDay)}/day
                </T>
              </Btn>
            )}
          </View>
          <View style={{ alignItems: "center", gap: 2 }}>
            {db.showPenny !== false ? (
              <Penny
                size={86}
                personality={db.personality}
                look={db.look}
                still={db.still}
                mood={
                  (hour < 6 || hour >= 22) && tip.mood !== "concerned"
                    ? "resting"
                    : tip.mood
                }
                onPress={() => navigate("Companion")}
                onLongPress={() => navigate("Studio")}
              />
            ) : (
              <Wallet size={36} color={cream} />
            )}
            <Btn
              label={hide ? "Show balances" : "Hide Home amounts"}
              onPress={toggle}
              style={[
                s.row,
                {
                  gap: 6,
                  backgroundColor: "#ffffff1a",
                  paddingHorizontal: 10,
                  minHeight: 30,
                  borderRadius: 16,
                },
              ]}
            >
              {hide ? (
                <Eye size={14} color={cream} />
              ) : (
                <EyeOff size={14} color={cream} />
              )}
              <T size={11} b c={cream}>
                {db.currency}
              </T>
            </Btn>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 9 }}>
          {[
            [
              f ? "Add income" : "Confirm details",
              Plus,
              () =>
                f ? entry({ income: true }) : go("Income", { edit: true }),
            ],
            ["Transfer", ArrowUpRight, () => entry({ transfer: true })],
          ].map(([label, Icon, fn], i) => (
            <Btn
              key={label}
              label={label}
              onPress={fn}
              outer={{ flex: i ? 1 : 1.4 }}
              style={[
                s.center,
                {
                  flexDirection: "row",
                  gap: 5,
                  minHeight: 45,
                  borderRadius: 14,
                  backgroundColor: i ? "#ffffff08" : gold,
                  borderColor: i ? "#ffffff70" : gold,
                  borderWidth: 1,
                },
              ]}
            >
              <Icon size={18} color={i ? cream : forest} />
              <T b size={14} c={i ? cream : forest}>
                {label}
              </T>
            </Btn>
          ))}
        </View>
      </Surface>
      {open && f && !hide && (
        <View style={s.panel}>
          {[
            ["Spendable balances", f.balances],
            ["Due today or overdue", -f.dueNow],
            ["Protected savings", -f.protected],
            ["Available", f.free],
          ].map(([label, n]) => (
            <View key={label} style={s.split}>
              <T size={14}>{label}</T>
              <T b>{amount(n)}</T>
            </View>
          ))}
          <T c={gray} size={13}>
            Positive funds are divided by {f.count} days, including today.
            Scheduled income counts once received.
          </T>
        </View>
      )}
      <View style={s.split}>
        {[
          ["Accounts", Wallet, "Wallets"],
          ["Bills", Zap, "Bills"],
          ["Forecast", ArrowUpRight, "Forecast"],
          ["Timeline", Clock, "Timeline"],
        ].map(([label, Icon, page], i) => (
          <Btn
            key={label}
            label={label}
            onPress={() => navigate(page)}
            outer={s.fill}
            style={[s.center, { gap: 6 }]}
          >
            <View
              style={[
                s.center,
                {
                  backgroundColor: i === 1 ? gold : white,
                  width: 50,
                  height: 49,
                  borderRadius: 16,
                },
              ]}
            >
              <Icon
                color={i === 1 ? forest : ink}
                size={22}
                strokeWidth={1.8}
              />
            </View>
            <T b size={12} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </T>
          </Btn>
        ))}
      </View>
      {!hide && <Week />}
    </>
  );
}
export function Breakdown() {
  const { db, L, money, today, go } = useApp();
  const values = L.used.map((v) => Math.max(0, v)),
    total = sum(values);
  let offset = 0;
  return (
    <>
      <View style={[s.panel, s.row]}>
        <View style={[s.center, { width: 108, height: 108 }]}>
          <Svg width={108} height={108} viewBox="0 0 120 120">
            <Circle
              cx="60"
              cy="60"
              r="48"
              stroke="#C8D6BD"
              strokeWidth="20"
              fill="none"
            />
            {values.map((v, i) => {
              const length = total ? (2 * Math.PI * 48 * v) / total : 0,
                from = offset;
              offset += length;
              return length > 0 ? (
                <Circle
                  key={i}
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke={accents[i % 6]}
                  strokeWidth={20}
                  strokeDasharray={[Math.max(0.01, length - 2), 302]}
                  transform={
                    "rotate(" + (-90 + (from * 180) / Math.PI / 48) + " 60 60)"
                  }
                />
              ) : null;
            })}
          </Svg>
          <View style={{ position: "absolute", alignItems: "center" }}>
            <H size={19}>{L.spentRows.length}</H>
            <T size={10} c={gray}>
              entries
            </T>
          </View>
        </View>
        <View style={[s.fill, { gap: 4 }]}>
          <Caption>TOTAL SPENT</Caption>
          <H size={26} adjustsFontSizeToFit numberOfLines={1}>
            {money(L.spent, true)}
          </H>
          <T size={13} c={gray}>
            of {money(L.budget)} allocated
          </T>
        </View>
      </View>
      <Btn label="Penny’s suggestion" onPress={() => go("Companion")}>
        <Surface>
          <Caption color="#F6C868">PENNY’S TIP</Caption>
          <T
            size={17}
            c={cream}
            style={{ lineHeight: 24, fontStyle: "italic" }}
          >
            {guidance(db, today).text}
          </T>
        </Surface>
      </Btn>
    </>
  );
}
