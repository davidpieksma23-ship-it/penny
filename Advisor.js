import { Panel, Banner, Tiles } from "./Panels";
import { pendingReceipts } from "./receiptLogic";
import { Receipt } from "./Receipt";
import { DeviceEventEmitter } from "react-native";
import React, { useState, useEffect } from "react";
import { Linking, NativeModules, AppState } from "react-native";
import { T, Shell, Field, Row, Action, Link, Sheet, useApp, gray } from "./ui";
import { Select } from "./Setup";
import { review, propose, applyProposal } from "./budgetActions";
import { iso } from "./data";
import { permit } from "./reminder";
const bridge = NativeModules.PennyMessages;
function useInbox(opened) {
  const { demo } = useApp(),
    [state, set] = useState({ queue: [] });
  useEffect(() => {
    if (!bridge || demo) return;
    let live = true;
    const refresh = async () => {
      if (AppState.currentState === "background") return;
      try {
        const s = await bridge.status();
        if (live) set({ ...s, ready: true, queue: JSON.parse(s.queue) });
      } catch {}
    };
    refresh();
    const instant = DeviceEventEmitter.addListener("PennyTransaction", refresh);
    const event = AppState.addEventListener("change", refresh),
      timer = setInterval(refresh, 5000);
    return () => {
      live = false;
      instant.remove();
      event.remove();
      clearInterval(timer);
    };
  }, [demo, opened]);
  return state;
}
export function ReviewLink() {
  const { db, go } = useApp(),
    queue = pendingReceipts(useInbox().queue, db.rows);
  if (!queue.length) return null;
  return (
    <Row
      small
      title={"Review transactions (" + queue.length + ")"}
      press={() => go("Advisor", { opened: Date.now() })}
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
            if (
              save(
                (current) => (change = applyProposal(p, current, today)),
                true,
              ) === false
            )
              return;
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
  const { p } = useApp();
  return <CheckIn key={p.opened || "manual"} requested={p.receiptId} />;
}
function CheckIn({ requested }) {
  const { tab, opened } = useApp().p;
  const [examples, expand] = useState(false);
  const { db, today, money, go, save, demo } = useApp(),
    { l, f, title, tight, fast, gaps, plan } = review(db, today);
  const [p, set] = useState(null),
    [country, edit] = useState(db.country || ""),
    [command, type] = useState(""),
    [note, tell] = useState(""),
    [dismissed, hide] = useState([]);
  const [selected, select] = useState(requested),
    [list, showList] = useState(false);
  const {
    queue,
    enabled,
    allowed,
    connected,
    detected,
    unmatched,
    canNotify,
    ready,
  } = useInbox();
  const pending = pendingReceipts(queue, db.rows, dismissed);
  const item = selected ? pending.find((v) => v.id === selected) : pending[0];
  useEffect(() => {
    if (opened && !selected && item && !list) select(item.id);
  }, [opened, selected, item?.id, list]);
  if ((list && pending.length) || (selected && !item && !list))
    return (
      <Shell setup title="Pending transactions">
        {!list && (
          <T>
            {ready
              ? "This receipt is no longer pending."
              : "Checking for your receipt…"}
          </T>
        )}
        {pending.map((v) => (
          <Row
            key={v.id}
            title={
              (v.provider || "Transaction") +
              " · " +
              v.currency +
              " " +
              v.amount
            }
            sub={[v.party, v.channel, new Date(v.time).toLocaleString()]
              .filter(Boolean)
              .join(" · ")}
            press={() => {
              select(v.id);
              showList(false);
            }}
          />
        ))}
        {!pending.length && (
          <Link
            title="Budget check-in"
            press={() => {
              select(null);
              showList(false);
            }}
          />
        )}
      </Shell>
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
  if (item && (opened || selected))
    return (
      <Receipt
        key={item.id}
        item={item}
        pendingCount={pending.length}
        openList={() => showList(true)}
        Approval={Approval}
        clear={() =>
          bridge
            .dismiss(item.id)
            .then(() => {
              hide([...dismissed, item.id]);
              select(null);
              showList(true);
            })
            .catch(() => tell("Couldn’t clear that transaction."))
        }
      />
    );
  return (
    <Shell
      setup
      title={
        {
          alerts: "Transaction alerts",
          plan: "Plan changes",
          savings: "Savings near you",
        }[tab] || "Budget check-in"
      }
    >
      {pending.length > 0 && (
        <Action
          title={"Review drafts · " + pending.length}
          press={() => showList(true)}
        />
      )}
      {!tab && (
        <>
          <Panel>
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
          </Panel>
          <Panel tone={2}>
            <T>
              {!f
                ? "Confirm pay and balances before planning ahead."
                : f.free < 0
                  ? "You’re short " +
                    money(-f.free) +
                    " for this plan. Stop optional purchases and cover bills first."
                  : tight || fast
                    ? "Pause optional purchases. Keep daily spending under " +
                      money(f.perDay) +
                      " during this plan."
                    : "Keep it up. Your daily guide is " +
                      money(f.perDay) +
                      " during this plan."}
            </T>
          </Panel>
          <Tiles
            items={[
              [
                "Plan changes",
                "Preview edits",
                () => go("Advisor", { tab: "plan" }),
              ],
              [
                "Savings near you",
                "Compare options",
                () => go("Advisor", { tab: "savings" }),
              ],
              [
                "Reminders",
                "Bills and budget",
                () => go("Preferences", { reminders: true }),
              ],
              ...(bridge && !demo
                ? [
                    [
                      "Transaction alerts",
                      "M-PESA and banks",
                      () => go("Advisor", { tab: "alerts" }),
                    ],
                  ]
                : []),
            ]}
          />
          {l.used.map((v, i) => (
            <Row
              small
              press={() => go("Category", { i })}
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
        </>
      )}
      {tab === "plan" && (
        <>
          <Banner
            title="What would you like to change?"
            hint="Review the new amounts before saving."
            art="face"
          />
          <Tiles
            items={[
              ["Edit income", "", () => type("Set monthly income to ")],
              ["Record expense", "", () => type("Spent 100 on " + db.names[1])],
              ["Move money", "", () => go("Move")],
            ]}
          />
          <Field
            label="What should change?"
            value={command}
            set={type}
            placeholder="Set monthly income to 50000"
          />
          <Action title="Preview change" press={() => preview(command)} />
          <Link
            title={examples ? "Hide examples" : "More examples"}
            press={() => expand(!examples)}
          />
          {examples &&
            [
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
            ].map((q) => <Link key={q} title={q} press={() => type(q)} />)}
        </>
      )}
      {!!note && <T>{note}</T>}
      <Approval
        proposal={p}
        set={set}
        done={() => {
          type("");
          tell("Change saved.");
        }}
      />
      {tab === "savings" && (
        <>
          <Banner
            title="Compare savings options"
            hint="Check fees, access and minimum deposits."
            art="savingCat"
            tone={3}
          />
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
                Keep an emergency fund accessible. For money you won’t need
                soon, compare{" "}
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
        </>
      )}
      {tab === "alerts" && !bridge && (
        <T>Transaction review requires Android notification access.</T>
      )}
      {tab === "alerts" && bridge && !demo && (
        <>
          <Panel tone={enabled && allowed && connected ? 4 : 1}>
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
              phone. It keeps up to 50 receipts on this phone until review,
              including fees, recipient names and reported savings or loan
              balances. No message text is saved or sent. Confirm each entry
              before adding it to your budget.
            </T>
            <Action
              light={enabled}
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
          </Panel>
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
