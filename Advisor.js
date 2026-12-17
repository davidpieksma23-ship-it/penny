import React, { useState, useEffect } from "react";
import { Linking, NativeModules, AppState } from "react-native";
import { T, Shell, Field, Row, Action, Link, Sheet, useApp, gray } from "./ui";
import { Select } from "./Setup";
import { review, propose, applyProposal } from "./budgetActions";
import { iso } from "./data";
import { permit } from "./reminder";
const bridge = NativeModules.PennyMessages;
function useInbox() {
  const { demo } = useApp(),
    [state, set] = useState({ queue: [] });
  useEffect(() => {
    if (!bridge || demo) return;
    let live = true;
    const refresh = async () => {
      if (AppState.currentState === "background") return;
      try {
        const s = await bridge.status();
        if (live) set({ ...s, queue: JSON.parse(s.queue) });
      } catch {}
    };
    refresh();
    const event = AppState.addEventListener("change", refresh),
      timer = setInterval(refresh, 5000);
    return () => {
      live = false;
      event.remove();
      clearInterval(timer);
    };
  }, [demo]);
  return state;
}
export function ReviewLink() {
  const { db, today, go } = useApp(),
    { queue } = useInbox();
  return (
    <Row
      small
      title={
        queue.length
          ? "Review transactions (" + queue.length + ")"
          : "Budget check-in"
      }
      sub={review(db, today).title}
      press={() => go("Advisor")}
    />
  );
}
export function Approval({ proposal: p, set, done }) {
  const { save, today } = useApp();
  if (!p) return null;
  return (
    <Sheet
      title={p.change ? "Review change" : "Check your request"}
      close={() => set(null)}
    >
      <T b>{p.title}</T>
      {p.lines.map((line, i) => (
        <T key={i}>{line}</T>
      ))}
      {p.change && (
        <Action
          title="Approve change"
          press={() => {
            let change;
            save((current) => (change = applyProposal(p, current, today)));
            if (!change)
              return set({
                title: "Your budget changed. Preview again.",
                lines: [],
              });
            set(null);
            done?.();
          }}
        />
      )}
      <Link title="Cancel" press={() => set(null)} />
    </Sheet>
  );
}
function Draft({ item, clear }) {
  const { db, today, money } = useApp();
  const [name, type] = useState(""),
    [category, pick] = useState(""),
    [method, choose] = useState(db.wallets?.[0]?.name || ""),
    [p, set] = useState(null);
  const day = iso(new Date(item.time));
  return (
    <>
      <T b>What was this transaction for?</T>
      <T>
        {day} · {item.income ? "Received" : "Paid"} {item.currency}{" "}
        {item.amount}
      </T>
      {db.currency !== item.currency ? (
        <T>
          Different currency. Enter a converted amount manually in Activity.
        </T>
      ) : (
        <>
          <Field label="Purpose" value={name} set={type} />
          {!item.income && (
            <Select
              label="Category"
              items={db.names.slice(0, -1)}
              value={category}
              set={pick}
            />
          )}
          <Select
            label="Account"
            items={(db.wallets || []).map((w) => w.name)}
            value={method}
            set={choose}
          />
          <Action
            title="Review entry"
            press={() =>
              set(
                propose(db, today, "", {
                  ...item,
                  day,
                  name,
                  method,
                  cat: db.names.indexOf(category),
                }),
              )
            }
          />
          <Approval proposal={p} set={set} done={clear} />
        </>
      )}
      <Link title="Dismiss transaction" press={clear} />
    </>
  );
}
const products = [
  [
    "NCBA fixed deposit",
    "https://ncbagroup.com/ke/deposit-accounts/#fixed-deposit-account",
  ],
  [
    "Family Bank call and fixed deposits",
    "https://familybank.co.ke/?accounts=call-fixed-deposit-accounts",
  ],
  [
    "Co-operative Bank Hekima savings",
    "https://www.co-opbank.co.ke/accounts/hekima-savings-account/",
  ],
];
export function Advisor() {
  const { db, today, money, go, save, demo } = useApp(),
    { l, f, title, tight, fast, gaps, plan } = review(db, today);
  const [p, set] = useState(null),
    [country, edit] = useState(db.country || ""),
    [command, type] = useState(""),
    [note, tell] = useState(""),
    [dismissed, hide] = useState([]);
  const { queue, enabled, allowed, connected, detected, unmatched, canNotify } =
      useInbox(),
    item = queue.find(
      (v) =>
        !dismissed.includes(v.id) && !db.rows.some((r) => r.sourceId === v.id),
    );
  const kenya = /^(ke|kenya)$/i.test(db.country || "");
  const preview = (q) =>
    set(
      propose(db, today, q) || {
        title: "Try one of the examples below.",
        lines: [],
      },
    );
  const category = l.used.reduce((a, v, i) => (v > l.used[a] ? i : a), 0);
  return (
    <Shell setup title="Budget check-in">
      {item && (
        <Draft
          key={item.id}
          item={item}
          clear={() =>
            bridge
              .dismiss(item.id)
              .then(() => hide([...dismissed, item.id]))
              .catch(() => tell("Couldn’t clear that transaction."))
          }
        />
      )}
      <T b size={22}>
        {title}
      </T>
      <T>
        {db.nickname || db.name}, you’ve spent {money(l.spent)} of{" "}
        {money(l.budget)} this month.{" "}
        {l.used[category] > 0
          ? db.names[category] +
            " accounts for the most at " +
            money(l.used[category]) +
            "."
          : ""}
      </T>
      <T>
        {!f
          ? "Confirm pay and balances before planning ahead."
          : f.free < 0
            ? "You’re short " +
              money(-f.free) +
              " before payday. Stop optional purchases and cover bills first."
            : tight || fast
              ? "Pause optional purchases. Keep daily spending under " +
                money(f.perDay) +
                " until payday."
              : "Keep it up. Your daily guide is " +
                money(f.perDay) +
                " until payday."}
      </T>
      {l.used.map((v, i) => (
        <Row
          small
          key={i}
          title={db.names[i]}
          sub={
            money(v) +
            " of " +
            money(l.limits[i]) +
            (gaps[i]
              ? " · needs " + money(gaps[i] / 100) + " including bills"
              : "")
          }
        />
      ))}
      {(gaps.some(Boolean) || fast || f?.free < 0) && (
        <Action
          title="Review a rebalanced plan"
          press={() => preview("rebalance my plan")}
        />
      )}
      <Action light title="Ask Penny" press={() => go("Companion")} />
      <T b>Plan changes</T>
      <Field
        label="What should change?"
        value={command}
        set={type}
        placeholder="Set monthly income to 50000"
      />
      <Action title="Preview change" press={() => preview(command)} />
      {!!note && <T>{note}</T>}
      <T c={gray}>Try these here or in chat. Tap to edit.</T>
      {[
        "Create a budget for 50000",
        "Change currency to KES",
        "I received 500 Salary",
        "Spent 100 on " + db.names[1],
        "Update expense Rent to 1200",
        "Move 100 from " + db.names[4] + " to " + db.names[1],
        ...(db.wallets?.length > 1
          ? [
              "Transfer 100 from " +
                db.wallets[0].name +
                " to " +
                db.wallets[1].name,
            ]
          : []),
      ].map((q) => (
        <Link key={q} title={q} press={() => type(q)} />
      ))}
      <Approval
        proposal={p}
        set={set}
        done={() => {
          type("");
          tell("Change saved.");
        }}
      />
      <T b>Savings near you</T>
      <Field label="Country" value={country} set={edit} maxLength={60} />
      {country.trim() !== (db.country || "") && (
        <Action
          light
          title="Save country"
          press={() => save({ country: country.trim() })}
        />
      )}
      {!f || f.free <= 0 || tight || fast ? (
        <T>
          Keep savings accessible until your cash flow and spending are on
          track.
        </T>
      ) : (
        <>
          <T>
            Keep an emergency fund accessible. For money you won’t need soon,
            compare{" "}
            {kenya
              ? "these Kenyan accounts"
              : "regulated savings accounts and fixed deposits in " +
                (db.country || "your country")}
            . Check minimums, fees and early withdrawal rules first.
          </T>
          {kenya &&
            products.map(([name, url]) => (
              <Row
                key={name}
                title={name}
                press={() =>
                  Linking.openURL(url).catch(() =>
                    tell("Couldn’t open the bank website."),
                  )
                }
              />
            ))}
        </>
      )}
      <Row title="Bills and budget alerts" press={() => go("Preferences")} />
      {bridge && !demo && (
        <>
          <T b>
            Transaction alerts ·{" "}
            {enabled && allowed && connected
              ? "Listening"
              : enabled
                ? "Needs attention"
                : "Off"}
          </T>
          {enabled && allowed && !connected && (
            <T>
              Listener disconnected. Turn Penny notification access off and on
              in Android settings.
            </T>
          )}
          {enabled && canNotify === false && (
            <Link
              title="Unblock Penny notifications"
              press={() => Linking.openSettings()}
            />
          )}
          {enabled && (
            <T accessibilityLiveRegion="polite">
              {unmatched > detected
                ? "Last financial alert didn’t match a supported payment."
                : detected
                  ? "Last transaction detected · " +
                    new Date(detected).toLocaleString()
                  : "Waiting for a new transaction notification. Enable message previews in your banking or SMS app."}
            </T>
          )}
          <T>
            Android notification access can expose all notifications. Penny
            checks new M-PESA and supported bank alerts from Messages on this
            phone. It keeps up to 50 dates, amounts and directions privately
            until review. No message text is saved or sent. Confirm each entry
            before adding it to your budget.
          </T>
          <Action
            light
            title={
              enabled ? "Stop and clear alerts" : "Allow transaction review"
            }
            press={async () => {
              try {
                if (!enabled && !(await permit()))
                  return tell("Allow Penny notifications first.");
                await bridge.configure(!enabled);
              } catch {
                tell("Open Android notification access settings.");
              }
            }}
          />
          {enabled && (!allowed || !connected) && (
            <Link
              title="Open notification access"
              press={() =>
                bridge
                  .configure(true)
                  .catch(() => tell("Open Android settings."))
              }
            />
          )}
        </>
      )}
    </Shell>
  );
}
