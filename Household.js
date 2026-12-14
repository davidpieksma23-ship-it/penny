import { settlements, shares } from "./settlement";
import { shift, monthName } from "./data";
import React, { useState } from "react";
import {
  Shell,
  T,
  H,
  Section,
  Row,
  Field,
  Action,
  Link,
  Notice,
  useApp,
  gray,
} from "./ui";
import { User, Coins, Store } from "lucide-react-native";
import { fmt, valid } from "./data";
import { major, cents } from "./wallet";
import { request } from "./cloud";
import { session } from "./storage";
export function Household() {
  const { db, today } = useApp();
  const [period, changeMonth] = useState(today.slice(0, 7)),
    [selected, pick] = useState([]);
  const [board, show] = useState(),
    [me, who] = useState(""),
    [owner, host] = useState(""),
    [email, type] = useState(""),
    [limit, cap] = useState(""),
    [label, name] = useState(""),
    [amount, set] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function run(action, fields = {}) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const a = JSON.parse(await session.get());
      const result = await request(
        a.base,
        "household",
        {
          action,
          owner: board?.owner || owner.trim().toLowerCase(),
          ...fields,
        },
        a.token,
      );
      who(a.email);
      show(result);
      pick([]);
      type("");
      name("");
      set("");
    } catch (e) {
      if (e.status === 403 || e.status === 401) {
        show(null);
        pick([]);
      }
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const entries = board?.entries.filter((t) => t.day.startsWith(period)) || [];
  const transfers = settlements(entries);
  const people = [me, ...selected];
  const money = (v) => fmt(major(v), board.currency, true, db.locale);
  return (
    <Shell title="Shared household" setup>
      <T c={gray}>
        Online only. Members see each other’s email addresses and shared
        entries. Your personal ledger stays separate.
      </T>
      <Notice text={error} />
      {!board ? (
        <>
          <Field
            label="Monthly household limit"
            icon={Coins}
            number
            value={limit}
            set={cap}
          />
          <Action
            title={"Create household in " + db.currency}
            disabled={busy || !valid(limit)}
            press={() =>
              run("create", {
                owner: "",
                limit: cents(+limit),
                currency: db.currency,
              })
            }
          />
          <Field
            label="Owner email (blank for your own)"
            icon={User}
            value={owner}
            set={host}
          />
          <Action
            title="Open household"
            disabled={busy}
            press={() => run("read")}
          />
        </>
      ) : (
        <>
          <H>
            {money(board.cap - entries.reduce((n, t) => n + t.amount, 0))} left
          </H>
          <T>
            {monthName(period, true)} · {money(board.cap)} limit · {board.owner}
          </T>
          <Link
            title="Previous month"
            press={() => changeMonth(shift(period, -1))}
          />
          {period < today.slice(0, 7) && (
            <Link
              title="Next month"
              press={() => changeMonth(shift(period, 1))}
            />
          )}
          <Action
            title="Refresh shared entries"
            disabled={busy}
            press={() => run("read")}
          />
          {period === today.slice(0, 7) && (
            <>
              <Field
                icon={Store}
                label="Shared purchase"
                value={label}
                set={name}
              />
              <Field
                icon={Coins}
                label="Amount"
                number
                value={amount}
                set={set}
              />
              {board.supportsSplits ? (
                <>
                  <Section title="Split equally" />
                  <T c={gray}>
                    You paid. Select the people sharing this purchase with you.
                    Leave everyone unselected for a budget-only entry.
                  </T>
                  {[board.owner, ...board.members]
                    .filter((e) => e !== me)
                    .map((e) => (
                      <Row
                        key={e}
                        title={e}
                        value={selected.includes(e) ? "Included" : "Include"}
                        press={() =>
                          pick(
                            selected.includes(e)
                              ? selected.filter((x) => x !== e)
                              : [...selected, e],
                          )
                        }
                      />
                    ))}
                  {selected.length > 0 &&
                    valid(amount) &&
                    shares(cents(+amount), me, people).map((x) => (
                      <Row
                        key={x.email}
                        title={x.email === me ? "Your share" : x.email}
                        value={money(x.amount)}
                      />
                    ))}
                </>
              ) : (
                <T>Update your Penny server to enable splits.</T>
              )}
              <Action
                title="Post shared expense"
                disabled={busy || !valid(amount) || !label.trim()}
                press={() =>
                  run("spend", {
                    amount: cents(+amount),
                    label,
                    day: today,
                    people: selected.length ? people : undefined,
                  })
                }
              />
            </>
          )}
          <Section title="Suggested repayments" />
          <T c={gray}>
            Based on this month’s splits. Payments made outside Penny are
            excluded. No money moves here.
          </T>
          {!transfers.length && <T>No repayments calculated.</T>}
          {transfers.map((t) => (
            <Row
              key={t.from + " " + t.to}
              title={t.from}
              sub={"Pays " + t.to}
              value={money(t.amount)}
            />
          ))}
          <Section title="Purchases" />
          {entries.map((t) => (
            <React.Fragment key={t.id}>
              <Row
                title={t.label}
                sub={
                  t.day +
                  " · " +
                  t.payer +
                  (t.people?.length
                    ? " · Split with " +
                      t.people.filter((x) => x !== t.payer).join(", ")
                    : "")
                }
                value={money(t.amount)}
              />
              {(me === board.owner || me === t.payer) && (
                <Link
                  title="Undo entry"
                  press={() => run("undo", { id: t.id })}
                />
              )}
            </React.Fragment>
          ))}
          <Section title="Members" />
          {board.members.map((email) => (
            <Row
              key={email}
              title={email}
              sub={me === board.owner ? "Tap to revoke access" : undefined}
              press={
                me === board.owner ? () => run("remove", { email }) : undefined
              }
            />
          ))}
          {me === board.owner && (
            <>
              <Field
                label="Registered member email"
                icon={User}
                value={email}
                set={type}
              />
              <Action
                title="Grant shared access"
                disabled={!email.trim() || busy}
                press={() => run("add", { email })}
              />
              <T>Ask them to open this household with your email address.</T>
            </>
          )}
          <Link title="Close household" press={() => show(null)} />
        </>
      )}
    </Shell>
  );
}
