import { days, stamp, asDate } from "./data";
import React from "react";
import { View, ScrollView, useWindowDimensions } from "react-native";
import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
  Rect,
} from "react-native-svg";
import { LinearGradient as Fade } from "expo-linear-gradient";
import {
  ArrowUpRight,
  Wallet,
  Plus,
  Receipt,
  ChevronRight,
  ChartColumn,
  Target,
  Sparkles,
  Landmark,
  ShieldCheck,
} from "lucide-react-native";
import { T, Shell, Btn, s, useApp, catIcon } from "./ui";
import { forecast, ledger, short, monthName, saved, sum } from "./data";
import { major, balance } from "./wallet";
import { Alerts, Reminders } from "./Depth";
import { ReviewLink } from "./Advisor";
import { pendingRollover } from "./rolloverLogic";

const gold = "#ffed74",
  white = "#fffaf5",
  muted = "#ddc9bd",
  coffee = "#2b1d19",
  ink = "#21130d",
  red = "#ff9582";
const panel = {
  backgroundColor: coffee,
  borderRadius: 22,
  padding: 16,
  gap: 7,
  borderWidth: 1,
  borderColor: "#ffffff12",
};
function Text({ color = white, ...props }) {
  return <T c={color} {...props} />;
}
function useFigures() {
  const { db, money } = useApp();
  return (value) => (db.hidden ? "••••" : money(value, true));
}
function Button({ label, press, icon: Icon, primary = false }) {
  const color = primary ? ink : white;
  return (
    <Btn
      outer={{ flex: 1 }}
      label={label}
      onPress={press}
      style={[
        s.row,
        {
          minHeight: 56,
          justifyContent: "center",
          backgroundColor: primary ? gold : "#895432",
          padding: 9,
          borderRadius: 17,
          gap: 6,
        },
      ]}
    >
      <Icon size={19} color={color} />
      <Text b color={color} style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </Btn>
  );
}
function Line({
  title,
  sub,
  icon: Icon = ChevronRight,
  press,
  value,
  color = white,
}) {
  return (
    <Btn
      label={[title, sub, value].filter(Boolean).join(", ")}
      onPress={press}
      style={[s.row, { paddingVertical: 8 }]}
    >
      <View
        style={[
          s.center,
          {
            width: 44,
            height: 44,
            borderRadius: 15,
            backgroundColor: "#493025",
          },
        ]}
      >
        <Icon size={21} color={gold} />
      </View>
      <View style={s.fill}>
        <Text b>{title}</Text>
        {!!sub && (
          <Text size={13} color={muted}>
            {sub}
          </Text>
        )}
      </View>
      {!!value && (
        <Text b color={color} style={{ maxWidth: "48%", textAlign: "right" }}>
          {value}
        </Text>
      )}
    </Btn>
  );
}
function Marble() {
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 140"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="silk" x1="0%" y1="0%" x2="100%" y2="35%">
            {[
              "#f5ddbe",
              "#fff8eb",
              "#d3aa86",
              "#fff9e9",
              "#b28664",
              "#fff0d9",
              "#8b6449",
            ].map((c, i) => (
              <Stop key={i} offset={i / 6} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="360" height="140" fill="url(#silk)" />
        {Array.from({ length: 34 }, (_, i) => (
          <Path
            key={i}
            d={`M ${70 + i * 4} 160 C 350 ${95 - i * 4} 155 ${100 + i * 2} ${310 + i * 4} -35`}
            stroke={i % 3 ? "#fff7ea" : "#774325"}
            strokeOpacity={0.45}
            strokeWidth={i % 4 === 0 ? 3 : 0.8}
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}
function Ring({ percent }) {
  const n = Math.min(100, Math.max(0, percent));
  return (
    <View style={[s.center, { height: 104 }]}>
      <Svg
        width={102}
        height={102}
        style={{ position: "absolute" }}
        viewBox="0 0 100 100"
      >
        <Circle
          cx="50"
          cy="50"
          r="43"
          stroke="#513b30"
          strokeWidth="7"
          fill="none"
        />
        {n > 0 && (
          <Circle
            cx="50"
            cy="50"
            r="43"
            stroke={percent > 100 ? red : gold}
            strokeWidth="7"
            strokeDasharray={[(270 * n) / 100, 271]}
            strokeLinecap="round"
            rotation="-90"
            origin="50,50"
            fill="none"
          />
        )}
      </Svg>
      <Text size={19} b>
        {percent > 999 ? "999+" : percent + "%"}
      </Text>
    </View>
  );
}
function Receipts({ rows }) {
  const { go } = useApp(),
    fmt = useFigures();
  return rows.length ? (
    rows.map((t) => (
      <Line
        key={t.id}
        title={t.name}
        sub={short(t.day)}
        icon={Receipt}
        value={
          (t.to ? "↔ " : t.refund || t.cat === -1 ? "+ " : "− ") + fmt(t.amount)
        }
        color={t.to ? muted : t.refund || t.cat === -1 ? "#9ce3bd" : red}
        press={() => go("Details", { id: t.id })}
      />
    ))
  ) : (
    <Text color={muted}>No transactions yet.</Text>
  );
}
function Home() {
  const { db, today, go, month, now, nav, syncStatus, demo } = useApp(),
    fmt = useFigures();
  const f = forecast(db, today),
    plan = ledger(db, now, today),
    wallets = (db.wallets || []).filter((w) => !w.archived);
  const open = (name) => {
    month(now);
    go(name);
  };
  const status = db.hidden
    ? "Safe to spend"
    : f?.reviewHold
      ? "Check savings"
      : f?.free < 0
        ? "Cash shortfall"
        : "Safe to spend";
  return (
    <Shell top espresso>
      <Btn label={status} onPress={() => open("Safe")} style={panel}>
        <View style={s.split}>
          <Text color={muted}>{status}</Text>
          <ArrowUpRight color={gold} size={21} />
        </View>
        <Text b size={34} color={status === "Cash shortfall" ? red : white}>
          {f
            ? fmt(f.reviewHold ? f.balances : Math.abs(f.free))
            : "Set balance"}
        </Text>
        {f && !f.reviewHold && !db.hidden && (
          <Text size={14} color={muted}>
            {fmt(f.perDay)} a day
          </Text>
        )}
      </Btn>
      <Btn
        label="Accounts"
        onPress={() => open("Wallets")}
        style={{
          overflow: "hidden",
          borderRadius: 20,
          backgroundColor: "#efd5b9",
        }}
      >
        <Marble />
        <View
          style={{
            alignItems: "flex-start",
            padding: 15,
            minHeight: 125,
            justifyContent: "center",
          }}
        >
          <View
            style={{
              backgroundColor: "#fff4e3e6",
              padding: 11,
              borderRadius: 14,
              gap: 5,
              maxWidth: "90%",
            }}
          >
            <T b size={14}>
              {wallets.length === 1 ? wallets[0].name : "Accounts"}
            </T>
            <T b size={23}>
              {wallets.length
                ? fmt(major(sum(wallets.map((w) => balance(db, w.name)))))
                : "Set up accounts"}
            </T>
          </View>
        </View>
      </Btn>
      <View style={s.row}>
        <Button
          primary
          icon={Plus}
          label="Add expense"
          press={() => open("Entry")}
        />
        <Button icon={Receipt} label="Bills" press={() => open("Bills")} />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Btn
          outer={s.fill}
          label="Monthly budget"
          onPress={() => open("Budget")}
          style={[panel, { flex: 1 }]}
        >
          <Text b>Budget spent</Text>
          {!db.hidden && plan.budget > 0 ? (
            <Ring percent={Math.round((plan.spent * 100) / plan.budget)} />
          ) : (
            <Text color={gold}>
              {db.hidden ? "••••" : "Plan monthly limits →"}
            </Text>
          )}
        </Btn>
        <Btn
          outer={s.fill}
          label="Ask Penny"
          onPress={() => open("Companion")}
          style={[panel, { flex: 1, justifyContent: "space-between" }]}
        >
          <View style={s.split}>
            <Text b style={s.fill}>
              Ask Penny
            </Text>
            <ArrowUpRight color={white} />
          </View>
          <Sparkles color={gold} size={37} />
          <Text color={muted} size={14}>
            Get help with your plan
          </Text>
        </Btn>
      </View>
      <ReviewLink />
      <Alerts />
      <Reminders />
      {pendingRollover(db, today) && (
        <Line title="Review unused money" press={() => open("Rollover")} />
      )}
      {!demo && !!syncStatus && (
        <Text size={13} color={muted}>
          {syncStatus}
        </Text>
      )}
      <Line
        title="Daily overview"
        sub="Weekly pace, savings and reminders"
        icon={ChartColumn}
        press={() => nav.push("Home", { overview: true })}
      />
      <Line
        title="Recent activity"
        value="View all →"
        icon={Wallet}
        press={() => open("Activity")}
      />
      <Receipts
        rows={[...db.rows]
          .sort((a, b) => b.day.localeCompare(a.day))
          .slice(0, 3)}
      />
    </Shell>
  );
}
function ActivityDays({ month, rows }) {
  const [day, select] = React.useState(null);
  const dates = Array.from({ length: days(month) }, (_, i) =>
    stamp(month, i + 1),
  );
  const filtered = day ? rows.filter((row) => row.day === day) : rows;
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        {[null, ...dates].map((date) => {
          const selected = day === date;
          return (
            <Btn
              key={date || "all"}
              label={date ? short(date) : "All dates"}
              selected={selected}
              onPress={() => select(date)}
              style={[
                s.center,
                {
                  width: 44,
                  height: 64,
                  borderRadius: 14,
                  backgroundColor: selected ? gold : coffee,
                },
              ]}
            >
              {date && (
                <Text size={12} color={selected ? ink : muted}>
                  {asDate(date).toLocaleDateString("en-US", {
                    weekday: "short",
                  })}
                </Text>
              )}
              <Text b color={selected ? ink : white}>
                {date ? date.slice(-2) : "All"}
              </Text>
            </Btn>
          );
        })}
      </ScrollView>
      <Receipts rows={filtered.slice(0, 10)} />
      {filtered.length > 10 && (
        <Text color={muted}>
          Latest 10 shown · View all in Filters and analytics
        </Text>
      )}
    </>
  );
}
function Budget() {
  const { db, L, m, monthPicker, go, nav } = useApp(),
    fmt = useFigures();
  const [activity, set] = React.useState(false);
  return (
    <Shell espresso title="Budget">
      <Line title={monthName(m, true)} value="Change" press={monthPicker} />
      <Fade colors={["#493025", coffee]} style={panel}>
        <Text color={muted}>
          {L.remaining < 0 && !db.hidden ? "Over budget" : "Remaining budget"}
        </Text>
        <Text size={32} b>
          {fmt(Math.abs(L.remaining))}
        </Text>
        <Text>
          {fmt(L.spent)} of {fmt(L.budget)} spent
        </Text>
      </Fade>
      <View style={s.row}>
        <Button
          label="Manage plan"
          icon={ChartColumn}
          primary
          press={() => nav.push("Budget", { planner: true })}
        />
        <Button
          label="Templates"
          icon={Sparkles}
          press={() => go("Templates", { weekly: false })}
        />
      </View>
      <View style={s.row}>
        {["Categories", "Activity"].map((label, i) => (
          <Btn
            key={label}
            label={label}
            selected={activity === !!i}
            onPress={() => set(!!i)}
            outer={s.fill}
            style={{
              paddingVertical: 13,
              borderBottomWidth: 2,
              borderColor: activity === !!i ? gold : coffee,
            }}
          >
            <Text b color={activity === !!i ? gold : muted}>
              {label}
            </Text>
          </Btn>
        ))}
      </View>
      {activity ? (
        <>
          <Line title="Filters and analytics" press={() => go("Activity")} />
          <ActivityDays key={m} month={m} rows={L.rows} />
        </>
      ) : (
        L.used.map((spent, i) => (
          <View key={i}>
            <Line
              title={db.names[i]}
              sub={"Limit · " + fmt(L.limits[i])}
              value={fmt(spent)}
              icon={catIcon(i, db.names.length)}
              press={() => go("Category", { i })}
            />
            {!db.hidden && (
              <View
                style={{ height: 5, borderRadius: 8, backgroundColor: coffee }}
              >
                <View
                  style={{
                    height: 5,
                    borderRadius: 8,
                    width:
                      Math.max(
                        0,
                        Math.min(
                          100,
                          spent > 0 && !L.limits[i]
                            ? 100
                            : (100 * spent) / (L.limits[i] || 1),
                        ),
                      ) + "%",
                    backgroundColor: spent > L.limits[i] ? red : gold,
                  }}
                />
              </View>
            )}
          </View>
        ))
      )}
    </Shell>
  );
}
function Goals() {
  const { db, go, nav } = useApp(),
    fmt = useFigures(),
    width = Math.min(330, useWindowDimensions().width - 76);
  return (
    <Shell espresso title="Savings">
      <Text color={muted}>Total saved</Text>
      <Text b size={35}>
        {fmt(sum(db.goals.map(saved)))}
      </Text>
      <View style={s.row}>
        <Button
          primary
          label="Add goal"
          icon={Plus}
          press={() => go("GoalForm")}
        />
        <Button label="Debts" icon={Landmark} press={() => go("Debts")} />
      </View>
      {db.goals.length ? (
        <ScrollView
          horizontal
          snapToInterval={width + 12}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingVertical: 12 }}
        >
          {db.goals.map((g) => {
            const percent = Math.round((100 * saved(g)) / g.target);
            return (
              <Btn
                key={g.id}
                label={"View goal · " + g.name}
                onPress={() => go("Goal", { id: g.id })}
              >
                <Fade
                  colors={["#9a613b", "#543020"]}
                  style={[
                    panel,
                    { width, minHeight: 280, justifyContent: "space-between" },
                  ]}
                >
                  <View style={s.split}>
                    <Text size={25} b style={s.fill}>
                      {g.name}
                    </Text>
                    <ArrowUpRight color={white} />
                  </View>
                  {!db.hidden && (
                    <View
                      style={{
                        height: 155,
                        justifyContent: "flex-end",
                        backgroundColor: "#261710",
                        borderRadius: 20,
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          height: Math.max(0, Math.min(100, percent)) + "%",
                          backgroundColor: "#f4c274",
                          borderRadius: 18,
                        }}
                      />
                      <View
                        style={{
                          position: "absolute",
                          bottom: 10,
                          right: 10,
                          backgroundColor: gold,
                          borderRadius: 14,
                          padding: 12,
                        }}
                      >
                        <T b size={24}>
                          {percent}%
                        </T>
                      </View>
                    </View>
                  )}
                  <Text b>
                    {fmt(saved(g))} of {fmt(g.target)}
                  </Text>
                </Fade>
              </Btn>
            );
          })}
        </ScrollView>
      ) : (
        <View style={panel}>
          <Target color={gold} size={47} />
          <Text b size={22}>
            What are you saving for?
          </Text>
          <Text color={muted}>Add a goal to track your contributions.</Text>
        </View>
      )}
      <Line
        title="Protected savings"
        icon={ShieldCheck}
        press={() => go("Wallets", { reserves: true })}
      />
      <Line
        title="Savings automation"
        icon={Sparkles}
        press={() => go("Rules")}
      />
      <Line title="Wish list" icon={Target} press={() => go("Wishes")} />
      <Line
        title="All savings tools"
        press={() => nav.push("Goals", { planner: true })}
      />
    </Shell>
  );
}
export const espressoScreens = { Home, Budget, Goals };
