import React, { useState } from "react";
import { Shell, Section, Row, Calendar, Action, T, useApp, gray } from "./ui";
import { stamp, paychecks, short, uid, round, days, shift } from "./data";
import { detect } from "./advice";
export function Envelopes() {
  const { db, save, L, m, now, today, money, monthPicker, go } = useApp();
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
      <Row title="Financial calendar" value={m} press={() => monthPicker()} />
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
      <Section title="Envelope balances" />
      <T>
        Unused category limits carry forward from the month you enable rollover.
        This changes planning limits only. Turning it off removes carryovers.
      </T>
      <Action
        title={db.rollFrom ? "Disable rollover" : "Enable automatic rollover"}
        press={() => save({ rollFrom: db.rollFrom ? null : now })}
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
      <Section title="Possible subscriptions" />
      <T>
        Three similar monthly charges suggest a renewal. Confirm to add a
        monthly bill starting after the latest charge.
      </T>
      {!suspects.length && <T c={gray}>No new matches.</T>}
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
                  price: x.latest.amount,
                  day: +x.latest.day.slice(-2),
                  start: shift(x.latest.day.slice(0, 7), 1),
                },
              ],
            })
          }
        />
      ))}
    </Shell>
  );
}
