import React, { useState } from "react";
import { Image } from "react-native";
import * as Picker from "expo-image-picker";
import { Banner, Panel } from "./Panels";
import {
  Shell,
  Action,
  Link,
  Row,
  T,
  Field,
  Notice,
  Sheet,
  useApp,
} from "./ui";
import { monthName, valid } from "./data";
import { major, cents } from "./wallet";
import { permit } from "./reminder";
import {
  checkBalances,
  finishRollover,
  missingExpense,
  rolloverReview,
} from "./rolloverLogic";

function Trace({ gap, entries, refresh }) {
  const { db, today, money, save, go, choose } = useApp();
  const [proof, attach] = useState(null),
    [loaded, ready] = useState(false),
    [error, warn] = useState(""),
    [reason, explain] = useState(""),
    [date, when] = useState(""),
    [cat, select] = useState(null);
  async function pick() {
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        exif: false,
      });
      if (result.canceled) return;
      ready(false);
      attach(result.assets[0].uri);
      warn("");
    } catch {
      warn("Couldn’t open the photo library. Try again.");
    }
  }
  const amount = money(major(Math.abs(gap.difference)), true);
  function record() {
    let patch;
    const ok = save(
      (current) =>
        (patch = missingExpense(
          current,
          today,
          entries,
          gap.id,
          loaded,
          reason,
          cat,
          date,
        )),
    );
    if (!patch || ok === false)
      return warn(
        "Check the date, category and balance. Use a date from the reviewed month through today.",
      );
    refresh();
  }
  return (
    <>
      <Panel tone={1}>
        <T b size={20}>
          {gap.name} · {amount}{" "}
          {gap.difference > 0 ? "missing" : "more than recorded"}
        </T>
        <T>
          {gap.difference > 0
            ? "Where did this money go? Check transaction fees, cash withdrawals and transfers. Was it one purchase or several?"
            : "What payment or refund did you leave out? Check deposits and transfers."}
        </T>
      </Panel>
      <T b>Screenshot required to investigate</T>
      <T>
        Choose a screenshot of the relevant activity. Hide account numbers,
        names and unrelated transactions first. Only you review it here. Penny
        does not upload it or verify its authenticity.
      </T>
      <Action
        light
        title={proof ? "Replace screenshot" : "Choose screenshot"}
        press={pick}
      />
      {proof && (
        <Image
          source={{ uri: proof }}
          resizeMode="contain"
          style={{ width: "100%", height: 185 }}
          onLoad={() => ready(true)}
          onError={() => {
            attach(null);
            ready(false);
            warn("Choose a readable screenshot.");
          }}
        />
      )}
      {loaded && (
        <>
          <Field
            label="What explains the difference?"
            placeholder="Merchant, fee or transfer"
            value={reason}
            set={explain}
          />
          {gap.difference > 0 && (
            <>
              <T>
                Only record the full gap here if it was one missing purchase.
                The description will be saved with the expense.
              </T>
              <Field
                label="Payment date"
                placeholder="YYYY-MM-DD"
                value={date}
                set={when}
              />
              <Field
                label="Category"
                value={cat === null ? "Choose category" : db.names[cat]}
                press={() =>
                  choose("Category", db.names.slice(0, -1), cat ?? -1, select)
                }
              />
              <Action
                title={"Record expense · " + amount}
                disabled={!reason.trim() || cat === null || !date}
                press={record}
              />
            </>
          )}
          <T>
            For several entries, a transfer or a balance error, correct the
            records individually. Return here and check your balances again.
          </T>
          <Action
            light
            title="Review transactions"
            disabled={!reason.trim()}
            press={() => go("Activity")}
          />
          <Action
            light
            title="Transfer or reconcile"
            disabled={!reason.trim()}
            press={() => go("Wallets")}
          />
          {gap.difference < 0 && (
            <Action
              title="Record missing income"
              disabled={!reason.trim()}
              press={() =>
                go("Entry", {
                  income: true,
                  name: reason,
                  amount: String(major(-gap.difference)),
                })
              }
            />
          )}
        </>
      )}
      <Notice text={error} />
    </>
  );
}

