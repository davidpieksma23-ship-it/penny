import { Arrive } from "./Motion";
import { pendingRollover } from "./rolloverLogic";
import { Banner, Tiles } from "./Panels";
import { Tour } from "./Tour";
import { tourSteps } from "./tourSteps";
import { findTasks, groups, homeActions } from "./tasks";
import { ReviewLink } from "./Advisor";
import { Pace, Alerts, Reminders, CategoryView } from "./Depth";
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
import { cashWeek, weeklyFunding } from "./depthLogic";
import { major } from "./wallet";
import { short } from "./data";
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
  const {
      db,
      today,
      month,
      now,
      go,
      money,
      tour,
      finishTour,
      syncStatus,
      demo,
    } = useApp(),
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
        <Shell
          top
          budgetRef={targets.budget}
          tourScroll={scroll}
          addRef={targets.add}
        >
          <Arrive skip={tour}>
            <Btn label="Ask Penny" onPress={() => open("Companion")}>
              <View style={s.split}>
                <View style={s.fill}>
                  <H size={24}>Hi, {db.nickname || db.name || "Friend"}!</H>
                  <T>Ask Penny →</T>
                </View>
                {db.showPenny !== false && (
                  <Arrive kind="pop" skip={tour} delay={180}>
                    <Print id="peek" max={115} />
                  </Arrive>
                )}
              </View>
            </Btn>
          </Arrive>
          <Arrive skip={tour} delay={70}>
            <Btn
              style={{
                backgroundColor: "#ffeba1",
                padding: 16,
                borderRadius: 22,
                gap: 5,
              }}
              targetRef={targets.safe}
              label={
                !db.hidden && f?.free < 0
                  ? f?.flexible
                    ? "Cash shortfall"
                    : "Shortfall before payday"
                  : "Safe to spend"
              }
              onPress={() => open("Safe")}
            >
              <T b size={24}>
                {!db.hidden && f?.free < 0
                  ? f?.flexible
                    ? "Cash shortfall"
                    : "Shortfall before payday"
                  : "Safe to spend"}
              </T>
              <Figure size={44}>
                {db.hidden
                  ? "••••"
                  : f
                    ? money(Math.abs(f.free))
                    : "Set balance"}
              </Figure>
              {f && !db.hidden && (
                <T b size={18}>
                  {money(f.perDay, true)} a day ·{" "}
                  {f.flexible
                    ? money(round(f.perDay * 7), true) + " a week"
                    : f.count + (f.count === 1 ? " day left" : " days left")}
                </T>
              )}
              <T style={{ textDecorationLine: "underline" }}>
                {f ? "See the breakdown" : "Set up your accounts"}
              </T>
            </Btn>
          </Arrive>
          <Arrive
            skip={tour}
            delay={145}
            kind="slide"
            style={{
              padding: 12,
              backgroundColor: "#e9d8ff",
              borderRadius: 20,
            }}
          >
            <Pace />
          </Arrive>
          {!demo && !!syncStatus && <T size={14}>{syncStatus}</T>}
          <H size={21}>Quick actions</H>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {homeActions.map(([key, title, route], i) => {
              const Icon = [
                I.Landmark,
                I.ChartNoAxesColumn,
                I.ReceiptText,
                I.LayoutGrid,
              ][i];
              return (
                <Btn
                  key={key}
                  targetRef={targets[key]}
                  label={title}
                  outer={{ flexBasis: "46%", flexGrow: 1 }}
                  onPress={() => open(route)}
                  style={{
                    padding: compact ? 10 : 14,
                    borderRadius: 18,
                    gap: 5,
                    backgroundColor: [
                      "#ffeba1",
                      "#ccecff",
                      "#ffd4e1",
                      "#e9d8ff",
                    ][i],
                  }}
                >
                  <Arrive
                    skip={tour}
                    delay={215 + i * 48}
                    kind="pop"
                    style={{ alignSelf: "flex-start" }}
                  >
                    <Icon size={24} />
                  </Arrive>
                  <T b size={17}>
                    {title}
                  </T>
                </Btn>
              );
            })}
          </View>
          <Alerts />
          <Reminders />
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
      <Print
        id="safe"
        label={
          !db.hidden && f?.free < 0
            ? f?.flexible
              ? "Cash shortfall"
              : "Shortfall before payday"
            : "Safe to spend"
        }
      />
      {f ? (
        <Summary f={f} money={money} />
      ) : (
        <T>
          Confirm your account balance and set a payday to see your daily guide.
        </T>
      )}
      {f && (
        <Row title="Review bills and subscriptions" press={() => go("Bills")} />
      )}
      <Row
        title={f ? "Manage savings and reserves" : "Accounts and reserves"}
        press={() => go("Wallets", { reserves: !!f })}
      />
      {!f && (
        <Action title="Set payday" press={() => go("Income", { edit: true })} />
      )}
      {f && <Action title="Simulate purchase" press={() => go("Simulation")} />}
      <Link
        title={f?.flexible ? "Cash forecast" : "Payday forecast"}
        press={() => go("Forecast")}
      />
    </Shell>
  );
}
function Budget() {
  const { db, L, m, now, today, go, money, monthPicker } = useApp(),
    cash = m === now ? cashWeek(db, today) : null,
    funding = cash ? weeklyFunding(cash, cash.amounts) : null,
    [mode, set] = useState(cash ? 0 : 1),
    end = m === now ? today : stamp(m, 31),
    start = later(end, -6);
  return (
    <Shell brand>
      <Banner title="Budget" hint={monthName(m, true)} art="calendarCat" />
      <Tiles
        items={[
          [
            "Rollover",
            pendingRollover(db, today)
              ? "Approval needed"
              : db.rollFrom
                ? "Review savings"
                : "Save unused money",
            () => go("Rollover"),
            I.RefreshCw,
          ],
          [
            "Envelopes",
            "Balances and calendar",
            () => go("Envelopes"),
            I.Wallet,
          ],
        ]}
      />
      <Row title="Budget check-in" press={() => go("Advisor")} />
      <Row
        title={cash ? "Edit cash plan" : "Edit monthly plan"}
        sub={
          cash
            ? "Coverage period and monthly targets"
            : "Income and category limits"
        }
        icon={I.SlidersHorizontal}
        press={() => go("Income", { edit: true })}
      />
      <Row
        title="Spending by category"
        value={monthName(m, true)}
        press={monthPicker}
      />

      <Chips items={["Weekly", "Monthly"]} index={mode} change={set} />
      {!!cash && !mode && (
        <>
          <View
            style={{
              backgroundColor: "#ccecff",
              padding: 16,
              borderRadius: 20,
              gap: 8,
            }}
          >
            <T b size={21}>
              Weekly guide · {money(major(cash.guide), true)}
            </T>
            <T>
              Spendable money after bills and reserves, spread over{" "}
              {db.coverageWeeks || 4} weeks. Record payments when they arrive to
              update this guide.
            </T>
            <T b>
              {cash.active ? "Saved targets" : "Suggested targets"} ·{" "}
              {short(cash.start)} – {short(later(cash.start, 6))}
            </T>
            <T>
              {cash.active
                ? "Saved targets stay fixed until you edit them."
                : "Targets include today’s spending plus an equal share of the guide. Save a plan to keep them fixed."}
            </T>
            {cash.active && (
              <T b>
                {money(major(funding.unused), true)} left in saved targets ·{" "}
                {money(major(Math.abs(funding.unassigned)), true)}{" "}
                {funding.unassigned < 0 ? "over available cash" : "unassigned"}
              </T>
            )}
          </View>
          <Action
            title={cash.active ? "Edit weekly targets" : "Set weekly targets"}
            press={() => go("WeeklyPlan")}
          />
        </>
      )}
      {L.used.map((v, i) => {
        if (i === db.names.length - 1) return null;
        const Icon = catIcon(i, db.names.length);
        const amount =
          cash && !mode
            ? major(cash.spent.categories[i])
            : mode
              ? v
              : sum(
                  db.rows
                    .filter(
                      (t) =>
                        !t.to && t.cat === i && t.day >= start && t.day <= end,
                    )
                    .map((t) => (t.refund ? -t.amount : t.amount)),
                );
        const cap =
          cash && !mode
            ? major(cash.amounts[i] || 0)
            : mode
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
            onPress={() =>
              cash && !mode ? go("WeeklyPlan") : go("Category", { i })
            }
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
      {(!cash || mode === 1) && (
        <Action title="Move money" press={() => go("Move")} />
      )}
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
            label={"View goal · " + g.name}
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
            <View style={s.split}>
              <T b>{Math.round((saved(g) * 100) / g.target)}%</T>
              <T b>View goal →</T>
            </View>
          </Btn>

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
        </>
      )}
      {!query.trim() && !expanded ? (
        <>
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
