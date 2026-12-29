import { Banner, Panel as Tint } from "./Panels";
import {
  Columns,
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import React, { useState } from "react";
import { View, Switch } from "react-native";
import {
  Lock,
  CalendarDays,
  Coins,
  ShieldCheck,
  ArrowRight,
  Zap,
  Clock,
  Wallet,
  Plus,
  Trash2,
  Umbrella,
} from "lucide-react-native";
import {
  useApp,
  s,
  Shell,
  T,
  H,
  Row,
  Btn,
  Action,
  Field,
  Chips,
  Link,
  ink,
  white,
  gray,
  red,
} from "./ui";
import {
  Panel,
  Big,
  Art,
  Graph,
  teal,
  black,
  peach,
  cream,
  pink,
  Notch,
} from "./Scenes";
import { Penny } from "./Penny";
import {
  sum,
  forecast,
  stamp,
  shift,
  short,
  round,
  valid,
  monthName,
  uid,
  ledger,
} from "./data";
import { major, cents, balance } from "./wallet";
import { later, outlook, recap } from "./projections";
import {
  funding,
  applySplit,
  recovery,
  stress,
  worth,
} from "./financialDecisions";

function Line({ label, value, Icon = Coins }) {
  return (
    <View style={s.row}>
      <Icon color={ink} size={20} />
      <T b size={16} style={s.fill}>
        {label}
      </T>
      <T b size={16} style={{ maxWidth: "53%" }}>
        {value}
      </T>
    </View>
  );
}
function Need() {
  const { go } = useApp();
  return (
    <Action
      title="Confirm balance and payday"
      press={() => go("Income", { edit: true })}
    />
  );
}
function Safe() {
  const { db, today, go, money } = useApp(),
    f = forecast(db, today);
  return (
    <Shell title="Safe to spend">
      {f ? (
        <>
          <Big>{money(Math.max(0, f.free))}</Big>
          <H size={22}>Until {short(f.next.day)}</H>
          {f.free < 0 && (
            <T b c={red}>
              {money(-f.free)} shortfall
            </T>
          )}
          <Panel>
            <Line
              Icon={Wallet}
              label="Available cash"
              value={money(f.balances)}
            />
            <Line
              Icon={CalendarDays}
              label="Due today or overdue"
              value={"−" + money(f.dueNow)}
            />
            <Line
              Icon={ShieldCheck}
              label="Protected savings"
              value={"−" + money(major(db.protectedMinor || 0))}
            />
            <Line
              Icon={Clock}
              label="Pending"
              value={"−" + money(major(db.pendingMinor || 0))}
            />
            <Line
              Icon={Lock}
              label="Safety buffer"
              value={"−" + money(major(db.bufferMinor || 0))}
            />
          </Panel>
          <Row
            title="Daily guide"
            value={money(f.perDay)}
            press={() => go("Projection")}
          />
          <T c={gray}>
            Future bills only reduce Safe to spend on their due date. Count each
            payment once and clear pending amounts in Accounts when they post.
            Expected pay is excluded.
          </T>
          {f.bills.map((b) => (
            <Row
              key={b.id + b.date}
              title={b.name}
              value={money(b.price)}
              sub={
                short(b.date) + (b.date > today ? " · Upcoming" : " · Included")
              }
              press={() =>
                go("Bills", {
                  billId: b.id,
                  occurrence: b.occurrence,
                  period: b.date.slice(0, 7),
                })
              }
            />
          ))}
          <Row
            title="Accounts & reserves"
            press={() => go("Wallets", { reserves: true })}
          />
          <Action title="Simulate purchase" press={() => go("Simulation")} />
          <Penny size={92} still={db.still} onPress={() => go("Companion")} />
        </>
      ) : (
        <Need />
      )}
    </Shell>
  );
}
function PlanningHub() {
  const { go } = useApp();
  return (
    <Shell title="Financial planning">
      <Banner
        title="Plan ahead"
        hint="Explore a change before you commit."
        art="calendarCat"
      />
      <Row
        icon={Wallet}
        title="Payday"
        sub="Record and split income"
        press={() => go("Payday")}
      />
      <Row
        icon={CalendarDays}
        title="Cash-flow forecast"
        sub="Current plan, 30 or 90 days"
        press={() => go("Forecast")}
      />
      <Row
        icon={Coins}
        title="Purchase simulator"
        sub="Affordability and hours of work"
        press={() => go("Simulation")}
      />
      <Row
        icon={Clock}
        title="Scenario planner"
        sub="Compare future balances"
        press={() => go("Timeline")}
      />
      <Row
        icon={ShieldCheck}
        title="Stress test"
        sub="Test a delay or unexpected cost"
        press={() => go("Stress")}
      />
      <Row
        icon={Umbrella}
        title="Recovery plan"
        sub="Cover essentials first"
        press={() => go("Recovery")}
      />
    </Shell>
  );
}
function Projection() {
  const { db, today, go, money, nav, p } = useApp(),
    [range, set] = useState(p.range === 90 ? 1 : 0),
    [point, pick] = useState(6),
    [details, toggle] = useState(false);
  const f = forecast(db, today),
    days = range ? 90 : 30,
    series = outlook(db, today, days, f?.perDay || 0),
    points = Array.from(
      { length: 7 },
      (_, i) => series[Math.round((i * (days - 1)) / 6)],
    );
  return (
    <Shell title="Cash-flow forecast">
      {f ? (
        <>
          <Chips
            items={["This plan", "30 days", "90 days"]}
            index={range + 1}
            change={(i) => (i ? set(i - 1) : nav.replace("Forecast"))}
          />
          <Big>{money(points[point].baseline)}</Big>
          <T b>Projected on {short(points[point].date)}</T>
          <Graph
            projected
            values={points.map((d) => d.baseline)}
            selected={point}
            onPick={pick}
          />
          <View style={s.split}>
            <T>Today</T>
            <T>Projected · {short(series.at(-1).date)}</T>
          </View>
          <Row
            title={f.flexible ? "Plan boundary" : "Payday"}
            value={short(f.next.day)}
            icon={CalendarDays}
            press={() => go("Income", { edit: true })}
          />
          <Action
            light
            title={details ? "Hide assumptions" : "View assumptions"}
            press={() => toggle(!details)}
          />
          {details && (
            <T>
              Estimated at {money(f.perDay)} daily after protected cash,
              scheduled pay and unpaid bills. Planned income may change. Missing
              income is excluded.
            </T>
          )}
          <Row title="Scenario planner" press={() => go("Timeline")} />
        </>
      ) : (
        <Need />
      )}
    </Shell>
  );
}
function Simulation() {
  const { db, today, go, money, save, p } = useApp(),
    [price, set] = useState(p.price || ""),
    [hourly, pay] = useState(""),
    [name, label] = useState(""),
    [done, mark] = useState(false);
  const minutes =
    valid(price) && valid(hourly) && +hourly > 0
      ? Math.round((60 * +price) / +hourly)
      : null;
  const f = forecast(db, today),
    after = valid(price) && forecast(db, today, +price);
  return (
    <Shell title="Purchase simulator">
      {after && (
        <>
          <H>
            A {money(+price)} purchase leaves {money(after.free)}.
          </H>
          <Strip color={1} title={"Daily guide: " + money(after.perDay)} />
          <T>Down from {money(f.perDay)}.</T>
          <Print id="shopping" label="Penny with shopping bag" max={258} />
          <Action title="Adjust purchase" press={() => set("")} />
        </>
      )}
      <Panel color={teal}>
        <H c="white" size={24}>
          Simulation only
        </H>
        <Field
          label="Purchase"
          value={name}
          set={label}
          placeholder="New phone"
        />
        <Field
          label="Price"
          value={price}
          number
          set={(t) => {
            mark(false);
            set(t);
          }}
        />
      </Panel>
      {valid(price) && (
        <Tint tone={2}>
          <H size={20}>Is it worth my time?</H>
          <Field
            label="Hourly pay after tax"
            number
            value={hourly}
            set={pay}
            placeholder={db.currency}
          />
          {minutes !== null && (
            <T b>
              {minutes === 0
                ? "Less than a minute"
                : [
                    minutes >= 60 && Math.floor(minutes / 60) + " hr",
                    minutes % 60 > 0 && (minutes % 60) + " min",
                  ]
                    .filter(Boolean)
                    .join(" ")}{" "}
              of work
            </T>
          )}
        </Tint>
      )}
      {!f ? (
        <Need />
      ) : (
        <>
          <Panel>
            <Line label="Before" value={money(f.perDay) + " / day"} />
            <Line
              label="After"
              value={after ? money(after.perDay) + " / day" : "—"}
            />
          </Panel>
          <Penny
            still={db.still}
            mood={after?.free < 0 ? "concerned" : "curious"}
            onPress={() => go("Companion")}
          />
          {after && (
            <H size={20}>
              {after.free < 0
                ? money(-after.free) + " short after bills"
                : money(after.free) + " left after bills"}
            </H>
          )}
          <Action
            title={done ? "Scenario saved" : "Save scenario"}
            disabled={!after || done}
            press={() => {
              save({
                scenarios: [
                  {
                    id: uid(),
                    date: today,
                    name: name.trim() || "Purchase",
                    amount: cents(+price),
                    before: cents(f.free),
                    after: cents(after.free),
                  },
                  ...(db.scenarios || []),
                ].slice(0, 50),
              });
              mark(true);
            }}
          />
          <Row title="Scenario planner" press={() => go("Timeline")} />
          {(db.scenarios || []).map((d) => (
            <Row
              key={d.id}
              title={d.name}
              value={money(major(d.amount))}
              sub={
                short(d.date) +
                " · " +
                money(major(d.after)) +
                " projected left"
              }
              press={() => {
                label(d.name);
                set(String(major(d.amount)));
                mark(false);
              }}
            />
          ))}
        </>
      )}
    </Shell>
  );
}
function Stress() {
  const { db, today, money, go } = useApp(),
    [selection, set] = useState(1),
    [monthly, change] = useState(String(sum(db.base.slice(1, 3))));
  const [bill, changeBill] = useState("");
  const scenario = valid(bill) && forecast(db, today, +bill);
  const result =
    valid(monthly) && stress(db, today, [7, 14, 30][selection], +monthly);
  return (
    <Shell brand>
      <Print id="stress" label="Stress test" max={230} />
      <Tint tone={0}>
        <H size={22}>One unexpected bill</H>
        <Field label="Bill amount" number value={bill} set={changeBill} />
        {scenario && (
          <>
            <Strip
              color={1}
              title={scenario.free < 0 ? "Shortfall" : "Remaining"}
              value={money(Math.abs(scenario.free))}
            />
            <T>You’d have {money(scenario.perDay)} a day during this plan.</T>
            <Print id="peek" label="Penny" />
            <Action title="Review plan" press={() => go("Budget")} />
          </>
        )}
      </Tint>
      <Tint tone={3}>
        <H size={21}>Income delayed</H>
        <Chips
          items={["7 days", "14 days", "30 days"]}
          index={selection}
          change={set}
        />
        <Field
          label="Monthly essentials outside bills"
          number
          value={monthly}
          set={change}
        />
      </Tint>
      {result ? (
        <>
          <Banner
            title={
              result.gap
                ? result.days + " days covered"
                : "Covered through " + short(result.end)
            }
            tone={result.gap ? 1 : 4}
          />
          <T>
            Essential spending covered after reserving {money(result.committed)}{" "}
            for bills through the delay.
          </T>
          <Line
            label={"Gap by " + short(result.end)}
            value={money(result.gap)}
          />
          <T c={gray}>
            Estimate uses a 30-day month. Adjust the starting grocery and travel
            amount to your needs.
          </T>
        </>
      ) : !forecast(db, today) ? (
        <Need />
      ) : (
        <T>Enter essential living costs.</T>
      )}
      <Action title="Scenario planner" press={() => go("Timeline")} />
    </Shell>
  );
}
function Recovery() {
  const { db, m, today, money, go, save } = useApp(),
    r = recovery(db, m, today);
  return (
    <Shell brand>
      <Print id="recovery" label="Recovery plan" />
      <Strip
        color={1}
        title={r ? db.names[r.to] : "On track"}
        value={r ? money(r.over) + " over" : "✓"}
      />
      {r?.limits ? (
        <>
          <Strip
            title={
              "Move " +
              money(r.amount) +
              " from " +
              db.names[r.from] +
              " to " +
              db.names[r.to] +
              " to get back on track."
            }
          />
          <T b>Preview</T>
          {[r.from, r.to].map((i) => (
            <Line
              key={i}
              label={db.names[i]}
              value={
                money((db.plans[m] || db.base)[i]) + " → " + money(r.limits[i])
              }
            />
          ))}
          <T>This changes monthly limits only. Savings stay protected.</T>
          <Action
            title={"Move " + money(r.amount)}
            press={() => save({ plans: { ...db.plans, [m]: r.limits } })}
          />
        </>
      ) : r ? (
        <T>
          No available leisure funds. Review your limits before moving money.
        </T>
      ) : null}
      <Action light title="Other options" press={() => go("Move")} />
    </Shell>
  );
}
function Payday() {
  const { db, today, now, money, go, save, choose } = useApp(),
    [selected, select] = useState(null),
    [skip, setSkip] = useState(false),
    [review, setReview] = useState(null),
    percent = db.suggestPercent || 0,
    a = funding(db, now, today, skip ? 0 : percent),
    wallets = (db.wallets || []).filter((w) => w.spendable && !w.archived),
    wallet = wallets.find((w) => w.id === selected),
    free = forecast(db, today)?.free ?? 0,
    key = JSON.stringify([a, selected, skip, percent]),
    ready = review === key,
    available = (w) => major(balance(db, w.name) - (w.held || 0)),
    canSave =
      !a.savings ||
      (wallet && available(wallet) >= a.savings && free >= a.savings);
  return (
    <Shell title="Payday split">
      <Banner
        tone={0}
        title={money(a.left) + " to split"}
        hint={
          money(a.received) +
          " income this month · " +
          money(a.already) +
          " already allocated"
        }
      />
      {a.left > 0 ? (
        <Panel>
          <Strip color={1} title="Upcoming bills" value={money(a.bills)} />
          <Strip
            color={4}
            title={skip ? "Savings skipped" : "Savings · " + percent + "%"}
            value={money(a.savings)}
          />
          <Strip color={3} title="Everyday" value={money(a.other)} />
          {a.savings > 0 && (
            <>
              <T>
                Choose where the savings already sit. Penny protects{" "}
                {money(a.savings)} there and reduces Safe to spend by the same
                amount. No money leaves your account.
              </T>
              {wallets.length ? (
                <Row
                  title="Protect in"
                  value={wallet?.name || "Choose account"}
                  press={() =>
                    choose(
                      "Protect savings in",
                      wallets.map((w) => w.name + " · " + money(available(w))),
                      wallets.indexOf(wallet),
                      (i) => select(wallets[i].id),
                    )
                  }
                />
              ) : (
                <T>Add a spending account first.</T>
              )}
              {free < a.savings ? (
                <T>
                  Only {money(Math.max(0, free))} is safe to spend. Lower the
                  rule or wait for more income.
                </T>
              ) : wallet && available(wallet) < a.savings ? (
                <T>
                  This account has too little available. Choose another account.
                </T>
              ) : null}
            </>
          )}
          <T>
            Bills and everyday amounts are planning estimates. Confirming marks
            this income as allocated.
          </T>
          {percent > 0 && (
            <Row
              title={skip ? "Include savings" : "Skip savings for this split"}
              press={() => {
                setSkip(!skip);
                setReview(null);
              }}
            />
          )}
          <Action
            disabled={!canSave}
            title={
              !ready
                ? "Review split"
                : a.savings
                  ? "Protect " + money(a.savings) + " in " + wallet?.name
                  : "Confirm without savings"
            }
            press={() => {
              if (!ready) return setReview(key);
              save((current) => applySplit(current, today, a, selected, skip));
              setReview(null);
              setSkip(false);
              select(null);
            }}
          />
        </Panel>
      ) : (
        <T>
          {a.received
            ? "All recorded income this month has been allocated."
            : "Record income to see a split."}
        </T>
      )}
      <Row
        title="Savings automation"
        value={percent ? percent + "%" : "Off"}
        press={() => go("Rules")}
      />
      <Row title="Review spending limits" press={() => go("Budget")} />
      <Row title="Review goals" press={() => go("Goals")} />
      <Action
        title="Record income"
        light
        press={() => go("Entry", { income: true })}
      />
      {a.income.map((t) => (
        <Row
          key={t.id}
          title={t.name}
          sub={
            short(t.day) +
            (db.allocations?.[t.id]?.total >= cents(t.amount)
              ? " · Allocated"
              : "")
          }
          value={money(t.amount)}
          press={() => go("Details", { id: t.id })}
        />
      ))}
    </Shell>
  );
}
function Rules() {
  const { db, save, now, today, money, go } = useApp(),
    [on, toggle] = useState(!!db.suggestPercent),
    [percent, set] = useState(String(db.suggestPercent || 10)),
    ok = !on || (/^[1-9]\d{0,2}$/.test(percent) && +percent <= 100),
    rate = on && ok ? +percent : 0,
    a = funding(db, now, today, rate),
    changed = rate !== (db.suggestPercent || 0);
  return (
    <Shell title="Savings automation">
      <Banner
        tone={0}
        title="Savings rule"
        hint="When you record income, Penny suggests saving a share of this month’s unallocated income. Transfers and refunds don’t count."
      />
      <Strip color={7} title="Suggest savings">
        <Switch
          trackColor={{ true: paint[6] }}
          value={on}
          onValueChange={toggle}
        />
      </Strip>
      {on && (
        <>
          <Field
            label="Save (%)"
            value={percent}
            keyboardType="number-pad"
            set={set}
          />
          {!ok ? (
            <T>Enter a whole percentage from 1 to 100.</T>
          ) : (
            <Banner
              tone={3}
              title={a.left ? money(a.savings) + " suggested" : "Example"}
              hint={
                a.left
                  ? rate + "% of " + money(a.left) + " unallocated this month."
                  : money(1000) +
                    " income would suggest " +
                    money(rate * 10) +
                    " in savings."
              }
            />
          )}
        </>
      )}
      <T>
        Review the suggestion on Home or in Payday. After you confirm, Penny
        protects the amount in your chosen account. Turning this off leaves
        existing savings protected.
      </T>
      {changed || !ok ? (
        <Action
          title={on ? "Save rule" : "Turn off rule"}
          disabled={!ok}
          press={() => save({ suggestPercent: rate })}
        />
      ) : (
        <Line
          label="Saved rule"
          value={on ? rate + "%" : "Off"}
          Icon={ShieldCheck}
        />
      )}
      {!changed && on && ok && (
        <Action
          title={a.left ? "Review payday split" : "Open Payday"}
          press={() => go("Payday")}
        />
      )}
      <Row
        title="Protected savings"
        value={money(major(db.protectedMinor || 0))}
        press={() => go("Wallets", { reserves: true })}
      />
    </Shell>
  );
}
function Worth() {
  const { db, money, go, save, today } = useApp(),
    [editing, edit] = useState(null),
    w = worth(db),
    [name, label] = useState(""),
    [value, set] = useState("");
  const points = (db.snapshots || []).filter((x) => x.date !== today).slice(-5);
  return (
    <Shell brand>
      <Print id="worth" label="Net worth" max={180} />
      {w ? (
        <>
          <Banner
            title={money(w.net)}
            hint="Assets minus debts"
            art="savingCat"
          />
          <Strip color={2} title="Assets" value={money(w.assets)} />
          <Strip color={1} title="Debts" value={money(w.debts)} />
          {points.length > 0 ? (
            <>
              <Graph values={[...points.map((d) => major(d.value)), w.net]} />
              <T>{short(points[0].date)} – today</T>
            </>
          ) : (
            <T>Save daily balances to build your history.</T>
          )}
          <Action
            title="Track Net Worth"
            press={() =>
              save({
                snapshots: [
                  ...(db.snapshots || []).filter((x) => x.date !== today),
                  { date: today, value: cents(w.net) },
                ],
              })
            }
          />
          <Row title="Loans" press={() => go("Debts")} />
          <T>Include only assets and debts outside your accounts.</T>
          {(db.assets || []).map((a) => (
            <Row
              key={a.id}
              title={a.name}
              value={money(major(a.value))}
              press={() => {
                edit(a.id);
                label(a.name);
                set(String(major(a.value)));
              }}
            />
          ))}
          <Field label="Asset" value={name} set={label} />
          <Field label="Value" value={value} number set={set} />
          <Action
            title={editing ? "Update asset" : "Add asset"}
            disabled={!name.trim() || !valid(value)}
            press={() => {
              save({
                assets: [
                  ...(db.assets || []).filter((a) => a.id !== editing),
                  {
                    id: editing || uid(),
                    name: name.trim(),
                    value: cents(+value),
                  },
                ],
              });
              set("");
              label("");
              edit(null);
            }}
          />
          {editing && (
            <Action
              light
              title="Cancel edit"
              press={() => {
                edit(null);
                set("");
                label("");
              }}
            />
          )}
          {editing && (
            <Action
              light
              title="Remove asset"
              press={() => {
                save({ assets: db.assets.filter((a) => a.id !== editing) });
                edit(null);
                set("");
                label("");
              }}
            />
          )}
        </>
      ) : (
        <Need />
      )}
    </Shell>
  );
}
function Review() {
  const { db, m, money, go, L } = useApp(),
    r = recap(db, m + "-01", stamp(m, 31)),
    prev = ledger(db, shift(m, -1), stamp(m, 1)),
    food = prev.used[1]
      ? Math.round(100 * (L.used[1] / prev.used[1] - 1))
      : null;
  return (
    <Shell brand>
      <H>Your {monthName(m)} Snapshot</H>
      <T>A quick look at your money this month.</T>
      <Columns
        values={[r.income, r.spent, round(r.income - r.spent)]}
        labels={["Income", "Spent", "Left"]}
        money={money}
      />
      <Strip color={4} title="Income" value={money(r.income)} />
      <Strip color={3} title="Spent" value={money(r.spent)} />
      <Strip title="Left" value={money(round(r.income - r.spent))} />
      <Action title="View full report" press={() => go("Report")} />
      <T>
        {food == null
          ? "No previous grocery spending to compare."
          : db.names[1] +
            " spending " +
            (food > 0 ? "rose " : "changed ") +
            food +
            "% vs last month."}
      </T>
      <Action title="Review priorities" press={() => go("Budget")} />
    </Shell>
  );
}
export const planningScreens = {
  PlanningHub,
  Safe,
  Projection,
  Simulation,
  Stress,
  Recovery,
  Payday,
  Rules,
  Worth,
  Review,
};
