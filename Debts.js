import { Banner } from "./Panels";
import {
  Columns,
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import { Graph } from "./Scenes";
import { Chips } from "./ui";
import React, { useState } from "react";
import { View } from "react-native";
import { Wallet, Coins, Percent, CalendarDays } from "lucide-react-native";
import {
  T,
  H,
  Shell,
  s,
  Action,
  Row,
  Field,
  Link,
  gray,
  Notice,
  useApp,
  Section,
} from "./ui";
import { payoff } from "./debt";
import { valid, uid, monthName, shift } from "./data";
import { cents, major } from "./wallet";

export function Debts() {
  const [tab, setTab] = useState(0);
  const { db, now, save, money, go } = useApp(),
    loans = db.debts || [];
  const [expanded, expand] = useState(""),
    [page, turn] = useState(0);
  const [draft, edit] = useState(),
    [extra, set] = useState("0"),
    [error, warn] = useState("");
  const [plan, selectPlan] = useState(0),
    [point, pick] = useState(0);
  const methods = ["Avalanche", "Snowball"];
  const estimate =
    loans.length && valid(extra, true)
      ? payoff(loans, cents(+extra), methods[plan])
      : null;
  const step = estimate ? Math.ceil(estimate.months / 6) : 1;
  const curve = estimate
    ? [
        loans.reduce((sum, d) => sum + d.balance, 0),
        ...estimate.schedule
          .filter((r) => r.month % step === 0 || r.month === estimate.months)
          .map((r) => r.remaining),
      ]
    : [];
  const index = Math.min(point, curve.length - 1);
  const field = (k) => ({
    value: draft[k],
    set: (value) => edit({ ...draft, [k]: value }),
  });
  function commit() {
    const { id, name, balance, minimum, apr } = draft;
    if (
      !name.trim() ||
      !valid(balance) ||
      !valid(minimum) ||
      !valid(apr, true) ||
      +apr > 1000
    )
      return warn(
        "Enter a name, positive balance, payment and valid annual rate.",
      );
    save({
      debts: [
        ...loans.filter((d) => d.id !== id),
        {
          ...loans.find((d) => d.id === id),
          id: id || uid(),
          name: name.trim(),
          balance: cents(+balance),
          minimum: cents(+minimum),
          apr: +apr,
        },
      ],
    });
    expand("");
    turn(0);
    edit(null);
    warn("");
  }
  if (draft)
    return (
      <Shell setup title="Debt details" back={() => edit(null)}>
        <Banner
          title="What do you owe?"
          hint="Use the balance and annual rate on your latest statement."
          tone={2}
        />
        <Field label="Name" icon={Wallet} {...field("name")} />
        <Field label="Balance owed" icon={Coins} number {...field("balance")} />
        <Field
          label="Monthly minimum"
          icon={CalendarDays}
          number
          {...field("minimum")}
        />
        <Field
          label="Annual rate (%)"
          icon={Percent}
          keyboardType="decimal-pad"
          {...field("apr")}
        />
        <Notice text={error} />
        <Action title="Save debt" press={commit} />
        {draft.id && (
          <Row
            title="Repay through Bills"
            sub="Record principal and interest separately"
            press={() => {
              const b = db.bills.find(
                (b) => b.debtId === draft.id && (!b.end || b.end > now),
              );
              go(
                "Bills",
                b
                  ? { billId: b.id }
                  : {
                      create: true,
                      debtId: draft.id,
                      name: draft.name,
                      price: draft.minimum,
                    },
              );
            }}
          />
        )}
        {draft.id && (
          <Link
            title="Remove from planner"
            press={() => {
              save({ debts: loans.filter((d) => d.id !== draft.id) });
              expand("");
              turn(0);
              edit(null);
            }}
          />
        )}
      </Shell>
    );
  return (
    <Shell brand>
      <Print id="debt" label="Compare payoff methods" />
      <T>
        Choose a debt to link a payment schedule and record repayments in Bills.
      </T>
      {!loans.length && (
        <>
          <Banner
            title="Smallest balance first"
            hint="Clear smaller debts for quick wins."
          />
          <Banner
            title="Highest interest first"
            hint="Focus on expensive debt to reduce interest."
            tone={3}
          />
        </>
      )}
      {loans.length > 0 && (
        <Chips
          items={["Compare", "Debts", "Payments"]}
          index={tab}
          change={setTab}
        />
      )}
      {loans.length > 0 && tab === 0 && !estimate && (
        <Chips
          items={methods}
          index={plan}
          change={(i) => {
            selectPlan(i);
            pick(0);
          }}
        />
      )}
      {tab === 0 && estimate && (
        <View style={s.stack}>
          <T>
            {monthName(
              shift(now, Math.min(index * step, estimate.months)),
              true,
            )}{" "}
            · {methods[plan]} estimate
          </T>
          <H>{money(major(curve[index]))}</H>
          <Graph
            values={curve}
            second={(() => {
              const alt = payoff(loans, cents(+extra), methods[1 - plan]);
              return alt
                ? curve.map((v, i) =>
                    i === 0
                      ? v
                      : (alt.schedule[Math.min(i * step, estimate.months) - 1]
                          ?.remaining ?? 0),
                  )
                : undefined;
            })()}
            projected
            selected={index}
            onPick={pick}
          />
          {methods.map((method, i) => {
            const comparison = payoff(loans, cents(+extra), method);
            return (
              <Strip
                key={method}
                title={method}
                color={i === plan ? 2 : 1}
                value={comparison ? comparison.months + " mo" : "—"}
                on={() => {
                  selectPlan(i);
                  pick(0);
                }}
              />
            );
          })}
        </View>
      )}
      {tab === 0 && (
        <T c={gray}>Estimates only. Record actual payments in Bills.</T>
      )}
      {(tab === 1 || !loans.length) && (
        <>
          {loans.map((d) => (
            <Row
              key={d.id}
              title={d.name}
              sub={
                d.due
                  ? "Due " + d.due + " · Check daily charges"
                  : d.apr + "% APR · " + money(major(d.minimum)) + " minimum"
              }
              value={money(major(d.balance))}
              press={() =>
                edit({
                  ...d,
                  balance: String(major(d.balance)),
                  minimum: String(major(d.minimum)),
                  apr: String(d.apr),
                })
              }
            />
          ))}
          <Action
            title="Add debt"
            press={() => edit({ name: "", minimum: "", balance: "", apr: "" })}
          />
        </>
      )}
      {loans.length > 0 && tab === 2 && (
        <>
          <Field
            label="Extra each month"
            number
            icon={Coins}
            value={extra}
            set={(v) => {
              turn(0);
              set(v);
            }}
          />
          {valid(extra, true) ? (
            ["Snowball", "Avalanche"].map((method) => {
              const baseline = payoff(loans, 0, method);
              const result = payoff(loans, cents(+extra), method);
              return (
                <View style={s.panel} key={method}>
                  <H size={20}>{method}</H>
                  <T>
                    {method === "Snowball"
                      ? "Smallest balance first"
                      : "Highest rate first"}
                  </T>
                  <T>
                    {result
                      ? `Start with ${result.first}. Estimated payoff by ${monthName(shift(now, result.months), true)} with ${money(major(result.interest))} interest.`
                      : "Not paid within 50 years. Try a higher payment."}
                  </T>
                  {result && baseline && +extra > 0 && (
                    <T>
                      Compared with no extra payment, save{" "}
                      {money(major(baseline.interest - result.interest))} in
                      interest
                      {baseline.months === result.months
                        ? " with the same payoff month"
                        : " and finish " +
                          (baseline.months - result.months) +
                          (baseline.months - result.months === 1
                            ? " month"
                            : " months") +
                          " earlier"}
                      .
                    </T>
                  )}
                  {result && (
                    <Link
                      title={
                        expanded === method
                          ? "Hide schedule"
                          : "View " + method + " schedule"
                      }
                      press={() => {
                        expand(expanded === method ? "" : method);
                        turn(0);
                      }}
                    />
                  )}
                  {result && expanded === method && (
                    <>
                      {result.schedule.slice(page, page + 6).map((r) => (
                        <Row
                          key={r.month}
                          title={monthName(shift(now, r.month), true)}
                          value={money(major(r.remaining)) + " left"}
                          sub={
                            money(major(r.payment)) +
                            " payment · " +
                            money(major(r.charge)) +
                            " interest"
                          }
                        />
                      ))}
                      {page > 0 && (
                        <Link
                          title="Previous six months"
                          press={() => turn(page - 6)}
                        />
                      )}
                      {page + 6 < result.months && (
                        <Link
                          title="Next six months"
                          press={() => turn(page + 6)}
                        />
                      )}
                    </>
                  )}
                </View>
              );
            })
          ) : (
            <Notice text="Enter zero or a positive amount." />
          )}
          <T c={gray}>
            Assumes fixed monthly payments starting next month, monthly
            interest, no fees and no new borrowing.
          </T>
        </>
      )}
    </Shell>
  );
}
