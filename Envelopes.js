import { Banner } from "./Panels";
import { Chips } from "./ui";
import React, { useState } from "react";
import { Shell, Section, Row, Calendar, Action, T, useApp, gray } from "./ui";
import { stamp, paychecks, short, uid, round, days, shift } from "./data";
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
            hint="Unused limits can go to protected savings after you approve."
            tone={0}
          />
          <T b>Rollover · {db.rollFrom ? "On" : "Off"}</T>
          {L.used.map((n, i) => (
            <Row
              key={i}
              title={db.names[i]}
              sub={money(n) + " spent"}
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

export { Rollover } from "./Rollover";
