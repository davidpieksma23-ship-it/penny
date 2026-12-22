import React, { useState } from "react";
import { View } from "react-native";
import { Wallet, PiggyBank } from "lucide-react-native";
import { Btn, Action, Field, Link, T, Sheet, Notice, useApp, s } from "./ui";
import { Panel } from "./Panels";
import { balance, major } from "./wallet";
import { setupMobile } from "./mobileLedger";

function Choice({ title, selected, press }) {
  return (
    <Btn
      label={title}
      selected={selected}
      onPress={press}
      style={[
        s.center,
        {
          borderRadius: 14,
          minHeight: 44,
          paddingHorizontal: 12,
          backgroundColor: selected ? "#ffeba1" : "#e9d8ff",
        },
      ]}
    >
      <T b size={15}>
        {selected ? "✓ " + title : title}
      </T>
    </Btn>
  );
}
export function MobileBalances({ device }) {
  const { db, save, money, go } = useApp();
  const [form, edit] = useState(null);
  const [error, warn] = useState("");
  const [busy, setBusy] = useState(false);
  if (db.currency !== "KES" || !device) return null;
  const plan = db.mobileLedger;
  const active = plan?.device === device;
  const wallets = db.wallets || [];
  const defaults = ["M-PESA", "Ziidi"];
  const names = [/^m[ -]?pesa$/i, /^ziidi$/i].map(
    (re, i) =>
      wallets.find((w) => w.id === (i ? plan?.ziidi : plan?.mpesa))?.name ||
      wallets.find((w) => re.test(w.name.trim()))?.name ||
      defaults[i],
  );
  const live =
    active &&
    names.every((n, i) =>
      wallets.some(
        (w) =>
          w.name === n && !w.archived && w.id === (i ? plan.ziidi : plan.mpesa),
      ),
    );
  function start() {
    warn("");
    edit({
      names,
      values: ["", ""],
      category: plan?.category ?? -1,
      rows: db.rows,
      wallets: db.wallets,
    });
  }
  return (
    <Panel tone={0}>
      <T b size={20}>
        M-PESA & Ziidi
      </T>
      <T>
        {live
          ? "Automatic recording is on for this phone. Receipts that don’t match stay in drafts."
          : "Enter your current balances once. Penny can then record matching receipts automatically."}
      </T>
      {live &&
        names.map((name) => (
          <View key={name} style={[s.split, { flexWrap: "wrap" }]}>
            <T b>{name}</T>
            <T b>
              {db.hidden ? "••••" : money(major(balance(db, name)), true)}
            </T>
          </View>
        ))}
      <Action
        title={
          !db.confirmed
            ? "Confirm accounts"
            : live
              ? "Update balances"
              : "Set up automatic recording"
        }
        press={() => (db.confirmed ? start() : go("Wallets"))}
      />
      {active && (
        <Link
          title="Turn off automatic recording"
          press={() => save({ mobileLedger: null })}
        />
      )}
      {!!form && (
        <Sheet title="Current balances" close={() => edit(null)}>
          <T>
            Enter what each account holds right now. Penny adjusts opening
            balances and keeps your history. Older drafts stay separate.
          </T>
          {defaults.map((label, i) => {
            const choices = [
              ...new Set([
                form.names[i],
                ...wallets.filter((w) => !w.archived).map((w) => w.name),
                names[i],
              ]),
            ].filter(
              (n) =>
                n !== form.names[1 - i] &&
                !wallets.some((w) => w.name === n && w.archived),
            );
            return (
              <View key={label} style={s.stack}>
                <T b>{label} account</T>
                <View style={s.wrap}>
                  {choices.map((n) => (
                    <Choice
                      selected={n === form.names[i]}
                      key={n}
                      title={
                        n + (wallets.some((w) => w.name === n) ? "" : " (new)")
                      }
                      press={() =>
                        edit({
                          ...form,
                          names: form.names.map((x, j) => (i === j ? n : x)),
                          values: form.values.map((v, j) => (i === j ? "" : v)),
                        })
                      }
                    />
                  ))}
                </View>
                <Field
                  icon={i ? PiggyBank : Wallet}
                  label={label + " balance"}
                  number
                  value={form.values[i]}
                  set={(v) =>
                    edit({
                      ...form,
                      values: form.values.map((x, j) => (i === j ? v : x)),
                    })
                  }
                />
              </View>
            );
          })}
          <T b>Category for new expenses</T>
          <View style={s.wrap}>
            {db.names.slice(0, -1).map((name, i) => (
              <Choice
                selected={form.category === i}
                key={i}
                title={name}
                press={() => edit({ ...form, category: i })}
              />
            ))}
          </View>
          <T size={15}>
            New matching payments, income and Ziidi transfers update your budget
            when Penny is open or next unlocked. You can edit categories later.
            This never moves real money.
          </T>
          <Notice text={error} />
          <Action
            disabled={busy}
            title="Confirm and turn on"
            press={() => {
              if (form.rows !== db.rows || form.wallets !== db.wallets)
                return warn(
                  "Your accounts changed. Reopen setup and check the balances.",
                );
              const result = setupMobile(
                db,
                device,
                form.names,
                form.values,
                form.category,
              );
              if (result.error) return warn(result.error);
              setBusy(true);
              save(result.change);
              edit(null);
              setBusy(false);
            }}
          />
        </Sheet>
      )}
    </Panel>
  );
}
