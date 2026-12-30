import React, { useState } from "react";
import { View } from "react-native";
import {
  Wallet,
  Landmark,
  CalendarDays,
  Plus,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
} from "lucide-react-native";
import {
  useApp,
  s,
  Shell,
  Sheet,
  Action,
  T,
  Btn,
  Row,
  Link,
  Field,
  gray,
  red,
  palette,
} from "./ui";
import { Graph } from "./Scenes";
import { major, cents, totals } from "./wallet";
import { worth } from "./financialDecisions";
import { valid, uid, short } from "./data";
import { Arrive } from "./Motion";

const card = {
  backgroundColor: "#fffdfa",
  borderRadius: 21,
  borderWidth: 1,
  borderColor: "#36241914",
  padding: 15,
  gap: 9,
};
const date = (d) => short(d) + ", " + d.slice(0, 4);

function AssetEditor({ asset, close }) {
  const { save, db } = useApp(),
    [name, label] = useState(asset.name || ""),
    [value, set] = useState(asset.id ? String(major(asset.value)) : ""),
    [confirm, ask] = useState(false);
  function commit(remove) {
    const item = {
      id: asset.id || uid(),
      name: name.trim(),
      value: cents(+value),
    };
    if (
      save((current) => {
        const old = current.assets || [];
        return {
          assets: remove
            ? old.filter((a) => a.id !== asset.id)
            : asset.id
              ? old.map((a) => (a.id === asset.id ? item : a))
              : [...old, item],
        };
      }) !== false
    )
      close();
  }
  return (
    <Sheet
      title={confirm ? "Remove asset?" : asset.id ? "Edit asset" : "Add asset"}
      close={close}
    >
      {confirm ? (
        <>
          <T>
            Remove {asset.name} from your assets? Saved history will stay
            unchanged.
          </T>
          <Action title="Remove asset" press={() => commit(true)} />
          <Action light title="Cancel" press={() => ask(false)} />
        </>
      ) : (
        <>
          <T c={gray}>
            Only include things you own outside your Penny accounts.
          </T>
          <Field
            label="Asset"
            placeholder="e.g. Land"
            value={name}
            set={label}
          />
          <Field
            label={"Value (" + db.currency + ")"}
            number
            value={value}
            set={set}
          />
          <Action
            title={asset.id ? "Update asset" : "Save asset"}
            disabled={!name.trim() || !valid(value)}
            press={() => commit(false)}
          />
          {asset.id && (
            <Row icon={Trash2} title="Remove asset" press={() => ask(true)} />
          )}
        </>
      )}
    </Sheet>
  );
}
export function Worth() {
  const { db, today, save, go, money } = useApp(),
    [editing, edit] = useState(null),
    [selected, pick] = useState(null),
    [history, show] = useState(false);
  const w = worth(db);
  if (!w)
    return (
      <Shell title="Net worth">
        <View style={card}>
          <Wallet />
          <T b size={23}>
            Start with your accounts
          </T>
          <T>Set your balances to see what you own minus what you owe.</T>
          <Action title="Set up accounts" press={() => go("Wallets")} />
        </View>
      </Shell>
    );
  const fmt = (n) => (db.hidden ? "••••" : money(n, true));
  const list = [...(db.snapshots || [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const current = list.find((x) => x.date === today),
    past = list.filter((x) => x.date < today).slice(-6);
  const points = [...past, { date: today, value: cents(w.net) }],
    previous = past.at(-1);
  const delta = previous ? major(cents(w.net) - previous.value) : 0;
  const idx = points.findIndex((p) => p.date === selected),
    focus = idx < 0 ? points.length - 1 : idx;
  const accounts = totals(db).values;
  const loans = (db.debts || []).reduce((n, d) => n + d.balance, 0);
  const overdraft = accounts.reduce((n, a) => n + Math.max(0, -a.value), 0);
  const positive = accounts.reduce((n, a) => n + Math.max(0, a.value), 0);
  const unchanged = current?.value === cents(w.net);
  return (
    <Shell
      title="Net worth"
      right={
        <Btn label="Add asset" style={s.round} onPress={() => edit({})}>
          <Plus />
        </Btn>
      }
    >
      <Arrive
        style={{ ...card, backgroundColor: palette.tones[0], padding: 19 }}
      >
        <View style={s.split}>
          <T b>Assets minus debts</T>
          <TrendingUp />
        </View>
        <T b size={36}>
          {fmt(w.net)}
        </T>
        {previous && !db.hidden ? (
          <T>
            {delta === 0
              ? "No change"
              : (delta > 0 ? "Up " : "Down ") + fmt(Math.abs(delta))}{" "}
            since {date(previous.date)}
          </T>
        ) : (
          <T size={14}>As of {date(today)}</T>
        )}
        {!db.hidden && w.assets + w.debts > 0 && (
          <View
            style={{
              flexDirection: "row",
              height: 10,
              overflow: "hidden",
              borderRadius: 10,
            }}
          >
            <View style={{ flex: w.assets, backgroundColor: "#247d72" }} />
            <View style={{ flex: w.debts, backgroundColor: "#cd515f" }} />
          </View>
        )}
      </Arrive>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {[
          [0, "Assets", w.assets, ArrowUpRight],
          [1, "Debts", w.debts, ArrowDownRight],
        ].map(([i, label, value, Icon]) => (
          <View
            key={label}
            style={{
              ...card,
              flex: 1,
              backgroundColor: i ? "#ffdfdf" : "#d5f2e9",
              padding: 13,
            }}
          >
            <View style={s.split}>
              <T b>{label}</T>
              <Icon color={i ? red : "#18685a"} size={19} />
            </View>
            <T b size={20}>
              {fmt(value)}
            </T>
          </View>
        ))}
      </View>
      <View style={card}>
        <View style={s.split}>
          <T b size={20}>
            History
          </T>
          {list.length > 0 && (
            <Link title="View all" press={() => show(true)} />
          )}
        </View>
        {db.hidden ? (
          <T>Balances hidden</T>
        ) : previous ? (
          <>
            <View style={s.split}>
              <T>{date(points[focus].date)}</T>
              <T b>{fmt(major(points[focus].value))}</T>
            </View>
            <Graph
              values={points.map((x) => major(x.value))}
              selected={focus}
              onPick={(i) => pick(points[i].date)}
            />
            <View style={s.split}>
              <T size={13}>{short(points[0].date)}</T>
              <T size={13}>Today</T>
            </View>
          </>
        ) : (
          <T c={gray}>
            {current
              ? "Today’s balance is saved. Come back another day to see the change."
              : "Save today’s balance to start tracking changes over time."}
          </T>
        )}
        <Action
          icon={CalendarDays}
          title={
            unchanged
              ? "Saved today"
              : current
                ? "Update today’s balance"
                : "Save today’s balance"
          }
          disabled={unchanged}
          press={() => {
            save({
              snapshots: [
                ...list.filter((x) => x.date !== today),
                { date: today, value: cents(w.net) },
              ],
            });
            pick(null);
          }}
        />
      </View>
      <T b size={21}>
        What you own
      </T>
      <Row
        icon={Wallet}
        title="Account balances"
        sub="Positive balances only"
        value={fmt(major(positive))}
        press={() => go("Wallets")}
      />
      {(db.assets || []).map((a) => (
        <Row
          key={a.id}
          title={a.name}
          value={fmt(major(a.value))}
          press={() => edit(a)}
        />
      ))}
      <Action
        light
        title="Add an outside asset"
        icon={Plus}
        press={() => edit({})}
      />
      <T b size={21}>
        What you owe
      </T>
      <Row
        icon={Landmark}
        title="Loans"
        value={fmt(major(loans))}
        press={() => go("Debts")}
      />
      {!!overdraft && (
        <Row
          title="Negative account balances"
          value={fmt(major(overdraft))}
          press={() => go("Wallets")}
        />
      )}
      {editing && <AssetEditor asset={editing} close={() => edit(null)} />}
      {history && (
        <Sheet title="Saved balances" close={() => show(false)}>
          {[...list].reverse().map((x) => (
            <Row
              key={x.date}
              title={date(x.date)}
              value={fmt(major(x.value))}
            />
          ))}
        </Sheet>
      )}
    </Shell>
  );
}
