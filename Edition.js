import { Banner, Tiles } from "./Panels";
import { Tour } from "./Tour";
import { tourSteps } from "./tourSteps";
import { findTasks, groups } from "./tasks";
import { ReviewLink } from "./Advisor";
import { Pace, Alerts, Reminders, CategoryView, FloatingPenny } from "./Depth";
import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import * as I from "lucide-react-native";
import { Print, Figure, colors as c, Strip, Summary } from "./Paper";
import {
  Shell,
  Row,
  Field,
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
  const targets = React.useMemo(
    () =>
      Object.fromEntries(tourSteps.map(([key]) => [key, React.createRef()])),
    [],
  );
  const scroll = React.useRef();
  const { db, today, month, now, go, money, tour, finishTour } = useApp(),
    f = forecast(db, today);
  function open(route) {
    month(now);
    go(route);
  }
  return (
    <View style={s.fill}>
      <View
        style={s.fill}
        importantForAccessibility={tour ? "no-hide-descendants" : "auto"}
        accessibilityElementsHidden={tour}
        pointerEvents={tour ? "none" : "auto"}
      >
        <Shell top tourScroll={scroll} addRef={targets.add}>
          <Btn label="Ask Penny" onPress={() => open("Companion")}>
            <FloatingPenny paused={tour}>
              <View style={s.split}>
                <View style={s.fill}>
                  <H size={24}>Hi, {db.nickname || db.name || "Friend"}!</H>
                  <T>Here’s your money at a glance.</T>
                </View>
                {db.showPenny !== false && <Print id="peek" max={115} />}
              </View>
            </FloatingPenny>
          </Btn>
          <Btn
            style={{
              backgroundColor: "#ffeba1",
              padding: 16,
              borderRadius: 22,
              gap: 5,
            }}
            targetRef={targets.safe}
            label="Safe to spend"
            onPress={() => open(f ? "Safe" : "Wallets")}
          >
            <T b size={24}>
              Safe to spend
            </T>
            <Figure size={44}>
              {db.hidden ? "••••" : f ? money(f.free) : "Set balance"}
            </Figure>
            {f && !db.hidden && (
              <T b size={18}>
                {money(f.perDay)} a day · {f.count} days left
              </T>
            )}
            <T style={{ textDecorationLine: "underline" }}>
              How it’s calculated
            </T>
          </Btn>
          <View
            style={{
              padding: 12,
              backgroundColor: "#e9d8ff",
              borderRadius: 20,
            }}
          >
            <Pace />
          </View>
          <TaskShortcuts home targets={targets} />
          <View style={s.split}>
            {[I.Wallet, I.Landmark, I.ChartNoAxesColumn].map((Icon, i) => (
              <Btn
                key={i}
                targetRef={[targets.budget, targets.accounts][i]}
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

          <Row
            title="Payday forecast"
            icon={I.CalendarDays}
            press={() => open("Forecast")}
          />
          <Alerts />
          <Reminders />
          <Strip
            Icon={I.Mic}
            title="Talk to Penny"
            on={() => open("Companion")}
            value=" "
          />
          <ReviewLink />
        </Shell>
      </View>
      {tour && (
        <Tour
          targets={targets}
          scroll={scroll}
          finish={() => {
            scroll.current?.scrollTo({ y: 0, animated: false });
            finishTour();
          }}
        />
      )}
    </View>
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
      <Banner title="Budget" hint={monthName(m, true)} art="calendarCat" />
      <TaskShortcuts />
      <View style={s.wrap}>
        <Action light title="Envelopes" press={() => go("Envelopes")} />
        <Link title="Check-in" press={() => go("Advisor")} />
      </View>
      <Row
        title="Edit monthly plan"
        sub="Income and category limits"
        icon={I.SlidersHorizontal}
        press={() => go("Income", { edit: true })}
      />
      <Row
        title="Spending by category"
        value={monthName(m, true)}
        press={monthPicker}
      />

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
            style={[
              s.row,
              {
                minHeight: 51,
                padding: 9,
                borderRadius: 16,
                backgroundColor: [
                  "#ffd4e1",
                  "#ffeba1",
                  "#ccecff",
                  "#e9d8ff",
                  "#d6f3df",
                ][i % 5],
              },
            ]}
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
      <Action title="Move money" press={() => go("Move")} />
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
              backgroundColor: "#e9d8ff",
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
          <Action title="View goal" press={() => go("CheckIn", { id: g.id })} />
          {db.goals.length > 1 && (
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
          )}
          <Action
            light
            title="Goal history"
            press={() => go("Goal", { id: g.id })}
          />
        </>
      )}
      <Action title="Add a Savings Goal" press={() => go("GoalForm")} />
      <Action light title="Debt planner" press={() => go("Debts")} />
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
      <Action
        light
        title={db.still ? "Motion off" : "Motion on"}
        press={() => save({ still: !db.still })}
      />
      <Action title="Try Penny" press={() => go("Companion")} />
      <Link
        title="Penny’s world"
        press={() => go("Studio", { detail: true })}
      />
    </Shell>
  );
}
function TaskShortcuts({ home = false, targets }) {
  const { go, month, now, db } = useApp();
  return (
    <View style={s.stack}>
      <View style={s.split}>
        <H size={21}>{home ? "Quick actions" : "Budget tools"}</H>
        <Link
          targetRef={targets?.tools}
          title="All tools"
          press={() => go("Directory")}
        />
      </View>
      <View style={s.row}>
        {[
          [I.ReceiptText, "Bills", "Bills", c[0]],
          [I.RefreshCw, "Rollover", "Rollover", c[3]],
        ].map(([Icon, title, route, bg]) => (
          <Btn
            key={route}
            targetRef={targets?.[route]}
            outer={s.fill}
            label={title}
            onPress={() => {
              if (home) month(now);
              go(route);
            }}
            style={{
              backgroundColor: bg,
              borderRadius: 17,
              padding: 13,
              gap: 5,
            }}
          >
            <Icon size={23} />
            <T b size={18}>
              {title}
            </T>
            <T size={14}>
              {route === "Bills"
                ? "Add or track"
                : db.rollFrom
                  ? "On · View limits"
                  : "Carry limits over"}
            </T>
          </Btn>
        ))}
      </View>
    </View>
  );
}
function Directory() {
  const { go, demo } = useApp();
  const [query, search] = useState(""),
    [expanded, toggle] = useState(null);
  const matches = findTasks(query);
  return (
    <Shell title="All tools">
      <Field
        icon={I.Search}
        label="What do you want to do?"
        placeholder="Try rent, rollover or savings"
        value={query}
        set={search}
      />
      {!matches.length && (
        <>
          <T>No matching tools. Try a shorter word.</T>
          <Link title="Show all tools" press={() => search("")} />
        </>
      )}
      {!query.trim() && !expanded ? (
        <>
          <Banner
            title="Penny tools"
            hint="Choose a task or search by name."
            art="face"
          />
          <Tiles
            items={groups.map(([name, hint], i) => [
              name,
              hint,
              () => toggle(name),
              [
                I.Wallet,
                I.ReceiptText,
                I.ArrowRightLeft,
                I.PiggyBank,
                I.ChartNoAxesColumn,
                I.Settings,
              ][i],
            ])}
          />
          <Action light title="Ask Penny" press={() => go("Companion")} />
        </>
      ) : (
        <>
          <Link
            title="All categories"
            press={() => {
              search("");
              toggle(null);
            }}
          />
          {matches
            .filter(([name]) => query.trim() || expanded === name)
            .map(([name, hint, items]) => (
              <View key={name} style={s.stack}>
                <Banner title={name} hint={hint} tone={2} />
                {items
                  .filter(
                    ([, route]) =>
                      !demo ||
                      !["Backup", "Household", "ImportCSV"].includes(route),
                  )
                  .map(([title, route, , params]) => (
                    <Row
                      key={title}
                      title={title}
                      press={() => go(route, params)}
                    />
                  ))}
              </View>
            ))}
        </>
      )}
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
  Directory,
};
