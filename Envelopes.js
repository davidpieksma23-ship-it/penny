import { View, useWindowDimensions } from "react-native";
import { Penny } from "./Penny";
import { Panel, Banner } from "./Panels";
import { Chips, Sheet, Link, s, H, catIcon } from "./ui";
import React, { useState } from "react";
import { Shell, Section, Row, Calendar, Action, T, useApp, gray } from "./ui";
import {
  ledger,
  sum,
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
          <T b>Rollover · {db.rollFrom ? "On" : "Off"}</T>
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
  const { db, now, today, money, save } = useApp();
  const [sheet, show] = useState(null);
  const [notice, say] = useState("");
  const active = !!db.rollFrom;
  const next = shift(now, 1);
  const preview = ledger({ ...db, rollFrom: db.rollFrom || now }, next, today);
  const carry = preview.carry.slice(0, -1);
  const display = (v) => (db.hidden ? "••••" : money(v));
  const { width, fontScale } = useWindowDimensions();
  const stacked =
    width < 355 ||
    fontScale > 1.15 ||
    carry.some((v, i) => display(preview.limits[i]).length > 12);
  function update() {
    save({ rollFrom: active ? null : now });
    show(null);
    say(
      active
        ? "Rollover is off."
        : "Rollover is on. Your limits will update next month.",
    );
  }
  return (
    <Shell
      title="Rollover"
      footer={
        <Action
          light={active}
          title={active ? "Turn off rollover" : "Enable rollover"}
          press={() => (active ? show("off") : update())}
        />
      }
    >
      <Panel tone={2}>
        <View style={s.split}>
          <T b size={19} style={s.fill}>
            {monthName(next, true)} preview
          </T>
          <T
            b
            style={{
              paddingHorizontal: 13,
              paddingVertical: 4,
              borderRadius: 20,
              backgroundColor: active ? "#a3ebbf" : "#eee9e3",
            }}
          >
            {active ? "On" : "Off"}
          </T>
        </View>
        <View style={s.split}>
          <View style={s.fill}>
            <H size={30}>{display(sum(carry))}</H>
            <T size={15}>Available to carry forward</T>
          </View>
          {db.showPenny !== false && (
            <Penny size={80} look={db.look} mood="happy" still />
          )}
        </View>
      </Panel>
      {!!notice && (
        <T accessibilityLiveRegion="polite" b>
          {notice}
        </T>
      )}
      <T>
        Unused limits stay in the same categories next month. This preview
        assumes the month ends today.
      </T>
      <View
        style={{
          borderRadius: 16,
          overflow: "hidden",
          backgroundColor: "#fffaf4",
        }}
      >
        {!stacked && (
          <View style={[s.row, { backgroundColor: "#ffd4e1", padding: 10 }]}>
            {["Category", "Carry over", "New limit"].map((label, i) => (
              <T
                key={label}
                size={14}
                b
                style={{ flex: i ? 1 : 1.25, textAlign: i ? "right" : "left" }}
              >
                {label}
              </T>
            ))}
          </View>
        )}
        {carry.map((amount, i) => {
          const Icon = catIcon(i, db.names.length);
          const name = db.names[i];
          return (
            <View
              key={i}
              style={{
                padding: 10,
                borderBottomWidth: 1,
                borderColor: "#eee2d5",
                flexDirection: stacked ? "column" : "row",
                alignItems: stacked ? "stretch" : "center",
                gap: 10,
              }}
            >
              <View style={[s.row, stacked ? {} : { flex: 1.25 }]}>
                <View
                  style={{
                    backgroundColor: [
                      "#e9d8ff",
                      "#ffd4e1",
                      "#ccecff",
                      "#d6f3df",
                      "#ffeba1",
                    ][i % 5],
                    padding: 4,
                    borderRadius: 8,
                  }}
                >
                  <Icon size={16} />
                </View>
                <T b size={14} style={s.fill}>
                  {name}
                </T>
              </View>
              {[amount, preview.limits[i]].map((v, k) => (
                <T
                  key={k}
                  size={14}
                  b={!!k}
                  style={stacked ? {} : { flex: 1, textAlign: "right" }}
                >
                  {stacked ? (k ? "New limit · " : "Carry over · ") : ""}
                  {display(v)}
                </T>
              ))}
            </View>
          );
        })}
      </View>
      <Link title="How rollover works" press={() => show("help")} />
      {sheet === "help" && (
        <Sheet title="How rollover works" close={() => show(null)}>
          <Panel tone={1}>
            <H size={19}>Groceries example</H>
            <T>
              {money(500)} unused + {money(3000)} planned = {money(3500)}{" "}
              available.
            </T>
            <T>Your account balances stay the same.</T>
          </Panel>
          <T>
            Overspending and reserves don’t carry over. Turning rollover off
            removes carried limits.
          </T>
          <Action title="Got it" press={() => show(null)} />
        </Sheet>
      )}
      {sheet === "off" && (
        <Sheet title="Turn off rollover?" close={() => show(null)}>
          <T>
            Carried limits will be removed. Turning rollover back on starts
            fresh in that month. Your transactions stay unchanged.
          </T>
          <Action title="Turn off" press={update} />
          <Action light title="Keep rollover on" press={() => show(null)} />
        </Sheet>
      )}
    </Shell>
  );
}
