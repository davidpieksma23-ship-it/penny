import { PaymentMap } from "./PaymentMap";
import { serviceKey } from "./mobileServices.js";
import React, { useState } from "react";
import {
  DeviceEventEmitter,
  NativeModules,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  LayoutGrid,
  Pencil,
  ChevronRight,
} from "lucide-react-native";
import {
  T,
  Sheet,
  Row,
  Shell,
  Btn,
  Action,
  Field,
  Link,
  s,
  gray,
  ink,
  mint,
  useApp,
  useMotionOff,
  catIcon,
} from "./ui";
import { ReceiptCat } from "./ReceiptCat";
import { receiptProposal } from "./receiptLogic";
import { round } from "./data";
import { colors } from "./Paper";

function Option({ Icon, title, value, on, color }) {
  return (
    <Btn
      onPress={on}
      label={title + ", " + (value || "Choose")}
      style={[
        s.row,
        { minHeight: 60, borderTopWidth: 1, borderColor: "#dfd7cc" },
      ]}
    >
      <View
        style={[
          s.center,
          { width: 40, height: 40, borderRadius: 12, backgroundColor: color },
        ]}
      >
        <Icon size={22} color={ink} />
      </View>
      <T b style={s.fill}>
        {title}
      </T>
      <T c={gray} style={{ maxWidth: "44%" }}>
        {value || "Choose"}
      </T>
      <ChevronRight color={ink} size={20} />
    </Btn>
  );
}
export function Receipt({
  item: original,
  mismatch,
  clear,
  Approval,
  pendingCount,
  openList,
}) {
  const { db, today, choose, go } = useApp(),
    still = useMotionOff(),
    { width } = useWindowDimensions();
  const [correction, correct] = useState(null),
    [editing, edit] = useState(null),
    [warning, warn] = useState("");
  const item = correction ? { ...original, ...correction } : original;
  const {
    kind,
    amount,
    fee,
    provider,
    currency,
    party = "",
    channel = "",
  } = item;
  const locating =
    !item.purchasePin &&
    item.pinState === "locating" &&
    Date.now() - item.pinUpdated < 10000;
  const income = kind === "income" || item.income;
  const senderField = editing?.fix ? kind === "withdraw" : income;
  async function updateDetails() {
    try {
      const next = { party: editing.party.trim(), channel: editing.channel };
      await NativeModules.PennyMessages.editParty(
        item.id,
        next.party,
        next.channel,
      );
      if (editing.fix) {
        Object.assign(next, {
          provider: "M-PESA",
          kind: senderField ? "income" : "expense",
          income: senderField,
        });
        set(null);
      }
      correct(next);
      DeviceEventEmitter.emit("PennyTransaction");
      edit(null);
    } catch {
      warn("Couldn’t update this draft. Reopen it and try again.");
    }
  }
  const credit = kind === "fuliza",
    savings = kind === "invest" || kind === "withdraw",
    incoming = income || kind === "withdraw" || credit;
  const methods = (db.wallets || [])
    .filter(
      (w) =>
        !w.archived &&
        (!savings ||
          (serviceKey(w.name) !== serviceKey(provider) &&
            (!w.id || w.id !== db.mobileLedger?.[serviceKey(provider)]))),
    )
    .map((w) => w.name);
  const linked =
    item.link && db.rows.find((t) => t.link === item.link && t.cat >= 0);
  const [method, setMethod] = useState(
    linked?.method ||
      (provider !== "Bank" &&
        db.wallets?.find((w) => w.id === db.mobileLedger?.mpesa && !w.archived)
          ?.name) ||
      methods.find((n) => provider !== "Bank" && /^m[- ]?pesa$/i.test(n)) ||
      (methods.length === 1 &&
      !(
        serviceKey(methods[0]) &&
        serviceKey(methods[0]) !== "mpesa" &&
        provider === "M-PESA"
      )
        ? methods[0]
        : ""),
  );
  const [note, type] = useState(""),
    [cat, pick] = useState(-1),
    [preview, set] = useState(null);
  const money = (v) =>
    currency +
    " " +
    v.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const date = new Date(item.time);
  const label = credit
    ? "Overdraft"
    : savings
      ? incoming
        ? "Withdrawal"
        : provider === "Ziidi"
          ? "Investment"
          : "Deposit"
      : income
        ? "Money received"
        : "Money sent";
  const Arrow = incoming ? ArrowDownLeft : ArrowUpRight;
  const line = (name, value, b = false) => (
    <View style={s.split}>
      <T b={b} size={16} style={s.fill}>
        {name}
      </T>
      <T b={b} size={16}>
        {value}
      </T>
    </View>
  );
  const size = Math.min(134, width * 0.31);
  return (
    <Shell
      setup
      title={
        credit
          ? "Review Fuliza"
          : savings
            ? "Review transfer"
            : income
              ? "Review income"
              : "Review payment"
      }
    >
      {pendingCount > 1 && (
        <Link
          title={"View pending transactions (" + pendingCount + ")"}
          press={openList}
        />
      )}
      <View
        style={{
          backgroundColor: "#ffe89b",
          padding: 17,
          borderRadius: 22,
          gap: 9,
        }}
      >
        <View style={s.row}>
          <Arrow size={23} color={ink} />
          <T b size={16} style={s.fill}>
            {provider || "Transaction"} ·{" "}
            {income ? "Money received" : channel || label}
          </T>
        </View>
        <View style={[s.row, { gap: 2 }]}>
          <View style={[s.fill, { gap: 6 }]}>
            <T b size={36} adjustsFontSizeToFit numberOfLines={1}>
              {money(amount)}
            </T>
            {income && !!channel && channel !== "Money received" && (
              <T>{channel}</T>
            )}
            {!!party && (
              <T b size={19}>
                {income ? "From " : "To "}
                {party}
              </T>
            )}
            <T size={14}>
              {date.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}{" "}
              ·{" "}
              {date.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </T>
          </View>
          <Animated.View
            entering={still ? undefined : FadeInDown.duration(300)}
          >
            <ReceiptCat size={size} />
          </Animated.View>
        </View>
        <T size={14}>
          {item.purchasePin
            ? "Phone location · " + item.purchasePin.join(", ")
            : locating
              ? "Finding your payment location…"
              : {
                  permission: "Automatic pins or location permission were off.",
                  late: "The alert arrived too late for a reliable pin.",
                  offline: "Your phone was offline when the alert arrived.",
                  disabled: "Phone location was off.",
                  unavailable: "No accurate location fix was available.",
                }[item.pinState] || "No location recorded with this alert"}
        </T>
        {!!item.nearbyPlace && <T size={14}>Nearby · {item.nearbyPlace}</T>}
        {item.motionMeters != null && (
          <T size={14}>Movement after payment · {item.motionMeters} m</T>
        )}
        <PaymentMap pin={item.purchasePin} accuracy={item.pinAccuracy} />
        {!item.purchasePin && !locating && (
          <Link
            title="Location settings"
            press={() => go("Advisor", { tab: "alerts" })}
          />
        )}
        <View style={{ height: 16, justifyContent: "center" }}>
          <View
            style={{
              borderTopWidth: 1.5,
              borderStyle: "dashed",
              borderColor: ink,
            }}
          />
          {["left", "right"].map((side) => (
            <View
              key={side}
              style={{
                position: "absolute",
                [side]: -29,
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: mint,
              }}
            />
          ))}
        </View>
        {item.mpesaBalance != null &&
          line("M-PESA balance", money(item.mpesaBalance), true)}
        {fee != null &&
          line(credit ? "Access fee" : "Transaction fee", money(fee))}
        {credit ? (
          <>
            {line("Outstanding", money(item.outstanding), true)}
            {!!item.due && line("Due", item.due)}
          </>
        ) : savings ? (
          line(
            provider + " balance",
            item.savingsBalance == null
              ? "Not reported"
              : money(item.savingsBalance),
            true,
          )
        ) : (
          line(
            income
              ? "Net received"
              : fee == null
                ? "Amount paid"
                : "Total spent",
            money(round(amount + (income ? -1 : 1) * (fee || 0))),
            true,
          )
        )}
      </View>
      {!!mismatch && (
        <T b accessibilityLiveRegion="polite">
          {mismatch}
        </T>
      )}
      <T b size={22}>
        {credit
          ? "Which account used Fuliza?"
          : savings
            ? incoming
              ? "Where did it go?"
              : "Where did it come from?"
            : income
              ? "What was this income for?"
              : "What was this for?"}
      </T>
      {credit && (
        <T size={14}>
          This records the credit and fee separately from the original payment.
        </T>
      )}
      {savings && provider === "Ziidi" && item.savingsBalance == null && (
        <Link
          title={
            incoming
              ? "Not Ziidi? Record as money received"
              : "Not Ziidi? Record as a payment"
          }
          icon={Pencil}
          press={() => {
            warn("");
            edit({
              party: "",
              channel: incoming ? "Money received" : "Send Money",
              fix: true,
            });
          }}
        />
      )}
      {!credit && !savings && (
        <Link
          title={
            (party ? "Edit " : "Add ") +
            (income ? "sender" : "recipient and payment type")
          }
          icon={Pencil}
          press={() => {
            warn("");
            edit({ party, channel });
          }}
        />
      )}
      {editing && (
        <Sheet
          title={senderField ? "Sender details" : "Payment details"}
          close={() => edit(null)}
        >
          {editing.fix && (
            <T>
              Check your M-PESA message. Saving these details changes only this
              draft. Review it before adding it to your budget.
            </T>
          )}
          <Field
            label={senderField ? "Sender" : "Recipient or business"}
            value={editing.party}
            set={(v) => edit({ ...editing, party: v })}
          />
          {!senderField &&
            provider !== "Bank" &&
            [
              "Send Money",
              "Pochi la Biashara",
              "Buy Goods and Services",
              "PayBill",
            ].map((label) => (
              <Row
                key={label}
                small
                title={label}
                value={editing.channel === label ? "✓" : ""}
                press={() => edit({ ...editing, channel: label })}
              />
            ))}
          {!!warning && <T>{warning}</T>}
          <Action title="Save draft details" press={updateDetails} />
        </Sheet>
      )}
      <Field
        label="Note"
        icon={Pencil}
        placeholder="Add a note (optional)"
        value={note}
        set={type}
      />
      {!income && !credit && !savings && (
        <Option
          title="Category"
          value={db.names[cat]}
          color={colors[4]}
          Icon={cat < 0 ? LayoutGrid : catIcon(cat)}
          on={() => choose("Category", db.names.slice(0, -1), cat, pick)}
        />
      )}
      <Option
        title="Account"
        value={method}
        color={colors[2]}
        Icon={Wallet}
        on={() =>
          methods.length
            ? choose("Account", methods, methods.indexOf(method), (i) =>
                setMethod(methods[i]),
              )
            : go("Wallets")
        }
      />
      <Action
        title={locating ? "Finding location…" : "Review entry"}
        disabled={locating}
        press={() =>
          set(
            receiptProposal(
              db,
              today,
              { ...item, party, channel },
              method,
              cat,
              note,
            ),
          )
        }
      />
      <View style={s.center}>
        <Link title="Dismiss" press={clear} />
      </View>
      <Approval proposal={preview} set={set} done={clear} />
    </Shell>
  );
}
