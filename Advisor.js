import { MobileBalances } from "./MobileBalances";
import { checkReceipt } from "./mobileLedger";
import { Panel, Banner, Tiles } from "./Panels";
import { pendingReceipts } from "./receiptLogic";
import { Receipt } from "./Receipt";
import {
  Eye,
  MessageSquare,
  MapPin,
  ChevronDown,
  ChevronUp,
  BellRing,
  ShieldCheck,
  Inbox,
  CircleAlert,
} from "lucide-react-native";
import * as Location from "expo-location";
import { DeviceEventEmitter, PermissionsAndroid } from "react-native";
import React, { useState, useEffect } from "react";
import { Linking, NativeModules, AppState } from "react-native";
import {
  Btn,
  palette,
  T,
  Shell,
  Field,
  Row,
  Action,
  Link,
  Sheet,
  useApp,
  gray,
} from "./ui";
import { Select } from "./Setup";
import { review, propose, applyProposal } from "./budgetActions";
import { Figure, Print } from "./Paper";
import { View } from "react-native";
import { Bar, Section, s } from "./ui";
import { iso, monthName, short, upcoming } from "./data";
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
      timer = setInterval(refresh, opened ? 1000 : 5000);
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
function AlertSetting({ icon: Icon, title, value, tone, children }) {
  const [open, toggle] = useState(false);
  const Arrow = open ? ChevronUp : ChevronDown;
  const { tones } = useApp().appearance;
  return (
    <View
      style={{
        borderBottomWidth: 1,
        borderColor: "#85745F30",
        paddingBottom: 8,
      }}
    >
      <Btn
        label={value ? title + ", " + value : title}
        expanded={open}
        onPress={() => toggle(!open)}
        style={[s.row, { minHeight: 48, gap: 10 }]}
      >
        <View
          style={[
            s.center,
            {
              backgroundColor: tones[tone],
              width: 38,
              height: 38,
              borderRadius: 13,
            },
          ]}
        >
          <Icon size={20} color={palette.ink} />
        </View>
        <T b size={16} style={s.fill}>
          {title}
        </T>
        {!!value && (
          <T size={14} c={gray}>
            {value}
          </T>
        )}
        <Arrow size={18} color={palette.ink} />
      </Btn>
      {open && <View style={{ gap: 10, paddingVertical: 10 }}>{children}</View>}
    </View>
  );
}
function CheckIn({ requested }) {
  const { tab, opened } = useApp().p;
  const [examples, expand] = useState(false);
  const { db, today, money, go, save, demo } = useApp(),
    { l, f, tight, fast, gaps } = review(db, today);
  const [p, set] = useState(null),
    [country, edit] = useState(db.country || ""),
    [command, type] = useState(""),
    [note, tell] = useState(""),
    [dismissed, hide] = useState([]);
  const [stopping, stop] = useState(false);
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
    privatePreview,
    smartPlaces,
    device,
    sms,
    pins,
    precise,
    services,
    ready,
  } = useInbox(!!opened || !!selected);
  const listening = sms || (allowed && connected);
  async function captureOption(type) {
    tell("");
    try {
      if (type === "sms" && !sms) {
        const permission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
        );
        if (permission !== "granted")
          return tell(
            "SMS access unavailable. Use notification previews instead.",
          );
      }
      if (type === "front" || (type === "pins" && !pins)) {
        const front = await Location.requestForegroundPermissionsAsync();
        if (!front.granted || front.android?.accuracy === "coarse")
          return tell(
            "Allow precise location in Android settings for Replay pins.",
          );
        save({ autoPins: true });
        DeviceEventEmitter.emit("PennyTransaction");
        if (type === "front") return;
        if (!(await Location.requestBackgroundPermissionsAsync()).granted)
          return tell(
            "Choose Allow all the time for pins when Penny is closed.",
          );
      }
      await bridge.captureOptions(
        type === "sms" ? !sms : !!sms,
        type === "pins" ? !pins : !!pins,
      );
      DeviceEventEmitter.emit("PennyTransaction");
    } catch {
      tell("Check Penny’s permissions in Android settings.");
    }
  }
  const pending = pendingReceipts(queue, db.rows, dismissed);
  const item = selected ? pending.find((v) => v.id === selected) : pending[0];
  useEffect(() => {
    if (opened && !selected && item && !list) select(item.id);
  }, [opened, selected, item?.id, list]);
  const posted =
    selected && db.rows.find((t) => t.sourceId === selected && t.automatic);
  if (posted && !list)
    return (
      <Shell setup title="Transaction recorded">
        <Panel tone={4}>
          <T b size={21}>
            {posted.name}
          </T>
          <T>
            {db.hidden ? "••••" : money(posted.amount, true)} · {posted.method}
            {posted.to ? " → " + posted.to : ""}
          </T>
          <T>Receipt matched. Your balances have been updated.</T>
        </Panel>
        <Action
          title="View transaction"
          press={() => go("Details", { id: posted.id })}
        />
        {!!pending.length && (
          <Link title="Review pending drafts" press={() => showList(true)} />
        )}
      </Shell>
    );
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
  const show = (value) => (db.hidden ? "••••" : money(value, true));
  const nextBill = !tab && upcoming(db, today, 2).find((b) => b.date > today);
  if (item && (opened || selected))
    return (
      <Receipt
        key={item.id}
        item={item}
        mismatch={checkReceipt(db, item, device).reason}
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
          <Panel tone={f?.free < 0 && !db.hidden ? 1 : 0}>
            {f ? (
              <>
                <View style={s.row}>
                  <View style={s.fill}>
                    <T b size={17}>
                      {f.free < 0 && !db.hidden
                        ? "Short today"
                        : "Safe to spend"}
                    </T>
                    <Figure size={34}>{show(Math.abs(f.free))}</Figure>
                  </View>
                  {db.showPenny !== false && (
                    <Print id="calendarCat" max={74} />
                  )}
                </View>
                <Row
                  small
                  title={
                    f.free < 0 && !db.hidden
                      ? "Review deductions"
                      : "Daily guide"
                  }
                  value={f.free < 0 && !db.hidden ? undefined : show(f.perDay)}
                  press={() => go("Safe")}
                  style={{
                    backgroundColor: "#fff9ed",
                    paddingHorizontal: 12,
                    borderRadius: 14,
                  }}
                />
              </>
            ) : (
              <Row
                small
                title="Confirm account balances"
                sub="See how much is safe to spend"
                press={() => go("Wallets")}
              />
            )}
          </Panel>
          <Panel tone={2} style={{ gap: 8 }}>
            <Row
              small
              style={{ paddingHorizontal: 11, borderRadius: 14 }}
              title="Due today or overdue"
              value={f ? show(f.dueNow) : undefined}
              sub="Bills & subscriptions"
              press={() => go("Bills")}
            />
            {nextBill && (
              <Row
                small
                style={{ paddingHorizontal: 11, borderRadius: 14 }}
                title={nextBill.name}
                sub={"Next · " + short(nextBill.date)}
                value={show(nextBill.price)}
                press={() =>
                  go("Bills", {
                    billId: nextBill.id,
                    period: nextBill.date.slice(0, 7),
                    occurrence: nextBill.occurrence,
                  })
                }
              />
            )}
            <T size={14}>
              Future bills reduce Safe to spend on their due date.
            </T>
          </Panel>
          <Section
            title={monthName(today.slice(0, 7)) + " spending"}
            action="Budget"
            press={() => go("Budget")}
          />
          <Panel tone={3}>
            <T b size={24}>
              {show(l.spent)} spent
            </T>
            {l.budget > 0 ? (
              <>
                {!db.hidden && <Bar value={l.spent / l.budget} />}
                <T size={15}>{show(l.budget)} monthly budget</T>
              </>
            ) : (
              <T size={15}>
                No monthly budget set. You can still track spending.
              </T>
            )}
          </Panel>
          {l.used
            .map((v, i) => ({ v, i }))
            .filter(({ v, i }) => v > l.limits[i])
            .sort((a, b) => b.v - l.limits[b.i] - (a.v - l.limits[a.i]))
            .map(({ v, i }) => {
              const limit = l.limits[i];
              return (
                <Row
                  small
                  key={i}
                  title={db.names[i]}
                  value={show(v)}
                  sub={
                    limit > 0
                      ? db.hidden
                        ? "Limit hidden"
                        : show(Math.abs(limit - v)) +
                          (v > limit ? " over limit" : " left")
                      : "No limit set"
                  }
                  press={() => go("Category", { i })}
                >
                  {limit > 0 && !db.hidden && (
                    <View style={{ marginTop: 6 }}>
                      <Bar value={v / limit} />
                    </View>
                  )}
                </Row>
              );
            })}
          {l.budget > 0 && (gaps.some(Boolean) || fast || f?.free < 0) && (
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
          {!ready ? (
            <T>Checking notification access…</T>
          ) : (
            <>
              <Panel tone={enabled ? (listening ? 4 : 0) : 2}>
                <View style={s.row}>
                  <View style={[s.fill, { gap: 6 }]}>
                    <View style={s.row}>
                      {enabled && !listening ? (
                        <CircleAlert size={21} />
                      ) : (
                        <BellRing size={21} />
                      )}
                      <T b size={21} style={s.fill}>
                        {!enabled
                          ? "Alerts off"
                          : listening
                            ? "Listening"
                            : "Needs attention"}
                      </T>
                    </View>
                    <T size={15}>
                      {!enabled
                        ? "Turn on alerts to review new payments."
                        : sms
                          ? allowed && connected
                            ? "Messages and M-PESA SMS"
                            : "M-PESA SMS only"
                          : !allowed
                            ? "Allow notification access in Android settings."
                            : !connected
                              ? "Turn Penny’s notification access off and on to reconnect."
                              : "M-PESA and bank alerts in Messages"}
                    </T>
                  </View>
                  {db.showPenny !== false && <Print id="peek" max={88} />}
                </View>
                {enabled && (
                  <View
                    style={{
                      borderTopWidth: 1,
                      borderColor: "#214D3828",
                      paddingTop: 12,
                      gap: 5,
                    }}
                  >
                    <View style={s.row}>
                      <Inbox size={17} />
                      <T b size={15}>
                        {pending.length
                          ? "Latest activity"
                          : "No drafts to review"}
                      </T>
                    </View>
                    <T size={14} c={gray} accessibilityLiveRegion="polite">
                      {unmatched > detected
                        ? "Last alert unrecognised. Check Messages and add the payment manually."
                        : detected
                          ? "Last payment · " +
                            new Date(detected).toLocaleString()
                          : sms
                            ? "Waiting for your next receipt."
                            : "Keep message previews on to capture payments."}
                    </T>
                  </View>
                )}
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

                {enabled && canNotify === false && (
                  <Link
                    title="Unblock Penny notifications"
                    press={() => Linking.openSettings()}
                  />
                )}
              </Panel>
              {enabled && (
                <>
                  <MobileBalances device={device} />
                  <T b size={20}>
                    Alert settings
                  </T>
                  <AlertSetting
                    icon={MapPin}
                    title="Smart categories"
                    tone={4}
                    value={
                      !smartPlaces
                        ? "Off"
                        : !precise ||
                            db.autoPins === false ||
                            services === false ||
                            db.mobileLedger?.device !== device
                          ? "Paused"
                          : "On"
                    }
                  >
                    <T>
                      Penny checks the payment pin and looks again about a
                      minute later. Your Android location provider may receive
                      the first coordinates to identify nearby places. Penny
                      keeps the distance moved on this phone, not a second pin.
                    </T>
                    <T>
                      Supermarkets use Bills. Travel payments with movement use
                      Transport. Your previous choices at the same merchant and
                      location take priority. Unclear payments stay in drafts.
                    </T>
                    {db.mobileLedger?.device !== device ? (
                      <T b>Set up automatic recording above first.</T>
                    ) : (
                      (!precise || db.autoPins === false) && (
                        <T b>Enable precise pins under Location pins.</T>
                      )
                    )}
                    <Action
                      light
                      title={
                        smartPlaces
                          ? "Turn off smart categories"
                          : "Allow smart categories"
                      }
                      disabled={
                        !smartPlaces &&
                        (!precise ||
                          db.autoPins === false ||
                          db.mobileLedger?.device !== device)
                      }
                      press={async () => {
                        try {
                          await bridge.smartPlaces(!smartPlaces);
                          DeviceEventEmitter.emit("PennyTransaction");
                          tell("");
                        } catch {
                          tell(
                            "Check your precise location permission and try again.",
                          );
                        }
                      }}
                    />
                  </AlertSetting>
                  <AlertSetting
                    icon={Eye}
                    title="Transaction previews"
                    value={privatePreview ? "Private" : "Details"}
                    tone={3}
                  >
                    <T>
                      {privatePreview
                        ? "Only the transaction type is shown."
                        : "Alerts can show names, amounts and reported balances. Android controls lock-screen visibility."}
                    </T>
                    <Action
                      light
                      title={
                        privatePreview
                          ? "Show financial details"
                          : "Hide financial details"
                      }
                      press={async () => {
                        try {
                          await bridge.privatePreview(!privatePreview);
                          DeviceEventEmitter.emit("PennyTransaction");
                          tell("");
                        } catch {
                          tell("Couldn’t update preview settings.");
                        }
                      }}
                    />
                  </AlertSetting>
                  <AlertSetting
                    icon={MessageSquare}
                    title="M-PESA SMS"
                    value={sms ? "On" : "Off"}
                    tone={0}
                  >
                    <T>
                      Android grants access to incoming SMS. Penny checks
                      supported mobile money senders on this phone, even with
                      previews hidden. It never opens your inbox or saves
                      message text.
                    </T>
                    <Action
                      light
                      title={
                        sms ? "Turn off SMS capture" : "Allow incoming SMS"
                      }
                      press={() => captureOption("sms")}
                    />
                  </AlertSetting>
                  <AlertSetting
                    icon={MapPin}
                    title="Location pins"
                    tone={2}
                    value={
                      !precise || db.autoPins === false
                        ? "Off"
                        : services === false
                          ? "Paused"
                          : pins
                            ? "Always"
                            : "In app"
                    }
                  >
                    <T b>While Penny is open</T>
                    <T>
                      Pin new transactions with your phone’s precise location.
                      Pins sync with your budget.
                    </T>
                    <Action
                      light
                      title={
                        precise && db.autoPins !== false
                          ? "Turn off automatic pins"
                          : "Enable precise pins"
                      }
                      press={() =>
                        precise && db.autoPins !== false
                          ? save({ autoPins: false })
                          : captureOption("front")
                      }
                    />
                    {!precise && (
                      <Link
                        title="Open phone settings"
                        press={() =>
                          Linking.openSettings().catch(() =>
                            tell("Open Settings and choose Penny."),
                          )
                        }
                      />
                    )}
                    <T b>
                      Background pins ·{" "}
                      {pins && db.autoPins !== false ? "On" : "Off"}
                    </T>
                    <T>
                      Penny can collect your phone’s precise location when a
                      payment arrives, even when the app is closed. Choose
                      “Allow all the time”. Pins can sync after approval. A pin
                      may differ from the shop’s location.
                    </T>
                    <T>
                      Offline or delayed? The draft still saves without a pin.
                    </T>
                    {db.autoPins === false || !precise ? (
                      <T>Enable precise pins above first.</T>
                    ) : (
                      <Action
                        light
                        title={
                          pins ? "Turn off draft pins" : "Allow background pins"
                        }
                        press={() => captureOption("pins")}
                      />
                    )}
                  </AlertSetting>
                  {services === false && precise && db.autoPins !== false && (
                    <T size={14}>
                      Turn on Location in quick settings to resume pins.
                    </T>
                  )}
                </>
              )}
              {enabled ? (
                <AlertSetting title="Your privacy" icon={ShieldCheck} tone={4}>
                  <AlertPrivacy />
                </AlertSetting>
              ) : (
                <AlertPrivacy />
              )}
              <Action
                light={enabled}
                title={
                  enabled ? "Stop and clear alerts" : "Allow transaction review"
                }
                press={async () => {
                  if (enabled) return stop(true);
                  try {
                    await permit();
                    await bridge.configure(true);
                  } catch {
                    tell("Open Android notification access settings.");
                  }
                }}
              />
              {stopping && (
                <Sheet
                  title="Stop transaction alerts?"
                  close={() => stop(false)}
                >
                  <T>
                    This clears pending receipts on this phone. Transactions
                    already added to your budget will stay.
                  </T>
                  <Action
                    title="Stop and clear"
                    press={async () => {
                      stop(false);
                      try {
                        await bridge.configure(false);
                      } catch {
                        tell("Couldn’t stop alerts. Try again.");
                      }
                    }}
                  />
                  <Action
                    light
                    title="Keep listening"
                    press={() => stop(false)}
                  />
                </Sheet>
              )}
            </>
          )}
        </>
      )}
    </Shell>
  );
}

function AlertPrivacy() {
  return (
    <>
      {" "}
      <T>
        Android notification access can expose all notifications. Penny checks
        new M-PESA and supported bank alerts from Messages. No message text is
        saved or sent.
      </T>
      <T>
        Draft receipts stay on this phone until review. They may include fees,
        recipient names and reported savings or loan balances.
      </T>
      <T b>
        Only matching receipts can post automatically when enabled. Other
        payments need your review.
      </T>
    </>
  );
}
