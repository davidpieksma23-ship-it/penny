import { permit } from "./reminder";
import { Calendar } from "./ui";
import { shift, stamp, uid, monthName } from "./data";
import React, { useState } from "react";
import { View, Platform } from "react-native";
import * as I from "lucide-react-native";
import {
  Shell,
  H,
  T,
  Field,
  Row,
  Action,
  Chips,
  Btn,
  Link,
  ink,
  palette,
  s,
  useApp,
} from "./ui";
import { Figure } from "./Paper";
import { Graph } from "./Scenes";
import { ReceiptCat } from "./ReceiptCat";
import {
  addHolding,
  assetTypes,
  portfolio,
  projection,
  investmentWallets,
} from "./investments";
import { major, balance } from "./wallet";
import { short, valid } from "./data";
import { exportText } from "./exportText";

function Card({ tone = 0, children }) {
  return (
    <View
      style={{
        padding: 16,
        gap: 9,
        borderRadius: 22,
        backgroundColor: palette.tones[tone],
      }}
    >
      {children}
    </View>
  );
}
const tabs = ["Portfolio", "Holdings", "Add", "Activity", "More"];
const icons = [I.ChartNoAxesColumn, I.Layers, I.Plus, I.Clock3, I.Ellipsis];
function Nav({ tab, set }) {
  return (
    <View style={[s.row, { gap: 0 }]}>
      {tabs.map((t, i) => {
        const Icon = icons[i];
        return (
          <Btn
            key={t}
            label={t}
            selected={i === tab}
            outer={s.fill}
            onPress={() => set(i)}
            style={[s.center, { gap: 4, minHeight: 54 }]}
          >
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 20,
                backgroundColor:
                  i === 2
                    ? palette.accent
                    : i === tab
                      ? palette.selected
                      : "transparent",
              }}
            >
              <Icon size={i === 2 ? 26 : 21} color={ink} />
            </View>
            <T size={11}>{t}</T>
          </Btn>
        );
      })}
    </View>
  );
}
function Growth() {
  const { money } = useApp();
  const [initial, a] = useState(""),
    [monthly, b] = useState(""),
    [rate, c] = useState(""),
    [years, d] = useState("5");
  const ok =
    [initial, monthly, rate].every((n) => valid(n, true)) &&
    +rate <= 100 &&
    valid(years) &&
    Number.isInteger(+years) &&
    +years <= 40;
  return (
    <>
      <H>Growth calculator</H>
      {[
        ["Starting balance", initial, a],
        ["Monthly contribution", monthly, b],
        ["Annual rate (%)", rate, c],
        ["Years", years, d],
      ].map(([label, value, set]) => (
        <Field key={label} label={label} value={value} set={set} number />
      ))}
      {ok ? (
        <Card tone={2}>
          <T b>Estimated value</T>
          <Figure size={30}>
            {money(projection(+initial, +monthly, +rate, +years))}
          </Figure>
          <T>Contributions · {money(+initial + monthly * years * 12)}</T>
          <T size={14}>
            Monthly compounding with deposits at month end. Excludes fees and
            taxes. Returns can vary.
          </T>
        </Card>
      ) : (
        <T>Enter all four amounts. Use 0–100% and 1–40 whole years.</T>
      )}
    </>
  );
}
function Add({ done }) {
  const { db, save, choose, money, go } = useApp();
  const [name, edit] = useState(""),
    [value, set] = useState(""),
    [type, pick] = useState(0);
  const change = addHolding(db, name, value, assetTypes[type]);
  const linked = investmentWallets(db);
  const available = (db.wallets || []).filter(
    (w) => !w.archived && !w.spendable && !linked.some((x) => x.id === w.id),
  );
  return (
    <>
      <H>Add a holding</H>
      {available.length > 0 && (
        <Card tone={2}>
          <T b>Link an existing account</T>
          <T>Uses the same balance in both views.</T>
          {available.map((w) => (
            <Row
              key={w.id}
              title={w.name}
              value={money(major(balance(db, w.name)))}
              press={() => {
                save({
                  wallets: db.wallets.map((x) =>
                    x === w ? { ...x, investment: true } : x,
                  ),
                });
                done();
              }}
            />
          ))}
        </Card>
      )}
      <T b>New investment account</T>
      <Field label="Name" value={name} set={edit} maxLength={50} />
      <Row
        title="Type"
        value={assetTypes[type]}
        press={() => choose("Investment type", assetTypes, type, pick)}
      />
      <Field label="Current balance" number value={value} set={set} />
      <T>
        Enter zero if you plan to fund it by transfer. An opening balance counts
        once in net worth and stays outside Safe to spend.
      </T>
      {!!name.trim() && valid(value, true) && !change && (
        <T>
          That account name is already in use. Check Accounts before adding it
          again.
        </T>
      )}
      <Action
        title="Add holding"
        disabled={!change}
        press={() => {
          save(change);
          done();
        }}
      />
      <Link title="Review accounts" press={() => go("Wallets")} />
    </>
  );
}
export function Invest() {
  const { db, go, save, nav, today, p, money, reset } = useApp();
  const [tab, setTab] = useState(0),
    [range, setRange] = useState(1),
    [point, select] = useState(null),
    [error, warn] = useState("");
  const days = [7, 30, 90, 365][range];
  const data = React.useMemo(
    () => portfolio(db, today, p.id, days),
    [db, today, p.id, days],
  );
  const { holdings, rows, points, end, income, period, flow, opening } = data;
  const detail = p.id ? holdings[0] : null;
  const cash = db.wallets?.find((w) => w.spendable && !w.archived);
  const [hidden, hide] = useState(!!db.hidden);
  const show = (n) => (hidden ? "••••" : money(major(n), true));
  const open = (id) => nav.push("Invest", { id });
  const sub = p.id || p.view;
  const active = points[point] || points.at(-1);
  const line = (t) => (
    <Row
      key={t.id}
      title={t.name}
      sub={short(t.day) + " · " + t.kind}
      value={show(t.delta)}
      press={() => go("Details", { id: t.id })}
    />
  );
  const list = holdings.map((w, i) => (
    <Row
      key={w.id}
      icon={I.Sprout}
      title={w.name}
      value={show(w.value)}
      style={{
        backgroundColor: palette.tones[[0, 2, 1, 3, 4][i % 5]],
        borderRadius: 18,
      }}
      sub={w.assetType || w.kind}
      press={() => open(w.id)}
    />
  ));
  const filter = (
    <Chips
      items={["7D", "30D", "90D", "1Y"]}
      index={range}
      change={(i) => {
        setRange(i);
        select(null);
      }}
    />
  );
  const report = (
    <Card tone={3}>
      <T b>
        {data.start} – {today}
      </T>
      {[
        ["Opening balance", opening],
        ["Net transfers & other changes", flow],
        ["Recorded income", income],
        ["Closing balance", end],
      ].map(([label, n]) => (
        <View key={label} style={[s.split, { flexWrap: "wrap" }]}>
          <T size={15}>{label}</T>
          <T b>{show(n)}</T>
        </View>
      ))}
      <T size={13}>
        Based on recorded balances. Deposits are excluded from income. No live
        market pricing.
      </T>
    </Card>
  );
  const allocation = holdings.filter((w) => w.value > 0);
  const total = allocation.reduce((n, w) => n + w.value, 0);
  const overview = (
    <>
      <Card tone={0}>
        <View style={s.split}>
          <View style={s.fill}>
            <T b>{detail ? detail.name : "Portfolio value"}</T>
            <Figure size={34}>{show(end)}</Figure>
          </View>
          {db.showPenny !== false && <ReceiptCat size={64} />}
        </View>
        <View style={s.split}>
          <T size={14}>Income · {days} days</T>
          <T b>{show(income)}</T>
        </View>
      </Card>
      {filter}
      {!hidden && period.length > 0 ? (
        <>
          <T b>
            {short(active.day)} · {show(active.amount)}
          </T>
          <Graph
            values={points.map((x) => major(x.amount))}
            selected={point}
            onPick={select}
          />
        </>
      ) : (
        !period.length && (
          <T>
            Record an investment transaction to see balance changes for this
            period.
          </T>
        )
      )}
      {detail ? (
        <>
          {cash && (
            <View style={s.row}>
              {["Deposit", "Withdraw"].map((t, i) => (
                <View key={t} style={s.fill}>
                  <Action
                    light={!!i}
                    title={t}
                    press={() =>
                      go("Entry", {
                        transfer: true,
                        account: i ? detail.name : cash.name,
                        destination: i ? cash.name : detail.name,
                      })
                    }
                  />
                </View>
              ))}
            </View>
          )}
          <Row
            icon={I.Coins}
            title="Record earnings"
            sub="Interest or dividends paid into this account"
            press={() =>
              go("Entry", {
                income: true,
                account: detail.name,
                name: detail.name + " earnings",
              })
            }
          />
          <Row
            title="Manage account"
            press={() => go("AccountView", { name: detail.name })}
          />
          {report}
          <H size={21}>Activity</H>
          {period.map(line)}
          <Link
            title="Remove from Invest"
            press={() => {
              save({
                wallets: db.wallets.map((w) =>
                  w.id === detail.id ? { ...w, investment: false } : w,
                ),
              });
              nav.goBack();
            }}
          />
          <T size={13}>
            Removing the link keeps the account and its history in Penny.
          </T>
        </>
      ) : (
        <>
          <View style={s.split}>
            <H size={21}>Holdings</H>
            <Link title="See all" press={() => setTab(1)} />
          </View>
          {list.slice(0, 3)}
          <H size={21}>Recent activity</H>
          {rows.slice(0, 4).map(line)}
        </>
      )}
    </>
  );
  const page = (view) => nav.push("Invest", { view });
  const view =
    p.view === "Dates" ? (
      <Dates holdings={holdings} rows={rows} show={show} />
    ) : p.view === "Growth" ? (
      <Growth />
    ) : p.view === "Report" ? (
      <>
        <H>Investment report</H>
        {filter}
        {report}
        <Action
          title="Export report"
          disabled={hidden}
          press={async () => {
            try {
              await exportText(
                "Penny-investments-" + today + ".csv",
                [
                  "Start,End,Currency,Opening,Net other changes,Income,Closing",
                  [
                    data.start,
                    today,
                    db.currency,
                    ...[opening, flow, income, end].map(major),
                  ].join(","),
                ].join("\n"),
                "text/csv",
              );
            } catch {
              warn("Could not export the report. Please try again.");
            }
          }}
        />
        {!!error && <T>{error}</T>}
      </>
    ) : p.view === "Sync" ? (
      <>
        <H>Account sync</H>
        <Card tone={4}>
          <T b>Shared with Budget</T>
          <T>
            Penny uses one record for each account. A recorded deposit reduces
            spending cash and increases the holding. A withdrawal reverses that
            movement.
          </T>
        </Card>
        {list}
        <T>
          Link a separate account with Add. To stop showing it here, open the
          holding and remove the link. Neither action moves real money.
        </T>
        {Platform.OS === "android" && (
          <Row
            title="Transaction alerts"
            sub="Review M-PESA and Ziidi import settings"
            press={() => go("Advisor", { tab: "alerts" })}
          />
        )}
      </>
    ) : p.id ? (
      detail ? (
        overview
      ) : (
        <T>This account is no longer linked.</T>
      )
    ) : tab === 2 ? (
      <Add done={() => setTab(1)} />
    ) : tab === 4 ? (
      <>
        <H>More</H>
        <Row
          title="Account sync"
          icon={I.RefreshCw}
          press={() => page("Sync")}
        />
        <Row
          title="Investment report"
          icon={I.FileText}
          press={() => page("Report")}
        />
        <Row
          title="Investment calendar"
          icon={I.CalendarDays}
          press={() => page("Dates")}
        />
        <Row
          title="Growth calculator"
          icon={I.Calculator}
          press={() => page("Growth")}
        />
        <Row
          title="Ask Penny"
          icon={I.MessageCircle}
          press={() => go("Companion")}
        />
        <Row title="Goals" icon={I.Target} press={() => go("Goals")} />
      </>
    ) : tab === 3 ? (
      <>
        <H>Activity</H>
        {filter}
        {report}
        {period.length ? period.map(line) : <T>No activity in this period.</T>}
      </>
    ) : !holdings.length ? (
      <>
        <Card tone={0}>
          <ReceiptCat size={92} />
          <H>Your first investment</H>
          <T>
            Link a savings account or track a new fund, share or bond. Its value
            stays separate from daily spending.
          </T>
        </Card>
        <Action title="Add a holding" press={() => setTab(2)} />
      </>
    ) : tab === 1 ? (
      <>
        <H>Holdings</H>
        {!!total && !hidden && (
          <Card tone={2}>
            <T b>Allocation</T>
            <View
              style={{
                flexDirection: "row",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              {allocation.map((w, i) => (
                <View
                  key={w.id}
                  style={{
                    height: 25,
                    flex: w.value / total,
                    backgroundColor: palette.colors[i % palette.colors.length],
                  }}
                />
              ))}
            </View>
            {allocation.map((w, i) => (
              <View key={w.id} style={s.row}>
                <View
                  style={{
                    width: 13,
                    height: 13,
                    borderRadius: 5,
                    backgroundColor: palette.colors[i % palette.colors.length],
                  }}
                />
                <T style={s.fill}>{w.name}</T>
                <T b>{((w.value / total) * 100).toFixed(1)}%</T>
              </View>
            ))}
            {allocation[0].value / total > 0.7 && (
              <T size={14}>Over 70% of your tracked value is in one holding.</T>
            )}
          </Card>
        )}
        {list}
      </>
    ) : (
      overview
    );
  return (
    <Shell
      key={tab}
      setup
      top={!sub}
      title={sub ? "Invest" : undefined}
      footer={!sub && <Nav tab={tab} set={setTab} />}
    >
      {!sub && (
        <Chips
          items={["Budget", "Invest"]}
          index={1}
          change={(i) => !i && reset("Home")}
        />
      )}
      {(detail ||
        p.view === "Dates" ||
        p.view === "Report" ||
        (!sub && tab < 4 && tab !== 2)) && (
        <View style={s.split}>
          <T size={14}>Linked to Penny · {db.currency}</T>
          <Link
            title={hidden ? "Show amounts" : "Hide amounts"}
            press={() => hide(!hidden)}
          />
        </View>
      )}
      {view}
    </Shell>
  );
}

function Dates({ holdings, rows, show }) {
  const { db, today, save, choose, go } = useApp();
  const [m, month] = useState(today.slice(0, 7)),
    [day, pick] = useState(+today.slice(-2)),
    [wallet, select] = useState(holdings[0]?.id),
    [kind, type] = useState(0),
    [error, warn] = useState("");
  const events = db.investmentDates || [],
    kinds = ["Dividend", "Maturity", "Interest"],
    date = stamp(m, day);
  const scheduled = events
    .filter((e) => holdings.some((w) => w.id === e.wallet))
    .sort((a, b) => a.date.localeCompare(b.date));
  const income = rows.filter((t) => t.kind === "Income" && t.day.startsWith(m));
  const index = holdings.findIndex((w) => w.id === wallet);
  const duplicate = events.some(
    (e) => e.wallet === wallet && e.date === date && e.name === kinds[kind],
  );
  async function add(notify) {
    if (notify && !(await permit().catch(() => false)))
      return warn(
        "Enable notifications in phone settings or save without an alert.",
      );
    const event = { id: uid(), name: kinds[kind], wallet, date, notify };
    save((current) => {
      const list = current.investmentDates || [];
      if (
        list.some(
          (e) =>
            e.wallet === wallet && e.date === date && e.name === event.name,
        )
      )
        return null;
      return { investmentDates: [...list, event] };
    });
    warn("");
  }
  function jump(n) {
    month(shift(m, n));
    pick(1);
  }
  return (
    <>
      <H size={25}>Investment calendar</H>
      <View style={s.split}>
        <Link title="Prev" press={() => jump(-1)} />
        <T b>{monthName(m, true)}</T>
        <Link title="Next" press={() => jump(1)} />
      </View>
      <Calendar
        m={m}
        selected={day}
        choose={pick}
        marked={[...scheduled.map((e) => e.date), ...income.map((t) => t.day)]
          .filter((d) => d.startsWith(m))
          .map((d) => +d.slice(-2))}
      />
      <Card tone={4}>
        <T b>
          Recorded income · {show(income.reduce((n, t) => n + t.delta, 0))}
        </T>
        {income.map((t) => (
          <Row
            key={t.id}
            title={t.name}
            sub={short(t.day)}
            value={show(t.delta)}
            press={() => go("Details", { id: t.id })}
          />
        ))}
      </Card>
      {scheduled.map((e) => (
        <Row
          key={e.id}
          title={e.name + " · " + holdings.find((w) => w.id === e.wallet).name}
          sub={e.date + (e.notify ? " · Reminder" : " · Calendar only")}
          press={() =>
            choose(
              "Scheduled date",
              ["Keep date", "Remove date"],
              -1,
              (i) =>
                i &&
                save({ investmentDates: events.filter((x) => x.id !== e.id) }),
            )
          }
        />
      ))}
      {holdings.length ? (
        <>
          <H size={21}>Plan for {short(date)}</H>
          <T>
            Expected dates never change balances. Record income in the holding
            when paid.
          </T>
          <Row
            title="Holding"
            value={holdings[index]?.name || "Choose"}
            press={() =>
              choose(
                "Holding",
                holdings.map((w) => w.name),
                index,
                (i) => select(holdings[i].id),
              )
            }
          />
          <Chips items={kinds} index={kind} change={type} />
          {!!error && <T>{error}</T>}
          <Action
            title={duplicate ? "Already scheduled" : "Save date"}
            disabled={date < today || index < 0 || duplicate}
            press={() => add(false)}
          />
          {Platform.OS !== "web" &&
            date > today &&
            !duplicate &&
            index >= 0 && (
              <Action
                light
                title="Save with phone reminder"
                press={() => add(true)}
              />
            )}
        </>
      ) : (
        <T>Link a holding to schedule a date.</T>
      )}
    </>
  );
}
