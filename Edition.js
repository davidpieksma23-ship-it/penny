import { Pace, Alerts, Reminders, CategoryView, FloatingPenny } from "./Depth";
import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import * as I from "lucide-react-native";
import { Print, Figure, colors as c, Strip, Summary } from "./Paper";
import {
  Shell,
  useApp,
  useLayoutScale,
  T,
  H,
  Btn,
  Action,
  s,
  catIcon,
  Link,
  Chips,
} from "./ui";
import { forecast, monthName, days, saved, stamp, sum, round } from "./data";
import { later } from "./projections";
function Progress({ ratio }) {
  return (
    <View
      style={{
        height: 13,
        borderRadius: 9,
        backgroundColor: "#d0c5ff",
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: 13,
          width: Math.max(0, Math.min(100, ratio * 100)) + "%",
          borderRadius: 9,
          backgroundColor: c[6],
        }}
      />
    </View>
  );
}
function Home() {
  const { compact } = useLayoutScale();
  const { db, today, month, now, go, money, save } = useApp(),
    f = forecast(db, today);
  function open(route) {
    month(now);
    go(route);
  }
  return (
    <Shell top>
      <Btn label="Ask Penny" onPress={() => open("Companion")}>
        <FloatingPenny>
          <Print id="home" label="Penny. Save smarter" max={280} />
        </FloatingPenny>
      </Btn>
      <Btn label="Safe to spend" onPress={() => open(f ? "Safe" : "Wallets")}>
        <T b size={24}>
          Safe to spend
        </T>
        <Figure size={62}>
          {db.hidden ? "••••" : f ? money(f.free) : "Set balance"}
        </Figure>
        {f && !db.hidden && (
          <T b size={18}>
            {money(f.perDay)} a day · {f.count} days left
          </T>
        )}
        <T style={{ textDecorationLine: "underline" }}>How it’s calculated</T>
      </Btn>
      <Pace />
      <Alerts />
      <Reminders />
      <Strip
        Icon={I.Mic}
        title="Talk to Penny"
        on={() => open("Companion")}
        value=" "
      />
      <T b size={23}>
        Quick actions
      </T>
      <View style={s.split}>
        {[I.Wallet, I.Landmark, I.ChartNoAxesColumn].map((Icon, i) => (
          <Btn
            key={i}
            outer={s.fill}
            onPress={() => open(["Budget", "Wallets", "Activity"][i])}
            label={["Budget", "Accounts", "Spending"][i]}
          >
            <View
              style={[
                s.center,
                {
                  backgroundColor: c[[1, 4, 2][i]],
                  borderRadius: 13,
                  height: compact ? 44 : 54,
                },
              ]}
            >
              <Icon size={compact ? 25 : 29} />
            </View>
            <T b style={{ textAlign: "center" }}>
              {["Budget", "Accounts", "Spending"][i]}
            </T>
          </Btn>
        ))}
      </View>
    </Shell>
  );
}
function Safe() {
  const { db, today, go, money } = useApp(),
    f = forecast(db, today);
  return (
    <Shell brand>
      <Print id="safe" label="Safe to spend" />
      {f ? (
        <Summary f={f} money={money} pending={(db.pendingMinor || 0) / 100} />
      ) : (
        <Action title="Confirm balance" press={() => go("Wallets")} />
      )}
      <Action title="Simulate purchase" press={() => go("Simulation")} />
      <Link title="Payday forecast" press={() => go("Forecast")} />
    </Shell>
  );
}
function Budget() {
  const { db, L, m, now, today, go, money, monthPicker } = useApp(),
    [mode, set] = useState(1),
    end = m === now ? today : stamp(m, 31),
    start = later(end, -6);
  return (
    <Shell brand>
      <Print id="budget" label="Your budget" />
      <Chips items={["Weekly", "Monthly"]} index={mode} change={set} />
      {L.used.map((v, i) => {
        if (i === db.names.length - 1) return null;
        const Icon = catIcon(i, db.names.length);
        const amount = mode
          ? v
          : sum(
              db.rows
                .filter(
                  (t) => !t.to && t.cat === i && t.day >= start && t.day <= end,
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
        return (
          <Btn
            key={i}
            label={db.names[i]}
            onPress={() => go("Category", { i })}
            style={[s.row, { minHeight: 51 }]}
          >
            <View
              style={{
                backgroundColor: c[i % 5],
                padding: 8,
                borderRadius: 10,
              }}
            >
              <Icon size={27} />
            </View>
            <View style={[s.fill, s.stack]}>
              <View style={s.split}>
                <T b size={17} style={s.fill}>
                  {db.names[i]}
                </T>
                <T b>
                  {money(amount)} / {money(cap)}
                </T>
              </View>
              <Progress ratio={cap ? amount / cap : amount > 0 ? 1 : 0} />
            </View>
          </Btn>
        );
      })}
      <Action
        title="Move money"
        style={{ backgroundColor: c[0] }}
        press={() => go("Move")}
      />
      <View style={s.split}>
        <Link title={monthName(m)} press={monthPicker} />
        <Link title="Budget tools" press={() => go("Directory")} />
      </View>
    </Shell>
  );
}
function Goals() {
  const { compact } = useLayoutScale();
  const { db, go, money } = useApp(),
    [i, set] = useState(0),
    g = db.goals[i] || db.goals[0];
  return (
    <Shell brand>
      <View style={s.row}>
        <Print id="goals" max={160} label="Savings goals" />
        <Print id="face" max={85} />
      </View>
      {g && (
        <>
          <Btn
            label={g.name}
            onPress={() => go("CheckIn", { id: g.id })}
            style={{
              marginVertical: compact ? 8 : 16,
              padding: compact ? 12 : 20,
              gap: compact ? 7 : 14,
              borderWidth: 2,
              borderRadius: 25,
              backgroundColor: c[5],
              transform: [{ rotate: "-4deg" }],
            }}
          >
            <View style={s.row}>
              <View style={s.fill}>
                <H>{g.name}</H>
                <Figure size={30}>{money(saved(g))}</Figure>
                <T b>of {money(g.target)}</T>
              </View>
              <Print id="jar" max={compact ? 64 : 90} />
            </View>
            <Progress ratio={saved(g) / g.target} />
            <T b>{Math.round((saved(g) * 100) / g.target)}%</T>
          </Btn>
          <View style={s.split}>
            <Link
              title="Previous"
              press={() => set((i + db.goals.length - 1) % db.goals.length)}
            />
            <T>
              {i + 1} of {db.goals.length} goals
            </T>
            <Link title="Next" press={() => set((i + 1) % db.goals.length)} />
          </View>
          <Link title="Goal history" press={() => go("Goal", { id: g.id })} />
        </>
      )}
      <Action title="Add a Savings Goal" press={() => go("GoalForm")} />
      <Link title="Debt planner" press={() => go("Debts")} />
    </Shell>
  );
}
function Insights() {
  const { compact } = useLayoutScale();
  const diameter = compact ? 174 : 222;
  const { L, db, money, go } = useApp();
  const amounts = L.used.map((x) => Math.max(0, x)),
    total = sum(amounts),
    tones = ["#ff7022", "#315eff", "#ffda32", "#bb92ff", "#97939c"];
  let offset = 0;
  return (
    <Shell brand>
      <Print id="spending" label="Your spending" max={250} />
      <View style={[s.center, { height: diameter + 2 }]}>
        <Svg width={diameter} height={diameter} viewBox="0 0 240 240">
          <Circle
            cx={120}
            cy={120}
            r={98}
            stroke="#eee1d6"
            fill="none"
            strokeWidth={38}
          />
          {amounts.map((v, i) => {
            const start = offset;
            offset += v;
            return v > 0 ? (
              <Circle
                key={i}
                cx={120}
                cy={120}
                r={98}
                fill="none"
                strokeWidth={38}
                stroke={tones[i % 5]}
                strokeDasharray={[(616 * v) / total, 616]}
                rotation={(360 * start) / total - 90}
                origin="120,120"
              />
            ) : null;
          })}
        </Svg>
        <View
          style={[s.center, { position: "absolute", width: diameter * 0.59 }]}
        >
          <T>Total</T>
          <Figure center size={30}>
            {money(L.spent)}
          </Figure>
          <T>This month</T>
        </View>
      </View>
      {amounts.map((v, i) => (
        <Strip
          key={i}
          title={db.names[i]}
          Icon={catIcon(i, db.names.length)}
          color={[3, 2, 0, 4, 7][i % 5]}
          value={
            money(L.used[i]) +
            "  " +
            (total ? Math.round((v / total) * 100) : 0) +
            "%"
          }
          on={() => go("Activity", { i })}
        />
      ))}
      <Action
        title="View Details"
        press={() => go("Insights", { detail: true })}
      />
    </Shell>
  );
}
function Studio() {
  const { db, save, go } = useApp();
  return (
    <Shell brand setup>
      <Print id="meet" label="Meet Penny" />
      <View style={s.row}>
        <Btn
          label="Talk to Penny"
          onPress={() => go("Companion")}
          outer={{ flex: 1.6, overflow: "hidden" }}
        >
          <Print id="pet" max={182} />
        </Btn>
        <View style={[s.fill, s.stack]}>
          {["Warm", "Playful", "Direct"].map((x, i) => (
            <Action
              key={x}
              title={x}
              style={{
                paddingHorizontal: 4,
                backgroundColor: c[[3, 4, 2][i]],
                borderWidth: db.personality === x ? 2 : 0,
              }}
              press={() => save({ personality: x })}
            />
          ))}
        </View>
      </View>
      <View style={s.row}>
        {["Voice", "Motion"].map((name, i) => (
          <Btn
            key={name}
            outer={s.fill}
            label={name}
            onPress={() =>
              save(i ? { still: !db.still } : { spoken: !db.spoken })
            }
            style={[
              s.center,
              { backgroundColor: c[i ? 4 : 0], padding: 12, borderRadius: 14 },
            ]}
          >
            <T b>
              {name} {(i ? !db.still : db.spoken) ? "On" : "Off"}
            </T>
          </Btn>
        ))}
      </View>
      <Action title="Try Penny" press={() => go("Companion")} />
      <Link
        title="Penny’s world"
        press={() => go("Studio", { detail: true })}
      />
    </Shell>
  );
}
function Settings() {
  const { db, go, syncStatus } = useApp();
  return (
    <Shell brand>
      <Print id="settings" label="Settings" max={220} />
      <Btn
        label="Profile"
        style={s.row}
        onPress={() => go("Settings", { detail: true })}
      >
        <Print id="avatar" max={76} />
        <View style={s.fill}>
          <H>{db.nickname || db.name}</H>
          <T>Your Penny account</T>
        </View>
      </Btn>
      {[
        "Account",
        "Privacy",
        "App lock",
        "Cloud sync",
        "Export data",
        "Help",
      ].map((x, i) => (
        <Strip
          key={x}
          title={x}
          color={[3, 0, 2, 4, 1, 2][i]}
          Icon={
            [I.User, I.Shield, I.Lock, I.Cloud, I.Download, I.CircleHelp][i]
          }
          on={() =>
            go(
              ["Auth", "Settings", "Security", "Auth", "Settings", "Directory"][
                i
              ],
              {
                detail: true,
                section: i === 4 ? "Export data" : i === 1 ? "Privacy" : "",
              },
            )
          }
        />
      ))}
    </Shell>
  );
}
function Directory() {
  const { go } = useApp();
  return (
    <Shell title="Penny tools">
      {Object.entries({
        Upcoming: "Upcoming bills",
        Subscriptions: "Subscriptions",
        Week: "My week",
        Bills: "Bills calendar",
        Payday: "Payday split",
        Rules: "Savings rule",
        Recovery: "Recovery plan",
        Insights: "Your spending",
        Review: "Monthly review",
        Worth: "Net worth",
        Forecast: "Payday forecast",
        Simulation: "What if?",
        Stress: "Stress test",
        Studio: "Meet Penny",
        Companion: "Ask Penny",
        Activity: "History",
        ImportCSV: "Import CSV",
        Debts: "Debt planner",
        Preferences: "Preferences",
        Settings: "All settings",
        Budget: "Manage budget",
        Home: "More tools",
      }).map(([name, t], i) => (
        <Strip
          key={name}
          title={t}
          color={i % 5}
          on={() =>
            go(name, { detail: ["Home", "Budget", "Settings"].includes(name) })
          }
        />
      ))}
    </Shell>
  );
}
export const edition = {
  Category: CategoryView,
  Home,
  Safe,
  Budget,
  Goals,
  Insights,
  Studio,
  Settings,
  Directory,
};
