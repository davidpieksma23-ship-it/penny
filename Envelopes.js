import { Panel, Banner } from "./Panels";
import { Chips } from "./ui";
import React, { useState } from "react";
import { Shell, Section, Row, Calendar, Action, T, useApp, gray } from "./ui";
import {
  ledger,
  monthName,
  stamp,
  paychecks,
  short,
  uid,
  round,
  days,
  shift,
} from "./data";
import { detect } from "./advice";
export function Envelopes() {
  const { db, save, L, m, now, today, money, monthPicker, go, p } = useApp();
  const [tab, setTab] = useState(p.calendar ? 1 : 0);
  const [day, pick] = useState(null);
  const events = [
    ...L.rows.map((t) => ({
      day: t.day,
      name: t.name,
      amount: t.amount,
      type: t.to
        ? "Transfer"
        : t.refund
          ? "Refund"
          : t.cat < 0
            ? "Income"
            : "Expense",
    })),
    ...L.pending.map((b) => ({
      name: b.name,
      amount: b.price,
      day: stamp(m, b.day),
      type: "Unpaid",
    })),
    ...paychecks(db, m).map((t) => ({
      ...t,
      name: "Payday",
      type: "Scheduled",
    })),
    ...db.goals
      .filter((g) => g.deadline === m)
      .map((g) => ({
        day: stamp(m, days(m)),
        name: g.name,
        amount: g.target,
        type: "Goal target",
      })),
  ].sort((a, b) => a.day.localeCompare(b.day));
  const suspects = detect(db.rows, today).filter(
    (x) =>
      x.recurring === 30 &&
      !db.bills.some((b) => b.name.toLowerCase() === x.name.toLowerCase()),
  );
  return (
    <Shell setup title="Envelopes">
      <Chips items={["Balances", "Calendar"]} index={tab} change={setTab} />
      {tab === 1 ? (
        <>
          <Row
            title="Financial calendar"
            value={m}
            press={() => monthPicker()}
          />
          <Calendar
            m={m}
            marked={events.map((e) => +e.day.slice(-2))}
            selected={day}
            choose={(i) => pick(i === day ? null : i)}
          />
          <T c={gray}>Tap a day to filter. Tap again for the whole month.</T>
          {events
            .filter((e) => !day || +e.day.slice(-2) === day)
            .map((e, i) => (
              <Row
                key={i}
                title={e.name}
                sub={short(e.day) + " · " + e.type}
                value={money(e.amount)}
              />
            ))}
        </>
      ) : (
        <>
          <Banner
            title="Category envelopes"
            hint="See what carried forward and what’s left to spend."
            tone={0}
          />
          <Row
            title="Rollover"
            value={db.rollFrom ? "On" : "Off"}
            press={() => go("Rollover")}
          />
          {L.used.map((n, i) => (
            <Row
              key={i}
              title={db.names[i]}
              sub={money(L.carry[i]) + " carried in"}
              value={money(round(L.limits[i] - n))}
              press={() => go("Category", { i })}
            />
          ))}
        </>
      )}
      {suspects.length > 0 && (
        <>
          <Section title="Possible subscriptions" />
          <T>
            Three similar monthly charges suggest a renewal. Confirm to add a
            monthly bill starting after the latest charge.
          </T>

          {suspects.map((x) => (
            <Action
              key={x.name}
              title={"Add " + x.name + " · " + money(x.latest.amount)}
              press={() =>
                save({
                  bills: [
                    ...db.bills,
                    {
                      id: uid(),
                      name: x.name,
                      subscription: true,
                      price: x.latest.amount,
                      day: +x.latest.day.slice(-2),
                      start: shift(x.latest.day.slice(0, 7), 1),
                    },
                  ],
                })
              }
            />
          ))}
        </>
      )}
      <Action
        light
        title="Manage subscriptions"
        press={() => go("Subscriptions")}
      />
    </Shell>
  );
}

export function Rollover() {
  const { db, now, today, save, money, go } = useApp();
  const [confirm, ask] = useState(false);
  const [notice, say] = useState("");
  const active = !!db.rollFrom;
  const next = shift(now, 1);
  const preview = ledger({ ...db, rollFrom: db.rollFrom || now }, next, today);
  return (
    <Shell title="Rollover">
      <Banner
        art="savingCat"
        tone={2}
        title={
          active
            ? "On since " + monthName(db.rollFrom, true)
            : "Carry unused limits forward"
        }
      />
      <T>
        At month end, Penny adds each category’s unused limit to the same
        category next month. Overspending never carries forward.
      </T>
      <Panel tone={1}>
        <T b>Example · Groceries</T>
        <T>
          {money(500)} left + {money(3000)} next month = {money(3500)}{" "}
          available.
        </T>
        <T>Your account balance stays the same.</T>
      </Panel>
      <Section title={monthName(next, true) + " preview"} />
      <T>
        If this month ended today, these amounts would carry over. The reserve
        is excluded.
      </T>
      {preview.carry.slice(0, -1).map((amount, i) => (
        <Row
          key={i}
          title={db.names[i]}
          value={db.hidden ? "••••" : "+" + money(amount)}
          sub={
            db.hidden ? undefined : "Next limit · " + money(preview.limits[i])
          }
        />
      ))}
      {!!notice && (
        <T accessibilityLiveRegion="polite" b>
          {notice}
        </T>
      )}
      {confirm && (
        <T>
          Turning off rollover removes carried limits. Turning it on later
          starts fresh in that month. Your transactions stay unchanged.
        </T>
      )}
      <Action
        title={
          !active
            ? "Enable automatic rollover"
            : confirm
              ? "Confirm turn off"
              : "Turn off rollover"
        }
        press={() => {
          if (active && !confirm) {
            ask(true);
            say("");
            return;
          }
          save({ rollFrom: active ? null : now });
          ask(false);
          say(
            active
              ? "Rollover is off."
              : "Rollover is on. Penny will update limits automatically next month.",
          );
        }}
      />
      {confirm && (
        <Action light title="Keep rollover on" press={() => ask(false)} />
      )}
    </Shell>
  );
}