function Verify({ review: r, display, notify }) {
  const { db, today, save, go } = useApp();
  const [entries, enter] = useState({}),
    [checked, check] = useState(false),
    [amount, set] = useState(""),
    [error, warn] = useState("");
  const gaps = checkBalances(r, entries);
  const match = checked && gaps?.length === 0;
  function approve(value) {
    let patch;
    save(
      (current) =>
        (patch = finishRollover(current, today, r.month, entries, value)),
    );
    if (!patch)
      return warn("Your plan changed. Check the balances and amount again.");
    notify(
      patch.rollReviews[r.month].saved
        ? display(cents(+value)) + " added to protected savings."
        : "You kept this amount available.",
    );
  }
  return (
    <>
      <Panel tone={2}>
        <T b size={20}>
          Is the money actually there?
        </T>
        <T>
          Open each bank or wallet app and enter its current balance. An unused
          limit proves nothing about your cash.
        </T>
        {r.accounts.map((w) => (
          <Field
            key={w.id}
            label={w.name + " · Penny " + display(w.value)}
            value={entries[w.id] ?? ""}
            keyboardType="numbers-and-punctuation"
            placeholder="Actual balance"
            set={(v) => {
              enter({ ...entries, [w.id]: v });
              check(false);
              warn("");
            }}
          />
        ))}
        {r.accounts.length ? (
          <Action
            title="Check balances"
            disabled={!gaps}
            press={() => {
              check(true);
              set(String(major(r.limit)));
            }}
          />
        ) : (
          <Action title="Confirm accounts" press={() => go("Wallets")} />
        )}
      </Panel>
      {checked && !!gaps?.length && (
        <Trace
          key={gaps[0].id + ":" + gaps[0].difference}
          gap={gaps[0]}
          entries={entries}
          refresh={() => {
            check(false);
            enter({});
            warn(
              "Expense recorded. Check the updated balances before approving.",
            );
          }}
        />
      )}
      {match &&
        (r.limit > 0 ? (
          <Panel tone={4}>
            <T b size={20}>
              Balances match. How much will you save?
            </T>
            <T>
              Up to {display(r.limit)} is available. Saving lowers Safe to
              spend. The rest stays available. No bank transfer takes place.
            </T>
            <Field
              label="Move to protected savings"
              number
              value={amount}
              set={set}
            />
            {valid(amount) && cents(+amount) <= r.limit && (
              <T>
                Protected after approval ·{" "}
                {display((db.protectedMinor || 0) + cents(+amount))}
              </T>
            )}
            <Action
              title="Approve savings"
              disabled={!valid(amount) || cents(+amount) > r.limit}
              press={() => approve(amount)}
            />
          </Panel>
        ) : (
          <T>
            No cash is available after spending, bills and reserves. Nothing
            will move.
          </T>
        ))}
      {(match || !r.limit) && !gaps?.length && (
        <Action
          light
          title={r.limit ? "Keep it available" : "Close review without saving"}
          press={() => approve("0")}
        />
      )}
      <Notice text={error} />
    </>
  );
}

export function Rollover() {
  const { db, save, today, now, money, demo } = useApp();
  const r = rolloverReview(db, today),
    active = !!db.rollFrom;
  const [details, expand] = useState(false);
  const [notice, say] = useState(""),
    [confirm, ask] = useState(false);
  const display = (n) => (db.hidden ? "••••" : money(major(n), true));
  async function enable() {
    save({ rollFrom: now });
    const allowed = !demo && (await permit().catch(() => false));
    say(
      allowed
        ? "Monthly reviews are on. Check Notifications on the first of each month."
        : "Monthly reviews are on in Penny. Allow notifications for phone alerts.",
    );
  }
  return (
    <Shell title="Rollover">
      <Banner
        tone={2}
        art="calendarCat"
        title={
          r.due ? "Review " + monthName(r.month, true) : "Save unused money"
        }
        hint="At month end, check what’s left and approve how much to protect. Unused limits no longer increase next month’s budget."
      />
      <Notice text={notice} />
      <Panel tone={0}>
        <T b size={19}>
          {monthName(r.month, true)} · {r.due ? "Closed month" : "Preview"}
        </T>
        <T>Budget · {display(cents(r.ledger.budget))}</T>
        <T>Net spending · {display(cents(r.ledger.spent))}</T>
        <T>Unpaid bills · {display(cents(r.ledger.due))}</T>
        <T b>Unused after bills · {display(r.unused)}</T>
      </Panel>
      <Link
        title={details ? "Hide category balances" : "Check each category"}
        press={() => expand(!details)}
      />
      {details &&
        r.ledger.used.map((spent, i) => (
          <Row
            key={i}
            arrow={false}
            title={db.names[i]}
            sub={
              display(cents(spent)) +
              " spent of " +
              display(cents(r.ledger.limits[i]))
            }
            value={display(cents(r.ledger.limits[i]) - cents(spent))}
          />
        ))}
      <T>Available cash after bills and reserves · {display(r.available)}</T>
      <T b size={21}>
        Maximum to save · {display(r.limit)}
      </T>
      <T>
        The smaller amount sets your limit. Overspending reduces what you can
        save. Money already protected is excluded.
      </T>
      {r.due ? (
        <Verify key={r.month} review={r} display={display} notify={say} />
      ) : active ? (
        <T>
          Check Notifications at the start of next month. Nothing moves without
          your approval.
        </T>
      ) : (
        <Action title="Enable monthly reviews" press={enable} />
      )}
      {Object.entries(db.rollReviews || {})
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([m, v]) => (
          <Row
            key={m}
            title={monthName(m, true)}
            sub={v.saved ? "Moved to protected savings" : "Kept available"}
            value={display(v.saved)}
            arrow={false}
          />
        ))}
      {active && (
        <Link title="Turn off monthly reviews" press={() => ask(true)} />
      )}
      {confirm && (
        <Sheet title="Turn off reviews?" close={() => ask(false)}>
          <T>
            Future prompts stop. Any open review closes without moving money.
            Existing savings stay protected.
          </T>
          <Action
            title="Turn off"
            press={() => {
              save({ rollFrom: null });
              ask(false);
              say("Monthly reviews are off.");
            }}
          />
          <Action light title="Cancel" press={() => ask(false)} />
        </Sheet>
      )}
    </Shell>
  );
}
