import React from "react";
import { useApp, Sheet, Field, T, Action, Link, Chips, Row, gray } from "./ui";
import { propose } from "./budgetActions";
import { balance, major, cents } from "./wallet";
export function ChatEntry({ draft: d, edit, preview }) {
  const { db, today, money, choose, go } = useApp();
  if (!d) return null;
  const update = (patch) => edit({ ...d, ...patch });
  const accounts = (db.wallets || []).map((w) => w.name),
    categories = db.names.slice(0, -1);
  const valid =
    d.income !== null &&
    d.method &&
    d.name.trim() &&
    /^\d+(?:\.\d{1,2})?$/.test(d.amount) &&
    Number(d.amount) > 0 &&
    (d.income || d.cat >= 0);
  const current = balance(db, d.method);
  return (
    <Sheet title="Review transaction" close={() => edit(null)}>
      <Chips
        items={["Income", "Expense"]}
        index={d.income === null ? -1 : d.income ? 0 : 1}
        change={(i) => update({ income: i === 0 })}
      />
      {d.income === null && <T>Did you receive or spend this money?</T>}
      {d.units && d.units !== db.currency && (
        <T>Enter the equivalent in {db.currency}. No conversion was applied.</T>
      )}
      <Field
        label={"Amount · " + db.currency}
        value={d.amount}
        keyboardType="decimal-pad"
        set={(v) => update({ amount: v.replaceAll(",", "") })}
      />
      <Field
        label="Description"
        value={d.name}
        set={(name) => update({ name })}
      />
      {accounts.length ? (
        <Row
          title="Account"
          value={d.method || "Choose"}
          press={() =>
            choose("Account", accounts, accounts.indexOf(d.method), (i) =>
              update({ method: accounts[i] }),
            )
          }
        />
      ) : (
        <Link
          title="Set up a wallet"
          press={() => {
            edit(null);
            go("Wallets");
          }}
        />
      )}
      {d.income === false && (
        <Row
          title="Category"
          value={categories[d.cat] || "Choose"}
          press={() =>
            choose("Category", categories, d.cat, (i) => update({ cat: i }))
          }
        />
      )}
      {!!valid && (
        <>
          <T c={gray}>
            {d.method} · {money(major(current))} →{" "}
            {money(
              major(current + (d.income ? 1 : -1) * cents(Number(d.amount))),
            )}
          </T>
          <Action
            title="Review entry"
            press={() => {
              preview(
                propose(db, today, "", { ...d, amount: Number(d.amount) }),
              );
              edit(null);
            }}
          />
        </>
      )}
      <Link title="Cancel" press={() => edit(null)} />
    </Sheet>
  );
}
