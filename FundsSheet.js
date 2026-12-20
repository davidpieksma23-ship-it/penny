import React from "react";
import { View } from "react-native";
import { Wallet, ArrowLeftRight } from "lucide-react-native";
import { Sheet, Action, H, T, useApp, s, Row } from "./ui";
import { Panel } from "./Panels";
import { Print } from "./Paper";
import { Arrive } from "./Motion";
import { balance, major, fundedAlternatives } from "./wallet";

export function FundsSheet({ issue, entry, pay, close }) {
  const { money, db } = useApp();
  const missing = issue.available === null;
  const draft =
    entry?.method === issue.name && !entry.refund && entry.cat !== -1
      ? entry
      : null;
  const choices = fundedAlternatives(db, draft);
  const select = (name) => {
    close();
    pay(name);
  };
  return (
    <Sheet
      title={missing ? "Check your balance" : "Not enough money"}
      close={close}
    >
      <Panel tone={1}>
        <View style={s.row}>
          <View style={s.fill} accessibilityLiveRegion="polite">
            <T b>{issue.name}</T>
            <H size={23}>
              {missing
                ? "Balance unknown"
                : money(issue.short, true) + " short"}
            </H>
          </View>
          {db.showPenny !== false && (
            <Arrive kind="pop">
              <Print id="face" max={72} />
            </Arrive>
          )}
        </View>
        {!missing && (
          <View style={s.split}>
            <T>Available to spend</T>
            <T b style={{ flexShrink: 1 }}>
              {money(issue.available, true)}
            </T>
          </View>
        )}
        {!!draft && (
          <View style={s.split}>
            <T>{draft.to ? "Transfer" : "Payment"}</T>
            <T b style={{ flexShrink: 1 }}>
              {money(draft.amount, true)}
            </T>
          </View>
        )}
      </Panel>
      <T>
        {missing
          ? "Confirm the balance in Accounts before trying again. Nothing was saved."
          : choices.length
            ? "Nothing was saved. Switch accounts and review before saving."
            : draft
              ? "No other account can cover this amount. Your draft is still here."
              : "Nothing was saved. Check the amount and account before trying again."}
      </T>
      {choices.length === 1 && (
        <Action
          icon={ArrowLeftRight}
          title={"Use " + choices[0]}
          press={() => select(choices[0])}
        />
      )}
      {choices.length > 1 &&
        choices.map((name) => (
          <Row
            key={name}
            title={name}
            icon={Wallet}
            value={money(major(balance(db, name)), true)}
            press={() => select(name)}
          />
        ))}
      <Action
        title={draft ? "Back to draft" : "Go back"}
        light={!!choices.length}
        press={close}
      />
    </Sheet>
  );
}
