import {RateCard} from "./SavingsRate";
import { palette } from "./ui";
import { Pocket } from "./MoneyMotion";
import React, { useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Choices } from "./AccountPicker";
import {
  Coins,
  Wallet,
  Pencil,
  ShieldCheck,
  PiggyBank,
  Unlock,
  FileDown,
  Archive,
  ArchiveRestore,
  Trash2,
} from "lucide-react-native";
import {
  Shell,
  Row,
  Link,
  Sheet,
  Action,
  T,
  H,
  Field,
  Chips,
  Notice,
  useApp,
  s,
} from "./ui";
import { Panel, Tiles } from "./Panels";
import { Arrive } from "./Motion";
import { Figure } from "./Paper";
import { useMotionOff } from "./ui";
const menu = (backgroundColor) => ({
  backgroundColor,
  borderRadius: 17,
  paddingVertical: 12,
});
function AccountAmount({ value }) {
  const { money } = useApp(),
    reduce = useMotionOff();
  const [display, draw] = useState(value),
    last = React.useRef(value);
  React.useEffect(() => {
    const from = last.current;
    if (reduce || from === value) {
      last.current = value;
      draw(value);
      return;
    }
    let id, start;
    function frame(t) {
      start ??= t;
      const progress = Math.min(1, (t - start) / 300);
      last.current = Math.round(value + (from - value) * (1 - progress) ** 3);
      draw(last.current);
      if (progress < 1) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [value, reduce]);
  return (
    <Figure size={34}>{money(major(reduce ? value : display), true)}</Figure>
  );
}
import {
  totals,
  major,
  cents,
  effect,
  assigned,
  reserveChange,
} from "./wallet";
import { short, valid, forecast } from "./data";
import { exportText } from "./exportText";
export function AccountView() {
  const { db, p, go, money, choose, save, nav, today } = useApp();
  const [hidden, hide] = useState(!!db.hidden);
  const display = (...args) => (hidden ? "••••" : money(...args));
  const [name, pick] = useState(p.name),
    [mode, tab] = useState(0),
    [sheet, open] = useState(p.options ? "Options" : ""),
    [amount, set] = useState(""),
    [reason, why] = useState(""),
    [error, warn] = useState("");
  const accounts = totals(db)?.values || [],
    i = accounts.findIndex((a) => a.name === name),
    w = accounts[i];
  if (!w)
    return (
      <Shell title="Account">
        <T>Account unavailable.</T>
      </Shell>
    );
  const rows = db.rows
      .filter((t) => t.method === name || t.to === name)
      .sort((a, b) => b.day.localeCompare(a.day)),
    held = w.held || 0,
    unassigned = (db.protectedMinor || 0) - assigned(db);
  const change =
    valid(amount) && reserveChange(db, w.id, cents(+amount), sheet);
  function select(j) {
    pick(accounts[j].name);
    warn("");
  }
  function close() {
    open("");
    set("");
    why("");
    warn("");
  }
  const swipe = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .failOffsetY([-12, 12])
    .runOnJS(true)
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 32)
        select(
          (i + (e.translationX < 0 ? 1 : -1) + accounts.length) %
            accounts.length,
        );
    });
  async function statement() {
    try {
      await exportText(
        "Penny-statement.csv",
        [
          "Date,Description,Amount (" + db.currency + ")",
          ...rows.map((t) =>
            [
              t.day,
              '"' +
                String(t.name)
                  .replace(/^[=+@-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
              major(effect(t, name)),
            ].join(","),
          ),
        ].join("\n"),
        "text/csv",
      );
    } catch {
      warn("Could not export this statement.");
    }
  }
  return (
    <Shell
      title="Account"
      right={<Link title="•••" press={() => open("Options")} />}
    >
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View collapsable={false}>
          <Arrive kind="slide">
            <Panel tone={i % 5}>
              <Row
                title={name}
                icon={Wallet}
                value={i + 1 + " / " + accounts.length}
                press={() => open("Switch")}
              />
              <Pocket hidden={hidden} hide={hide}>
                {hidden ? (
                  <T b size={31}>
                    ••••
                  </T>
                ) : (
                  <AccountAmount value={w.value} />
                )}
              </Pocket>
              {(!w.spendable || held > 0) && (
                <T>
                  {w.spendable
                    ? "Available here · " + display(major(w.value - held), true)
                    : "Excluded from Safe to spend"}
                </T>
              )}
              {w.spendable && (
                <Row
                  icon={ShieldCheck}
                  title="Protected"
                  value={display(major(held))}
                  press={() =>
                    open(held || unassigned > 0 ? "Savings" : "Protect")
                  }
                />
              )}
            </Panel>
          </Arrive>
        </View>
      </GestureDetector>
      <RateCard w={w} display={display} />
      {!w.archived && (
        <Tiles
          items={[
            [
              "Add money",
              "Record income",
              () => go("Entry", { income: true, account: name }),
            ],
            [
              "Transfer",
              "To another account",
              () => go("Entry", { transfer: true, account: name }),
            ],
          ]}
        />
      )}
      <Chips items={["Activity", "Overview"]} index={mode} change={tab} />
      {mode === 0 ? (
        <>
          {!rows.length && <T>No transactions yet.</T>}
          {rows.slice(0, 6).map((t) => (
            <Row
              key={t.id}
              title={t.name}
              sub={short(t.day)}
              value={display(major(effect(t, name)), true)}
              press={() => go("Details", { id: t.id })}
            />
          ))}
          <Row
            title="Account history"
            press={() => go("Activity", { account: name })}
          />
        </>
      ) : (
        <>
          <T>
            {w.kind} · Opening balance {display(major(w.opening))}
          </T>
          {["Money in", "Money out"].map((title, j) => (
            <Row
              key={title}
              title={title}
              value={display(
                major(
                  rows.reduce(
                    (n, t) => n + Math.max(0, (j ? -1 : 1) * effect(t, name)),
                    0,
                  ),
                ),
              )}
            />
          ))}
          <Row
            title="Spending analytics"
            press={() => go("Insights", { account: name })}
          />
        </>
      )}
      <Notice text={error} />
      {sheet === "Switch" && (
        <Choices
          names={accounts.map((a) => a.name)}
          value={name}
          close={close}
          select={(next) => {
            close();
            pick(next);
          }}
        />
      )}
      {(sheet === "Options" || sheet === "Savings") && (
        <Sheet
          title={sheet === "Savings" ? "Protected savings" : name}
          close={close}
        >
          {sheet === "Options" && (
            <Row
              icon={Pencil}
              style={menu(palette.tones[2])}
              title="Edit or reconcile account"
              sub="Update details or correct the balance"
              press={() => {
                close();
                go("Wallets", { edit: name });
              }}
            />
          )}
          {w.spendable && (
            <>
              <Row
                icon={ShieldCheck}
                style={menu(palette.tones[4])}
                title="Protect money"
                sub="Keep money out of Safe to spend"
                press={() => open("Protect")}
              />
              {unassigned > 0 && (
                <Row
                  icon={PiggyBank}
                  style={menu(palette.tones[3])}
                  title="Assign existing savings"
                  value={money(major(unassigned))}
                  press={() => open("Assign")}
                />
              )}
              {held > 0 && (
                <Row
                  icon={Unlock}
                  style={menu(palette.tones[0])}
                  title="Release savings"
                  sub="Make protected money available again"
                  press={() => open("Release")}
                />
              )}
            </>
          )}
          {sheet === "Options" && (
            <>
              <Row
                icon={FileDown}
                style={menu(palette.tones[3])}
                title="Export statement"
                sub="Share transactions as a CSV file"
                press={() => {
                  close();
                  statement();
                }}
              />
              <View
                style={{
                  height: 1,
                  backgroundColor: "#dfd4c5",
                  marginVertical: 6,
                }}
              />
              <Row
                icon={w.archived ? ArchiveRestore : Archive}
                title={w.archived ? "Restore account" : "Archive account"}
                sub={
                  w.archived
                    ? "Return to active accounts"
                    : "Keep your transaction history"
                }
                press={() => open("Archive")}
              />
              <Row
                icon={Trash2}
                style={menu("#ffdedc")}
                title="Delete account"
                sub="Permanently remove an unused account"
                press={() => open("Delete")}
              />
            </>
          )}
        </Sheet>
      )}
      {["Archive", "Delete"].includes(sheet) && (
        <Sheet
          title={
            sheet === "Archive" && w.archived
              ? "Restore account"
              : sheet + " account"
          }
          close={close}
        >
          {!(sheet === "Archive" && w.archived) &&
          (w.value ||
            db.bills.some(
              (b) => b.method === name && (!b.end || b.end > today.slice(0, 7)),
            ) ||
            held ||
            accounts.filter((a) => !a.archived && a.id !== w.id).length === 0 ||
            (sheet === "Delete" && rows.length)) ? (
            <T>
              Keep one active account. Clear the balance, linked bills and
              protection first. Accounts with history can only be archived.
            </T>
          ) : (
            <>
              <T>
                {name} ·{" "}
                {sheet === "Delete"
                  ? "This cannot be undone."
                  : "Archived accounts are grouped separately and keep their history."}
              </T>
              <Action
                title="Confirm"
                press={() => {
                  const wallets =
                    sheet === "Delete"
                      ? db.wallets.filter((a) => a.id !== w.id)
                      : db.wallets.map((a) =>
                          a.id === w.id ? { ...a, archived: !a.archived } : a,
                        );
                  save({ wallets, accounts: wallets.map((a) => a.name) });
                  close();
                  nav.goBack();
                }}
              />
            </>
          )}
        </Sheet>
      )}
      {["Protect", "Release", "Assign"].includes(sheet) && (
        <Sheet title={sheet + " savings"} close={close}>
          <T>
            {sheet === "Assign"
              ? "Link a shared reserve without changing Safe to spend."
              : "This changes spending protection. Your bank balance stays the same."}
          </T>
          <Field label="Amount" icon={Coins} number value={amount} set={set} />
          {sheet === "Release" && (
            <Row
              title="Reason"
              value={reason || "Choose"}
              press={() => {
                const options = [
                  "Medical emergency",
                  "Essential expense",
                  "Income interruption",
                  "Planned purchase",
                  "Other",
                ];
                choose("Reason", options, -1, (j) => why(options[j]));
              }}
            />
          )}
          {change ? (
            <>
              <T>
                Protected here ·{" "}
                {money(
                  major(held + (sheet === "Release" ? -1 : 1) * cents(+amount)),
                )}
              </T>
              {forecast({ ...db, ...change }, today) && (
                <T>
                  Safe to spend after ·{" "}
                  {money(forecast({ ...db, ...change }, today).free)}
                </T>
              )}
            </>
          ) : (
            !!amount && (
              <T>Enter an amount within the available balance or reserve.</T>
            )
          )}
          <Action
            title="Confirm"
            disabled={!change || (sheet === "Release" && !reason)}
            press={() => {
              if (change) {
                save(change);
                close();
              }
            }}
          />
        </Sheet>
      )}
    </Shell>
  );
}
