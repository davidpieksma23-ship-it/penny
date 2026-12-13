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
  const { db, now, save, money } = useApp(),
    loans = db.debts || [];
  const [draft, edit] = useState(),
    [extra, set] = useState("0"),
    [error, warn] = useState("");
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
          id: id || uid(),
          name: name.trim(),
          balance: cents(+balance),
          minimum: cents(+minimum),
          apr: +apr,
        },
      ],
    });
    edit(null);
    warn("");
  }
  if (draft)
    return (
      <Shell setup title="Debt details" back={() => edit(null)}>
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
          <Link
            title="Remove from planner"
            press={() => {
              save({ debts: loans.filter((d) => d.id !== draft.id) });
              edit(null);
            }}
          />
        )}
      </Shell>
    );
  return (
    <Shell title="Debt planner" setup>
      <T c={gray}>
        Compare monthly payoff plans. These estimates are independent of
        accounts and payments. Add real commitments under Bills.
      </T>
      {loans.map((d) => (
        <Row
          key={d.id}
          title={d.name}
          sub={d.apr + "% APR · " + money(major(d.minimum)) + " minimum"}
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
      {loans.length > 0 && (
        <>
          <Field
            label="Extra each month"
            number
            icon={Coins}
            value={extra}
            set={set}
          />
          {valid(extra, true) ? (
            ["Snowball", "Avalanche"].map((method) => {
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
