import React, { useState } from "react";
import { View } from "react-native";
import {
  Shell,
  H,
  T,
  Section,
  Row,
  Action,
  Field,
  useApp,
  s,
  gray,
} from "./ui";
import { Coins, Sun, Cloud, CloudRain } from "lucide-react-native";
import { weather, detect, reserve, recoveryPlan } from "./advice";
import { valid, short, round } from "./data";
export function Coach() {
  const { p, db, save, today, money, go } = useApp();
  const [v, set] = useState(p.price || ""),
    [cut, trim] = useState("5"),
    [msg, say] = useState("");
  const [essential, plan] = useState("0");
  const f = weather(db, today, valid(cut) ? +cut : 0);
  if (!f)
    return (
      <Shell setup title="Financial weather">
        <T>Confirm your balances and payday to get a forecast.</T>
        <Action title="Accounts" press={() => go("Wallets")} />
        <Action title="Pay schedule" press={() => go("Income")} />
      </Shell>
    );
  const change = valid(v) && reserve(db, today, +v);
  const recovery = valid(essential, true) && recoveryPlan(f, today, +essential);
  const Icon = f.free < 0 ? CloudRain : f.sky === "Clear" ? Sun : Cloud;
  return (
    <Shell setup title="Financial weather">
      <View style={s.panel}>
        <Icon size={46} color={f.free < 0 ? "#CF7884" : "#9677D9"} />
        <H>
          {f.sky} through {short(f.next.day)}
        </H>
        <T>
          Recorded spending averages {money(f.daily)} a day over seven days,
          excluding payments linked to bills. Your daily guide is{" "}
          {money(f.perDay)}.
        </T>
      </View>
      <Section title="Tomorrow’s balance" />
      <H>{money(f.tomorrow)}</H>
      <T c={gray}>
        Estimated spendable cash after today’s bills, protected funds and
        another average day of everyday spending. Missing entries can affect
        this estimate.
      </T>
      <Section title="Payday ritual" />
      <Row
        title="1. Confirm received income"
        sub="Record only new payments"
        press={() => go("Activity")}
      />
      <Row
        title="2. Review commitments"
        value={money(f.due)}
        press={() => go("Bills")}
      />
      <Row
        title="3. Check protected savings"
        value={money(f.protected)}
        press={() => go("Wallets")}
      />
      <Row title="4. Adjust allocations" press={() => go("Budget")} />
      <Section title="Save instead" />
      {p.wish && !msg && (
        <T>Reserving the full price removes the item from your wish list.</T>
      )}
      <Field
        number
        icon={Coins}
        label="Amount you skipped"
        value={v}
        set={(x) => {
          set(x);
          say("");
        }}
      />
      <T>
        {change
          ? "Leaves " +
            money(round(f.free - Number(v))) +
            " for this plan. This reserves cash in your budget without moving it at your bank."
          : "Reserve up to " +
            money(Math.max(0, f.free)) +
            ". Adjust the reserve in Accounts."}
      </T>
      <Action
        title="Confirm reserve"
        disabled={!change}
        press={() => {
          if (change) {
            save(
              p.wish && +v === +p.price
                ? {
                    ...change,
                    wishes: (db.wishes || []).filter((w) => w.id !== p.wish),
                  }
                : change,
            );
            say(money(+v) + " protected");
            set("");
          }
        }}
      />
      {!!msg && <T>{msg}</T>}
      <Section title="Recovery mode" />
      <T>
        {f.free < 0
          ? "Even with no extra spending, " +
            money(-f.free) +
            " is missing. Check overdue payments first and contact billers about dates before using savings."
          : f.daily > f.perDay
            ? "Aim to reduce the recent daily average by " +
              money(round(f.daily - f.perDay)) +
              ". Review repeat purchases below."
            : "Your recent pace fits your guide. Keep " +
              money(f.due) +
              " available for commitments."}
      </T>
      <Field
        icon={Coins}
        label="Essentials still to buy during this plan"
        number
        value={essential}
        set={plan}
      />
      <T c={gray}>
        Include groceries or transport still to buy. Include future bills. Leave out bills due today or overdue. This plan is a simulation.
      </T>
      {!recovery ? (
        <T>Enter zero or a positive amount.</T>
      ) : recovery.gap ? (
        <T>
          After essentials, the shortfall is {money(recovery.gap)}. Review the
          nearest payments below before committing any more cash.
        </T>
      ) : (
        <>
          <T>
            After essentials, aim for {money(recovery.daily)} a day in other
            spending.
          </T>
          {recovery.weekly.map((w) => (
            <Row
              key={w.start}
              title={short(w.start) + " – " + short(w.end)}
              value={money(w.limit)}
            />
          ))}
        </>
      )}
      {f.bills.map((b, i) => (
        <Row
          key={i}
          title={b.name}
          sub={short(b.date)}
          value={money(b.price)}
          press={() => go("Bills")}
        />
      ))}
      <Section title="Financial twin" />
      <Field
        number
        icon={Coins}
        label="Daily spending reduction"
        value={cut}
        set={trim}
      />
      <T>
        30-day projection at your recent pace, including scheduled pay and bills
      </T>
      <Row title="Current path" value={money(f.end)} />
      {valid(cut, true) && (
        <Row
          title="Lower spending"
          value={money(f.twin)}
          sub={money(round(f.twin - f.end)) + " difference"}
        />
      )}
      <Section title="Money detective" />
      <T>
        Repeated names in the last year. Check flagged changes against your
        receipts.
      </T>
      {detect(db.rows, today).map((r) => (
        <Row
          key={r.name}
          title={r.name}
          value={money(r.total)}
          sub={
            r.count +
            " purchases" +
            (r.spike ? " · Latest at least doubled" : "") +
            (r.recurring
              ? " · Possible " + r.recurring + "-day subscription"
              : "")
          }
          press={() => go("Activity")}
        />
      ))}
    </Shell>
  );
}
