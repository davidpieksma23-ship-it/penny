import { useInbox } from "./useInbox";
import { draftPins } from "./receiptLogic";
import { PaymentMap } from "./PaymentMap";
import { TimeField } from "./TimeField";
import { palette } from "./ui";
import { AccountPicker } from "./AccountPicker";
import { Chips } from "./ui";
import { WhatsAppChat } from "./WhatsAppChat";
import GooglePlace from "./GooglePlace";
import { Arrive } from "./Motion";
import React, { useState, useEffect } from "react";
import {
  View,
  Image,
  Linking,
  Animated,
  Easing,
  AppState,
  Platform,
  NativeModules,
  Pressable,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import * as Location from "expo-location";
import {
  Shell,
  Action,
  Link,
  Field,
  H,
  T,
  Btn,
  useApp,
  useMotionOff,
} from "./ui";
import { Panel } from "./Panels";
import { asDate, days, stamp, short, monthName, sum } from "./data";
import {
  stops,
  categoryTotals,
  routeFrames,
  validPin,
  receipt,
  whatsappURL,
} from "./replayLogic";

const between = {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 6,
};
export function Place({ t }) {
  const { save, db } = useApp();
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  function update(patch) {
    let applied = false;
    const ok = save((current) => {
      if (!current.rows.some((r) => r.id === t.id)) return null;
      applied = true;
      return {
        rows: current.rows.map((r) => (r.id === t.id ? { ...r, ...patch } : r)),
      };
    });
    return applied && ok !== false;
  }
  function savePin(point, accuracy = null) {
    if (point !== null && !validPin(point))
      return warn("Enter two valid coordinates.");
    if (!update({ purchasePin: point, pinAccuracy: accuracy }))
      return warn("Couldn’t save this location.");
    write("");
    warn(point ? "Location saved to Replay." : "Pin removed.");
  }
  const previous = db.rows.find(
    (r) =>
      r.id !== t.id &&
      r.name?.trim().toLowerCase() === t.name?.trim().toLowerCase() &&
      validPin(r.purchasePin),
  );
  const pin = t.purchasePin;
  const [address, editAddress] = useState("");
  async function locate(search = false) {
    wait(true);
    warn("");
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted)
        throw Error();
      const coords = search
        ? (await Location.geocodeAsync(address.trim()))[0]
        : (
            await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.High,
            })
          ).coords;
      if (!coords) return warn("No match. Try the street and city.");
      const point = [coords.latitude, coords.longitude].map(
        (x) => +x.toFixed(6),
      );
      if (!validPin(point)) throw Error();
      savePin(point, coords.accuracy > 0 ? Math.ceil(coords.accuracy) : null);
    } catch {
      warn(
        "Location unavailable. Check permissions or enter coordinates manually.",
      );
    } finally {
      wait(false);
    }
  }
  const [coords, write] = useState("");
  return (
    <Panel tone={2}>
      <H size={20}>Transaction location</H>
      <T>
        Penny records the time when you log a transaction today. With
        permission, detected locations save to Replay automatically. You can
        correct a pin here.
      </T>
      <Link
        title={
          db.autoPins === false
            ? "Enable automatic pins"
            : "Turn off automatic pins"
        }
        press={async () => {
          if (db.autoPins !== false) return save({ autoPins: false });
          const permission = await Location.requestForegroundPermissionsAsync();
          if (!permission.granted)
            return warn(
              "Allow location in phone settings to enable automatic pins.",
            );
          save({ autoPins: true });
          warn("Automatic pins enabled.");
        }}
      />
      {!pin && (
        <Link
          title="Check location permissions"
          press={() =>
            Linking.openSettings().catch(() =>
              warn("Open Penny in phone settings."),
            )
          }
        />
      )}
      <TimeField
        label="Transaction time"
        value={t.purchaseTime}
        set={(value) =>
          warn(
            update({ purchaseTime: value })
              ? "Time saved to Replay."
              : "Couldn’t save the time.",
          )
        }
        optional
      />
      <T b>{validPin(pin) ? pin.join(", ") : "No place pinned"}</T>
      <Link
        title={busy ? "Finding location…" : "Use my current location"}
        press={busy ? undefined : () => locate(false)}
      />
      {Platform.OS === "android" && (
        <>
          <Field
            label="Store branch, street and city"
            value={address}
            set={editAddress}
            placeholder="Search for a past purchase"
          />
          <T size={13}>
            Search sends the address to your phone’s map provider and saves the
            first match to Replay.
          </T>
          {address.trim() && !busy ? (
            <Link title="Find and save store" press={() => locate(true)} />
          ) : null}
        </>
      )}
      <PaymentMap
        pin={pin}
        accuracy={pin === t.purchasePin ? t.pinAccuracy : null}
      />
      {previous && (
        <Link
          title={"Same branch as " + short(previous.day) + "? Reuse pin"}
          press={() => {
            savePin(previous.purchasePin);
          }}
        />
      )}
      <Field
        label="Or paste latitude, longitude"
        value={coords}
        set={write}
        placeholder="-1.2864, 36.8172"
      />
      {pin && (
        <Link
          title="Clear pin"
          press={() => {
            savePin(null);
          }}
        />
      )}
      {error ? <T>{error}</T> : null}
      {!!coords.trim() && (
        <Action
          light
          disabled={busy}
          title="Apply coordinates"
          press={() => {
            const parts = coords.split(",").map((x) => x.trim());
            if (parts.some((x) => !x))
              return warn("Enter two valid coordinates.");
            savePin(parts.map(Number));
          }}
        />
      )}
    </Panel>
  );
}
const nativeDriver = Platform.OS !== "web";
function fillMotion(progress, from, length) {
  const fraction = progress.interpolate({
    inputRange: [from, from + 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  return [
    {
      translateX: Animated.multiply(Animated.subtract(fraction, 1), length / 2),
    },
    { scaleX: fraction },
  ];
}

const StreetLayer = React.memo(function StreetLayer({
  geometry,
  width,
  height,
  progress,
  fail,
}) {
  const { frames, tiles, points } = geometry;
  const inputRange = frames.map((_, i) => i);
  const motion = (key) =>
    frames.length === 1
      ? frames[0][key]
      : progress.interpolate({
          inputRange,
          outputRange: frames.map((f) => f[key]),
          extrapolate: "clamp",
        });
  const segments = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      b = frames[i];
    if (!a.known || !b.known) continue;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy);
    if (len < 1) continue;
    segments.push(
      <View
        key={i}
        style={{
          position: "absolute",
          left: (a.x + b.x - len) / 2,
          top: (a.y + b.y) / 2 - 2,
          width: len,
          height: 4,
          transform: [{ rotate: Math.atan2(dy, dx) + "rad" }],
        }}
      >
        <Animated.View
          style={{
            flex: 1,
            borderRadius: 2,
            backgroundColor: "#2854e8",
            transform: fillMotion(progress, i - 1, len),
          }}
        />
      </View>,
    );
  }
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: width * 2,
        height: height * 2,
        transform: [
          { translateX: motion("panX") },
          { translateY: motion("panY") },
        ],
      }}
    >
      {tiles.map(({ uri, left, top }) => (
        <Image
          key={uri}
          source={{
            uri,
            headers: { "User-Agent": "PennyBudget/3.3 (com.paytin.budget)" },
          }}
          onError={() => fail(true)}
          fadeDuration={120}
          style={{ position: "absolute", left, top, width: 256, height: 256 }}
        />
      ))}
      {segments}
      <Svg
        width={width * 2}
        height={height * 2}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        {points.map(([cx, cy], i) => (
          <Circle
            key={i}
            cx={cx}
            cy={cy}
            r={5}
            stroke="#211710"
            strokeWidth={2}
            fill="#fff9ef"
          />
        ))}
      </Svg>
      <Animated.View
        style={{
          position: "absolute",
          left: -18,
          top: -18,
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#2457ef42",
          alignItems: "center",
          justifyContent: "center",
          opacity:
            frames.length === 1
              ? 1
              : progress.interpolate({
                  inputRange,
                  outputRange: frames.map((f) => Number(f.known)),
                  extrapolate: "clamp",
                }),
          transform: [{ translateX: motion("x") }, { translateY: motion("y") }],
        }}
      >
        <View
          style={{
            width: 21,
            height: 21,
            borderRadius: 11,
            borderWidth: 3,
            borderColor: "#201811",
            backgroundColor: "#ffdb3c",
          }}
        />
      </Animated.View>
    </Animated.View>
  );
});
function RouteMap({ rows, index, progress }) {
  const { go, money, db } = useApp();
  const [width, resize] = useState(0),
    [failed, fail] = useState(false);
  const height = 330,
    item = rows[index];
  const geometry = React.useMemo(
    () => routeFrames(rows, width, height),
    [rows, width],
  );
  const pin = validPin(item.purchasePin);
  const [error, warn] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <View
        onLayout={(e) => resize(e.nativeEvent.layout.width)}
        style={{
          height,
          overflow: "hidden",
          borderRadius: 22,
          backgroundColor: "#d9efe5",
        }}
      >
        {geometry && (
          <StreetLayer
            geometry={geometry}
            width={width}
            height={height}
            progress={progress}
            fail={fail}
          />
        )}
        <Arrive
          key={item.id}
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            ...(geometry &&
            geometry.frames[index].y + geometry.frames[index].panY < 110
              ? { bottom: 32 }
              : { top: 12 }),
          }}
        >
          <Btn
            onPress={() => go("Details", { id: item.id })}
            style={{
              ...between,
              backgroundColor: "#fff8ed",
              borderWidth: 1.5,
              borderRadius: 18,
              padding: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <T b numberOfLines={2}>
                {item.name}
              </T>
              <T size={13}>
                {db.names[item.cat]}
                {pin ? "" : " · No pin"}
              </T>
            </View>
            <T b>{money(item.amount, true)}</T>
          </Btn>
        </Arrive>
        <Btn
          outer={{ position: "absolute", bottom: 4, right: 5 }}
          style={{ backgroundColor: "#fff8ed", padding: 3 }}
          onPress={() =>
            Linking.openURL("https://www.openstreetmap.org/copyright")
          }
        >
          <T size={12}>© OpenStreetMap contributors</T>
        </Btn>
      </View>
      <T size={14}>
        {failed ? "Some streets couldn’t load. " : ""}Lines connect recorded
        purchases. Your journey isn’t tracked.
      </T>
      {pin ? (
        <Link
          title="Open Google Maps"
          press={() =>
            Linking.openURL(
              "https://www.google.com/maps/search/?api=1&query=" +
                item.purchasePin.join(","),
            ).catch(() => warn(true))
          }
        />
      ) : (
        <Link
          title="Add location"
          press={() => go("Details", { id: item.id })}
        />
      )}
      {error && <T>Couldn’t open Google Maps.</T>}
    </View>
  );
}
function MapPanel({ rows, index, active, progress }) {
  const { money, db, go } = useApp();
  const item = rows[index];

  const [blocked, block] = useState(false);
  const [message, report] = useState("");
  const pin = item.purchasePin;
  const coordinates = validPin(pin) ? pin.join(",") : null;
  const google = coordinates && !active && !blocked;
  const maps = coordinates
    ? "https://www.google.com/maps/search/?api=1&query=" + coordinates
    : null;
  const openMap = () =>
    Linking.openURL(maps).catch(() =>
      report("Unable to open Google Maps. Check your connection."),
    );

  const height = active ? 330 : 215;
  const pins = rows.filter((t) => validPin(t.purchasePin));
  if (pins.length && (active || blocked || !coordinates))
    return <RouteMap rows={rows} index={index} progress={progress} />;
  if (google)
    return (
      <View style={{ gap: 9 }}>
        <Arrive key={item.id} kind="slide">
          <Btn
            onPress={() => go("Details", { id: item.id })}
            style={{
              ...between,
              backgroundColor: palette.tones[0],
              padding: 12,
              borderRadius: 18,
            }}
          >
            <View style={{ flex: 1 }}>
              <H size={18}>{item.name}</H>
              <T>{db.names[item.cat]}</T>
            </View>
            <T b>{money(item.amount, true)}</T>
          </Btn>
        </Arrive>
        <View
          style={{
            height,
            borderRadius: 20,
            overflow: "hidden",
            backgroundColor: "#f4ecde",
          }}
        >
          <GooglePlace
            key={coordinates}
            url={
              "https://maps.google.com/maps?q=" +
              coordinates +
              "&z=16&output=embed"
            }
            failed={() => block(true)}
          />
        </View>
        <View style={between}>
          <Link title="Open Google Maps" press={openMap} />
        </View>
        {!!message && <T>{message}</T>}
      </View>
    );
  return (
    <Panel tone={2}>
      <Arrive key={item.id} kind="slide">
        <H size={20}>
          {item.name} · {money(item.amount, true)}
        </H>
        <Link
          title="Add store location"
          press={() => go("Details", { id: item.id })}
        />
      </Arrive>
      <T>
        No pin was recorded for this purchase. You can still replay amounts.
      </T>
    </Panel>
  );
}
export function Replay() {
  const { m, L: ledger, db, monthPicker, money, today, p } = useApp();
  const spentRows = ledger.spentRows.filter(
    (t) => !p.account || p.account === t.method,
  );
  const L = {
    ...ledger,
    spentRows,
    spent: spentRows.reduce((a, b) => a + b.amount, 0),
  };
  return (
    <Day
      key={JSON.stringify([m, p.account])}
      {...{ m, L, db, monthPicker, money, today }}
    />
  );
}
function Day({ m, L, db, monthPicker, money, today }) {
  const { go, nav, p } = useApp();
  const inbox = useInbox(false);
  const drafts =
    p.account || !inbox.enabled ? [] : draftPins(inbox.queue, db.rows, m);

  useEffect(() => nav.addListener("blur", () => play(false)), [nav]);
  const scroll = React.useRef(null);
  const [day, select] = useState(
      L.spentRows[0]?.day || (today.startsWith(m) ? today : stamp(m, 1)),
    ),
    [step, setStep] = useState(null),
    [playing, play] = useState(false);
  const todayPins = drafts.filter((d) => d.day === day);
  const rows = React.useMemo(() => stops(L.spentRows, day), [L.spentRows, day]),
    last = rows.length - 1,
    index = Math.min(step ?? last, last),
    current = rows[index];
  const progress = React.useRef(new Animated.Value(0)).current;
  const reduced = useMotionOff();
  const fraction = React.useRef(0);
  const generation = React.useRef(0);
  function seek(next) {
    generation.current++;
    fraction.current = 0;
    progress.setValue(next ?? 0);
    setStep(next);
  }
  function start() {
    scroll.current?.scrollTo({ y: 0, animated: false });
    seek(0);
    play(last > 0);
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") play(false);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      play(false);
      return;
    }
    const id = ++generation.current;
    let live = true;
    const duration = 2900;
    const advance = () => {
      if (!live || generation.current !== id) return;
      fraction.current = 0;
      generation.current++;
      progress.setValue(index + 1);
      setStep(index + 1);
    };
    if (reduced) {
      const timer = setTimeout(advance, duration);
      return () => {
        live = false;
        clearTimeout(timer);
      };
    }
    const animation = Animated.timing(progress, {
      toValue: index + 1,
      duration: Math.round(duration * (1 - fraction.current)),
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: nativeDriver,
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) advance();
    });
    return () => {
      live = false;
      if (generation.current === id)
        progress.stopAnimation((v) => {
          if (generation.current === id)
            fraction.current = Math.max(0, Math.min(1, v - index));
        });
    };
  }, [playing, index, last, reduced, progress]);
  const [track, setTrack] = useState(0);
  const offset = asDate(m).getDay();
  return (
    <Shell title="Spending" tourScroll={scroll}>
      <Chips
        items={["Activity", "Analytics", "Replay"]}
        index={2}
        change={(i) => {
          if (i !== 2)
            nav.replace(i === 0 ? "Activity" : "Insights", {
              account: p.account,
              filters: p.filters,
              ...(i === 0 ? p.filters : {}),
            });
        }}
      />
      <AccountPicker
        value={p.account || null}
        onOpen={() => play(false)}
        onChange={(account) => nav.setParams({ account })}
      />
      {step === null && (
        <>
          <View style={between}>
            <Link title={monthName(m, true) + " ▾"} press={monthPicker} />
            <H size={20}>{money(L.spent)}</H>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {"SMTWTFS".split("").map((x, i) => (
              <View key={i} style={{ width: "14.285%", alignItems: "center" }}>
                <T b>{x}</T>
              </View>
            ))}
            {Array.from({ length: offset + days(m) }, (_, i) => {
              const n = i - offset + 1,
                date = stamp(m, n),
                entries = L.spentRows.filter((t) => t.day === date),
                pinned = drafts.some((d) => d.day === date);
              return (
                <View key={i} style={{ width: "14.285%", padding: 1 }}>
                  {n > 0 && (
                    <Btn
                      label={
                        date +
                        " " +
                        money(sum(entries.map((t) => t.amount))) +
                        (pinned ? ", draft locations" : "")
                      }
                      onPress={() => select(date)}
                      style={{
                        minHeight: 54,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 13,
                        backgroundColor:
                          date === day
                            ? "#ffda41"
                            : entries.length
                              ? "#eadcff"
                              : "transparent",
                      }}
                    >
                      <T b>
                        {n}
                        {pinned ? " •" : ""}
                      </T>
                      {!!entries.length && (
                        <T size={12} numberOfLines={1} adjustsFontSizeToFit>
                          {sum(entries.map((t) => t.amount))}
                        </T>
                      )}
                    </Btn>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
      <Panel tone={1}>
        <View style={between}>
          <H size={20}>
            {short(day)}
            {step !== null
              ? " · " + (current?.purchaseTime || "Time unknown")
              : ""}
          </H>
          <H size={24}>{money(current?.total || 0, true)}</H>
        </View>
      </Panel>
      {step === null && drafts.length > 0 && (
        <T size={14}>
          • Draft pins appear here automatically. Only recorded payments count
          toward spending.
        </T>
      )}
      {step === null &&
        todayPins.map((d) => (
          <Panel key={d.id} tone={2}>
            <H size={18}>
              {db.hidden
                ? "Draft payment"
                : d.party || d.provider || "Draft payment"}
            </H>
            <T>
              Draft ·{" "}
              {new Date(d.time).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </T>
            {!db.hidden && (
              <PaymentMap pin={d.purchasePin} accuracy={d.pinAccuracy} />
            )}
            <Link
              title="Review payment"
              press={() => go("Advisor", { tab: "alerts", receiptId: d.id })}
            />
          </Panel>
        ))}
      {current ? (
        <>
          <MapPanel
            rows={rows}
            index={index}
            active={step !== null}
            progress={progress}
          />
          {step === null ? (
            <Action title="Replay this day" press={start} />
          ) : (
            <>
              {last > 0 && (
                <Pressable
                  accessibilityRole="adjustable"
                  accessibilityLabel="Replay position"
                  accessibilityValue={{ min: 1, max: last + 1, now: index + 1 }}
                  accessibilityActions={[
                    { name: "increment" },
                    { name: "decrement" },
                  ]}
                  onAccessibilityAction={(e) => {
                    play(false);
                    seek(
                      Math.max(
                        0,
                        Math.min(
                          last,
                          index +
                            (e.nativeEvent.actionName === "increment" ? 1 : -1),
                        ),
                      ),
                    );
                  }}
                  onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
                  onPress={(e) => {
                    if (track) {
                      play(false);
                      seek(
                        Math.max(
                          0,
                          Math.min(
                            last,
                            Math.round(
                              (last * e.nativeEvent.locationX) / track,
                            ),
                          ),
                        ),
                      );
                    }
                  }}
                  style={{ paddingVertical: 15 }}
                >
                  <View
                    pointerEvents="none"
                    style={{
                      height: 9,
                      borderRadius: 9,
                      backgroundColor: "#e5d6ff",
                    }}
                  >
                    <Animated.View
                      style={{
                        height: 9,
                        borderRadius: 9,
                        backgroundColor: "#3555dc",
                        transform: [
                          {
                            translateX: Animated.multiply(
                              Animated.subtract(
                                Animated.divide(progress, last),
                                1,
                              ),
                              track / 2,
                            ),
                          },
                          { scaleX: Animated.divide(progress, last) },
                        ],
                      }}
                    />
                    <Animated.View
                      style={{
                        position: "absolute",
                        top: -5,
                        left: -9,
                        transform: [
                          {
                            translateX: Animated.multiply(
                              progress,
                              track / last,
                            ),
                          },
                        ],
                        width: 19,
                        height: 19,
                        borderRadius: 10,
                        backgroundColor: "#ff7826",
                        borderWidth: 2,
                      }}
                    />
                  </View>
                </Pressable>
              )}
              <View style={between}>
                <Link
                  title="‹ Previous"
                  press={() => {
                    play(false);
                    seek(Math.max(0, index - 1));
                  }}
                />
                <T>
                  {index + 1} / {rows.length}
                </T>
                <Link
                  title="Next ›"
                  press={() => {
                    play(false);
                    seek(Math.min(index + 1, last));
                  }}
                />
              </View>
              <Action
                title={
                  index === last ? "Replay again" : playing ? "Pause" : "Play"
                }
                press={() => {
                  if (index === last) seek(0);
                  play(index === last || !playing);
                }}
              />
              <Link
                title="Back to calendar"
                press={() => {
                  play(false);
                  seek(null);
                }}
              />
            </>
          )}
          <Panel tone={3}>
            <H size={19}>By category</H>
            {categoryTotals(rows.slice(0, index + 1), db.names).map(
              ({ name, amount }) => (
                <View style={between} key={name}>
                  <T>{name}</T>
                  <T b>{money(amount, true)}</T>
                </View>
              ),
            )}
          </Panel>
          <H size={20}>Purchases and refunds</H>
          {rows.some((t) => !t.purchaseTime) && (
            <T size={14}>
              Entries without times appear last in recording order.
            </T>
          )}
          {rows.map((t) => (
            <Link
              key={t.id}
              title={
                (t.purchaseTime || "—") +
                "  " +
                t.name +
                " · " +
                money(t.amount, true)
              }
              press={() => {
                play(false);
                go("Details", { id: t.id });
              }}
            />
          ))}
        </>
      ) : todayPins.length ? null : (
        <T>No purchases recorded for this day.</T>
      )}
    </Shell>
  );
}
export function WhatsApp() {
  const { p, db, L, money, go, save } = useApp();
  const [phone, change] = useState(db.whatsappPhone || ""),
    [text, type] = useState(p.shared || ""),
    [status, notify] = useState("");
  const t = db.rows.find((r) => r.id === p.id);
  const message = t
    ? receipt(
        t,
        money,
        t.to ? "Transfer" : t.refund ? "Refund" : db.names[t.cat] || "Income",
      )
    : "";
  const url = whatsappURL(phone, message);
  return (
    <Shell title="WhatsApp">
      {!p.id && !p.shared && <WhatsAppChat />}
      {p.id && !t ? (
        <T>This transaction is no longer available.</T>
      ) : p.shared ? null : (
        <>
          <Panel tone={4}>
            <H size={21}>{t ? "Review transaction" : "Message yourself"}</H>
            {t ? (
              <T>{message}</T>
            ) : (
              <T>
                Open a transaction in Spending, then choose Share to WhatsApp.
                You decide when to send.
              </T>
            )}
          </Panel>
          <Field
            label="Your WhatsApp number with country code"
            value={phone}
            set={(v) => {
              change(v);
              notify("");
            }}
            keyboardType="phone-pad"
            placeholder="+254…"
          />
          <T>
            Check your number. Saving it includes it in budget backups. Opening
            a draft shares its contents with WhatsApp. Verify the chat before
            sending.
          </T>
          {t && (
            <Action
              title="Open WhatsApp draft"
              disabled={!url}
              press={async () => {
                try {
                  if (Platform.OS === "android")
                    await NativeModules.PennyMessages.whatsappDraft(url);
                  else await Linking.openURL(url);
                } catch {
                  notify("Could not open WhatsApp on this device.");
                }
              }}
            />
          )}
          <Link
            title="Save my number"
            press={() => {
              if (!url)
                return notify("Enter + and the full international number.");
              save({ whatsappPhone: phone });
              notify("Number saved.");
            }}
          />
          {db.whatsappPhone && (
            <Link
              title="Forget number"
              press={() => {
                save({ whatsappPhone: "" });
                change("");
                notify("Number removed.");
              }}
            />
          )}
          {!!status && <T>{status}</T>}
        </>
      )}
      <Panel tone={3}>
        <H size={20}>
          {p.shared ? "Review shared text" : "From WhatsApp to Penny"}
        </H>
        <T>
          Share plain text to Penny on Android or paste it below. Remove private
          codes and check every amount. Penny can’t read your chats.
        </T>
        <Field
          label="Message"
          value={text}
          set={type}
          multiline
          maxLength={1500}
          placeholder="Spent 800 on groceries"
        />
        <Action
          title="Review in Ask Penny"
          disabled={!text.trim()}
          press={() => go("Companion", { question: text.trim() })}
        />
      </Panel>
    </Shell>
  );
}
