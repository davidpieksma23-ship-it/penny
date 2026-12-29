import { activeLock } from "./guardLogic";
import { funding } from "./financialDecisions";
import { ReceiptCat } from "./ReceiptCat";
import { palette } from "./ui";
import { ReviewLink } from "./Advisor";
import { Arrive } from "./Motion";
import { pendingRollover } from "./rolloverLogic";
import { Banner, Tiles } from "./Panels";
import { Tour } from "./Tour";
import { tourSteps } from "./tourSteps";
import { Directory } from "./Hub";
import { homeActions } from "./tasks";

import { Pace, Alerts, Reminders, CategoryView } from "./Depth";
import React, { useState } from "react";
import { View } from "react-native";
import { Insights } from "./Breakdown";
import * as I from "lucide-react-native";
import { Print, Figure, colors as c, Strip, Summary } from "./Paper";
import {
  Shell,
  Sheet,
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
import { cashWeek, weeklyFunding, week } from "./depthLogic";
import { major, balance, cents, separateHold } from "./wallet";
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
  const suggested = db.suggestPercent
    ? funding(db, now, today, db.suggestPercent).savings
    : 0;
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
          moreRef={targets.tools}
          budgetRef={targets.budget}
          tourScroll={scroll}
          addRef={targets.add}
        >
          <Arrive skip={tour}>
            <Btn label="Ask Penny" onPress={() => open("Companion")}>
              <View style={s.split}>
                <View style={s.fill}>
                  <H size={24} c={palette.dark ? palette.ink : palette.heading}>
                    Hi, {db.nickname || db.name || "Friend"}!
                  </H>
                  <T c={palette.dark ? palette.ink : palette.heading}>Ask Penny →</T>
                </View>
                {db.showPenny !== false && (
                  <Arrive kind="pop" skip={tour} delay={180}>
                    {palette.id === "original" ? (
                      <Print id="peek" max={115} />
                    ) : (
                      <ReceiptCat size={compact ? 56 : 68} />
                    )}
                  </Arrive>
                )}
              </View>
            </Btn>
          </Arrive>
          <Arrive skip={tour} delay={70}>
            <View
              style={{
                backgroundColor: palette.tones[0],
                padding: 16,
                borderRadius: 22,
                gap: 5,
              }}
              ref={targets.safe}
              collapsable={false}
            >
              <Btn
                label={
                  !db.hidden && f?.reviewHold
                    ? "Check savings"
                    : !db.hidden && f?.free < 0
                      ? f?.flexible
                        ? "Cash shortfall"
                        : "Shortfall before payday"
                      : "Safe to spend"
                }
                onPress={() => open("Safe")}
              >
                <T b size={24}>
                  {!db.hidden && f?.reviewHold
                    ? "Check savings"
                    : !db.hidden && f?.free < 0
                      ? f?.flexible
                        ? "Cash shortfall"
                        : "Shortfall before payday"
                      : "Safe to spend"}
                </T>
                <Figure size={44}>
                  {db.hidden
                    ? "••••"
                    : f
                      ? money(f.reviewHold ? f.balances : Math.abs(f.free))
                      : "Set balance"}
                </Figure>
                <T style={{ textDecorationLine: "underline" }}>
                  {f?.reviewHold && !db.hidden
                    ? "Spending balance · Review savings"
                    : f
                      ? "See the breakdown"
                      : "Set up your accounts"}
                </T>
              </Btn>
              {f && !db.hidden && !f.reviewHold && (
                <View style={[s.split, { flexWrap: "wrap" }]}>
                  <T b>{money(f.perDay, true)} a day</T>
                  <Link
                    title={
                      f.flexible
                        ? money(round(f.perDay * 7), true) + " a week"
                        : f.count + (f.count === 1 ? " day left" : " days left")
                    }
                    press={() => open(f.flexible ? "WeeklyPlan" : "Forecast")}
                  />
                </View>
              )}
            </View>
          </Arrive>
          <Arrive
            skip={tour}
            delay={145}
            kind="slide"
            style={{
              padding: 12,
              backgroundColor: palette.tones[3],
              borderRadius: 20,
            }}
          >
            {f?.reviewHold && !db.hidden ? (
              <T>Daily guide paused until you check your savings.</T>
            ) : (
              <Pace />
            )}
          </Arrive>
          {!demo &&
            !!syncStatus &&
            syncStatus !== "Backed up to Penny Cloud" && (
              <T size={14} c={palette.dark ? palette.ink : palette.heading}>
                {syncStatus}
              </T>
            )}
          {suggested > 0 && (
            <Row
              title={"Protect " + money(suggested) + "?"}
              sub={db.suggestPercent + "% savings rule · Review split"}
              press={() => open("Payday")}
            />
          )}
          {activeLock(db) && (
            <Row
              icon={I.ShieldCheck}
              title="Check before paying"
              sub="Penny Guard · Monthly plan locked"
              press={() => open("PennyGuard")}
            />
          )}
          <ReviewLink />
          <H size={21} c={palette.dark ? palette.ink : palette.heading}>
            Quick actions
          </H>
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
                  outer={{ flex: 1 }}
                  onPress={() => open(route)}
                  style={{
                    padding: compact ? 6 : 9,
                    borderRadius: 18,
                    gap: 5,
                    backgroundColor: [
                      palette.tones[0],
                      palette.tones[2],
                      palette.tones[1],
                      palette.tones[3],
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
                  <T b size={15} adjustsFontSizeToFit numberOfLines={1}>
                    {title}
                  </T>
                </Btn>
              );
            })}
          </View>
          {pendingRollover(db, today) && (
            <Row
              title="Review unused money"
              sub="Rollover approval pending"
              press={() => open("Rollover")}
            />
          )}
          {f?.bills
            ?.filter((b) => b.date <= later(today, 1))
            .slice(0, 1)
            .map((b) => (
              <Row
                key={b.id}
                title={b.name}
                sub={(b.date < today ? "Overdue · " : "Due · ") + short(b.date)}
                press={() =>
                  go("Bills", {
                    billId: b.id,
                    period: b.date.slice(0, 7),
                    occurrence: b.occurrence,
                  })
                }
              />
            ))}
          <Alerts />
          <Reminders />
          <H size={20} c={palette.dark ? palette.ink : palette.heading}>
            Recent activity
          </H>
          {[...db.rows]
            .sort((a, b) => b.day.localeCompare(a.day))
            .slice(0, 3)
            .map((t) => (
              <Row
                key={t.id}
                title={t.name}
                sub={short(t.day)}
                value={
                  db.hidden
                    ? "••••"
                    : (t.to ? "↔ " : t.refund || t.cat === -1 ? "+" : "−") +
                      money(t.amount, true)
                }
                press={() => go("Details", { id: t.id })}
              />
            ))}
          {!db.rows.length && (
            <T c={palette.dark ? palette.ink : palette.heading}>Tap Add to record your first transaction.</T>
          )}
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
function SavingsCheck({ f }) {
  const { db, save, money, go } = useApp();
  const [name, edit] = useState(""),
    [choice, select] = useState(null);
  const amount = cents(f.reviewHold);
  const existing = db.wallets.filter(
    (w) => !w.spendable && !w.archived && balance(db, w.name) >= amount,
  );
  const wallet = existing.find((w) => w.id === choice);
  const patch = choice !== null && separateHold(db, amount, name, choice);
  const after = round(f.free + f.reviewHold);
  return (
    <View
      style={{
        gap: 12,
        backgroundColor: palette.tones[0],
        borderRadius: 20,
        padding: 16,
      }}
    >
      <H size={21}>Where is {money(f.reviewHold)} saved?</H>
      <T>
        Penny is reserving this amount inside {money(f.balances)} of spending
        money. If you keep it separately, choose its account below. This only
        corrects Penny’s records.
      </T>
      {existing.map((w) => (
        <Row
          key={w.id}
          title={w.name}
          sub="Already recorded"
          value={money(major(balance(db, w.name)))}
          press={() => select(w.id)}
        />
      ))}
      <Row title="Add a separate savings account" press={() => select("")} />
      {choice === "" && (
        <Field
          label="New savings account name"
          value={name}
          set={edit}
          maxLength={50}
        />
      )}
      {choice === "" && name.trim() && !patch && (
        <T>That name is in use. Check Accounts before adding savings.</T>
      )}
      {!!patch && (
        <>
          <T>
            {wallet
              ? "Keep the existing " + wallet.name + " balance unchanged."
              : "Add " +
                name.trim() +
                " with " +
                money(f.reviewHold) +
                " only if it’s missing from Penny."}{" "}
            Remove the duplicate hold from spending money.
          </T>
          <T b>
            {after >= 0 ? "Safe to spend" : "Remaining shortfall"} ·{" "}
            {money(Math.abs(after))}
          </T>
          <Action
            title="Confirm correction"
            press={() =>
              save((current) =>
                current === db
                  ? separateHold(current, amount, name, choice)
                  : null,
              )
            }
          />
        </>
      )}
      <Link
        title="Review or edit reserves instead"
        press={() => go("Wallets", { reserves: true })}
      />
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
          !db.hidden && f?.reviewHold
            ? "Check savings"
            : !db.hidden && f?.free < 0
              ? f?.flexible
                ? "Cash shortfall"
                : "Shortfall before payday"
              : "Safe to spend"
        }
      />
      {!!f?.reviewHold && !db.hidden && <SavingsCheck f={f} />}
      {f ? (
        <Summary f={f} money={money} manage />
      ) : (
        <T>
          Confirm your account balance and set a payday to see your daily guide.
        </T>
      )}
      {f && (
        <Action
          icon={I.Calculator}
          title="Purchase simulator"
          press={() => go("Simulation")}
        />
      )}
      {(!f?.reviewHold || db.hidden) && (
        <Row
          icon={I.ShieldCheck}
          title={f ? "Manage savings & reserves" : "Accounts and reserves"}
          press={() => go("Wallets", { reserves: !!f })}
        />
      )}
      {!f && (
        <Action title="Set payday" press={() => go("Income", { edit: true })} />
      )}
      <Row
        icon={I.TrendingUp}
        title="Cash-flow forecast"
        press={() => go("Forecast")}
      />
    </Shell>
  );
}
function Budget() {
  const { db, L, m, now, today, go, money, monthPicker } = useApp(),
    cash = m === now ? cashWeek(db, today) : null,
    funding = cash
      ? weeklyFunding(
          cash,
          cash.amounts,
          cash.active ? db.weekPlan.savingMinor : 0,
        )
      : null,
    [adjust, show] = useState(false),
    [mode, set] = useState(cash ? 0 : 1),
    savedWeek =
      !mode &&
      m === now &&
      db.weekPlan &&
      db.weekPlan.start <= today &&
      later(db.weekPlan.start, 6) >= today
        ? db.weekPlan
        : null,
    actual = savedWeek ? week(db, savedWeek.start) : null,
    end = m === now ? today : stamp(m, 31),
    start = later(end, -6);
  return (
    <Shell brand>
      <H>Budget</H>
      <Row
        title="Spending by category"
        value={monthName(m, true)}
        press={monthPicker}
      />

      <Chips items={["Weekly", "Monthly"]} index={mode} change={set} />
      <Row
        icon={I.Sparkles}
        title="Budget templates"
        sub={
          !mode && m !== now
            ? "Generate a monthly plan"
            : "Generate a split with Penny"
        }
        press={() => go("Templates", { weekly: !mode && m === now })}
        style={{ backgroundColor: palette.tones[3], borderRadius: 18 }}
      />
      {mode === 1 && (
        <View
          style={{
            padding: 15,
            backgroundColor: palette.tones[0],
            gap: 7,
            borderRadius: 20,
          }}
        >
          <T b>{L.remaining < 0 ? "Over budget" : "Remaining budget"}</T>
          <Figure size={30}>{money(Math.abs(L.remaining))}</Figure>
          <Progress
            ratio={L.budget ? L.spent / L.budget : L.spent > 0 ? 1 : 0}
          />
          <T>
            {money(L.spent)} of {money(L.budget)} spent
          </T>
          {L.reserve > 0 && <T b>Savings target · {money(L.reserve)}</T>}
        </View>
      )}
      {savedWeek && !cash && (
        <T>
          Saved targets · {short(savedWeek.start)} –{" "}
          {short(later(savedWeek.start, 6))}
        </T>
      )}
      {!!savedWeek?.savingMinor && (
        <T b>Weekly savings target · {money(major(savedWeek.savingMinor))}</T>
      )}
      {!cash && !mode && !savedWeek && (
        <T>
          {short(start)} – {short(end)} · Seven-day share of monthly limits
        </T>
      )}
      {!!cash && !mode && (
        <>
          <View
            style={{
              backgroundColor: palette.tones[2],
              padding: 16,
              borderRadius: 20,
              gap: 8,
            }}
          >
            <T b size={21}>
              Weekly guide · {money(major(cash.guide), true)}
            </T>
            <T>
              Spendable money after bills due now and reserves, spread over{" "}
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
        const amount = actual
          ? major(actual.categories[i])
          : cash && !mode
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
        const cap = savedWeek
          ? major(savedWeek.amounts[i] || 0)
          : cash && !mode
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
              go(
                "Category",
                mode
                  ? { i }
                  : {
                      i,
                      start: savedWeek?.start || (cash ? cash.start : start),
                      cap,
                      flexible: !!cash,
                    },
              )
            }
            style={[
              s.row,
              {
                minHeight: 51,
                padding: 9,
                borderRadius: 16,
                backgroundColor: [
                  palette.tones[1],
                  palette.tones[0],
                  palette.tones[2],
                  palette.tones[3],
                  palette.tones[4],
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
      <Action title="Adjust budget" press={() => show(true)} />
      {adjust && (
        <Sheet title="Adjust budget" close={() => show(false)}>
          <Row
            title={cash ? "Edit cash plan" : "Edit monthly plan"}
            sub="Income and category limits"
            press={() => {
              show(false);
              go("Income", { edit: true });
            }}
          />
          <Row
            title="Move budget limits"
            sub="Reallocate without moving cash"
            press={() => {
              show(false);
              go("Move");
            }}
          />
          <Row
            title="Preview plan changes"
            sub="Try an adjustment with Penny"
            press={() => {
              show(false);
              go("Advisor", { tab: "plan" });
            }}
          />
          <Row
            title="Budget settings"
            sub="Currency and categories"
            press={() => {
              show(false);
              go("Settings", { page: "Budget" });
            }}
          />
        </Sheet>
      )}
      <H size={21}>Planning</H>
      {(L.used.some((v, i) => v > L.limits[i]) ||
        L.remaining < 0 ||
        funding?.unassigned < 0 ||
        forecast(db, today)?.free < 0) && (
        <Row
          title="Recovery plan"
          sub="Review gaps in your plan"
          press={() => go("Recovery")}
        />
      )}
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
          ["Envelopes", "Category balances", () => go("Envelopes"), I.Wallet],
        ]}
      />
      {m === now && (
        <Row
          title="Penny Guard"
          sub={
            activeLock(db)
              ? "Check payment or manage lock"
              : "Check a payment or lock this month"
          }
          press={() => go("PennyGuard")}
        />
      )}
      <Row title="Budget check-in" press={() => go("Advisor")} />
    </Shell>
  );
}
function Goals() {
  const { compact } = useLayoutScale();
  const { db, go, money, today } = useApp();
  const funds = forecast(db, today);
  return (
    <Shell brand>
      <View style={s.row}>
        <Print id="goals" max={160} label="Savings goals" />
        <Print id="face" max={85} />
      </View>
      <Chips
        items={["Savings", "Debts"]}
        index={0}
        change={(i) => i && go("Debts")}
      />
      <T b size={20}>
        Total saved · {money(sum(db.goals.map(saved)))}
      </T>
      {!db.goals.length && (
        <T>Choose a target and track each contribution here.</T>
      )}
      {db.goals.map((g) => (
        <Btn
          key={g.id}
          label={"View goal · " + g.name}
          onPress={() => go("Goal", { id: g.id })}
          style={{
            marginVertical: 3,
            padding: compact ? 12 : 20,
            gap: compact ? 7 : 14,
            borderWidth: 2,
            borderRadius: 25,
            backgroundColor: palette.tones[3],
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
      ))}
      <Action title="Add a Savings Goal" press={() => go("GoalForm")} />
      <Row
        title="Protected savings"
        value={funds && !db.hidden ? money(funds.savings) : undefined}
        press={() => go("Wallets", { reserves: true })}
      />
      <Row
        title="Savings automation"
        sub={db.suggestPercent ? db.suggestPercent + "% of income" : "Off"}
        press={() => go("Rules")}
      />
      <Row
        title="Wish list"
        value={String(db.wishes?.length || 0)}
        press={() => go("Wishes")}
      />
      <Row
        title="Savings near you"
        sub="Compare local options"
        press={() => go("Advisor", { tab: "savings" })}
      />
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
  Directory,
};
