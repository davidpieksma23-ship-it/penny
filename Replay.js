import { WhatsAppChat } from "./WhatsAppChat";
import GooglePlace from "./GooglePlace";
import { Arrive } from "./Motion";
import React, { useState, useEffect } from "react";
import {
  View,
  Image,
  Linking,
  Animated,
  Platform,
  NativeModules,
  Pressable,
} from "react-native";
import Svg, { Polyline, Circle } from "react-native-svg";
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
  project,
  validPin,
  receipt,
  whatsappURL,
} from "./replayLogic";
import { findTasks } from "./tasks";
const between = {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 6,
};
export function Place({ t }) {
  const { save, db } = useApp();
  const [time, set] = useState(t.purchaseTime || ""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  function update(patch) {
    if (!db.rows.some((r) => r.id === t.id)) return;
    save({
      rows: db.rows.map((r) => (r.id === t.id ? { ...r, ...patch } : r)),
    });
  }
  const previous = db.rows.find(
    (r) =>
      r.id !== t.id &&
      r.name?.trim().toLowerCase() === t.name?.trim().toLowerCase() &&
      validPin(r.purchasePin),
  );
  const [pin, mark] = useState(t.purchasePin);
  const [address, editAddress] = useState("");
  useEffect(() => {
    mark(t.purchasePin);
  }, [t.purchasePin]);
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
        (x) => +x.toFixed(4),
      );
      if (!validPin(point)) throw Error();
      write("");
      mark(point);
      warn("Check the pin before saving.");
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
      <H size={20}>Spending replay</H>
      <T>
        Penny records the time when you log a purchase today. With permission,
        it pins your phone’s location while online. Check the pin if you paid
        somewhere else. Pins sync with your budget.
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
      <Field
        label="Purchase time · HH:mm"
        value={time}
        set={set}
        maxLength={5}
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
            Search sends the address to your phone’s map provider. Check the
            result before saving.
          </T>
          {address.trim() && !busy ? (
            <Link title="Find store" press={() => locate(true)} />
          ) : null}
        </>
      )}
      {validPin(pin) && (
        <Link
          title="Check pin in Maps"
          press={() =>
            Linking.openURL(
              "https://www.google.com/maps/search/?api=1&query=" +
                pin.join(","),
            ).catch(() => warn("Could not open Maps."))
          }
        />
      )}
      {previous && (
        <Link
          title={"Same branch as " + short(previous.day) + "? Reuse pin"}
          press={() => {
            mark(previous.purchasePin);
            write("");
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
            mark(null);
            write("");
          }}
        />
      )}
      {error ? <T>{error}</T> : null}
      <Action
        light
        disabled={busy}
        title="Save replay details"
        press={() => {
          if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
            return warn("Use 24-hour time, for example 09:45.");
          const parts = coords.split(",").map((x) => x.trim());
          const point = coords.trim() ? parts.map(Number) : pin;
          if (
            (coords.trim() && parts.includes("")) ||
            (point && !validPin(point))
          )
            return warn("Enter two valid coordinates.");
          update({ purchasePin: point || null, purchaseTime: time });
          mark(point);
          write("");
          warn("Replay details saved.");
        }}
      />
    </Panel>
  );
}
function Camera({ x, y, children }) {
  const reduced = useMotionOff();
  const offset = React.useRef(new Animated.ValueXY({ x, y })).current;
  useEffect(() => {
    const motion = Animated.timing(offset, {
      toValue: { x, y },
      duration: reduced ? 0 : 1050,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start();
    return () => motion.stop();
  }, [offset, x, y, reduced]);
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: offset.getTranslateTransform(),
      }}
    >
      {children}
    </Animated.View>
  );
}
function Marker({ x, y }) {
  const position = React.useRef(new Animated.ValueXY({ x, y })).current;
  const reduced = useMotionOff();
  useEffect(() => {
    const motion = Animated.timing(position, {
      toValue: { x, y },
      duration: reduced ? 0 : 1050,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start();
    return () => motion.stop();
  }, [position, x, y, reduced]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: -11,
        left: -11,
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 3,
        borderColor: "#241913",
        backgroundColor: "#ffdb3c",
        transform: position.getTranslateTransform(),
      }}
    />
  );
}
function MapPanel({ rows, index, active }) {
  const { money, db, save, go } = useApp();
  const item = rows[index];
  const online = true;
  const [route, showRoute] = useState(false);
  const [blocked, block] = useState(false);
  const [message, report] = useState("");
  const pin = item.purchasePin;
  const coordinates = validPin(pin) ? pin.join(",") : null;
  const google = coordinates && !route && !blocked;
  const maps = coordinates
    ? "https://www.google.com/maps/search/?api=1&query=" + coordinates
    : null;
  const openMap = () =>
    Linking.openURL(maps).catch(() =>
      report("Unable to open Google Maps. Check your connection."),
    );

  const height = active ? 330 : 215;
  const [width, resize] = useState(0),
    [failed, fail] = useState(false);
  const pins = rows.filter((t) => validPin(t.purchasePin));
  if (google)
    return (
      <View style={{ gap: 9 }}>
        <Arrive key={item.id} kind="slide">
          <Btn
            onPress={() => go("Details", { id: item.id })}
            style={{
              ...between,
              backgroundColor: "#ffeba1",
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
          <Link title="Animated route" press={() => showRoute(true)} />
        </View>
        {!!message && <T>{message}</T>}
      </View>
    );
  if (!pins.length || (!coordinates && active))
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
  const { points, tiles } =
    width > 80
      ? project(
          pins.map((t) => t.purchasePin),
          active ? width * 1.65 : width,
          active ? height * 1.65 : height,
        )
      : { points: [], tiles: [] };
  const count = rows
    .slice(0, index + 1)
    .filter((t) => validPin(t.purchasePin)).length;
  const [px, py] = points[count - 1] || points[0] || [0, 0];
  const x = active ? Math.max(-width * 0.65, Math.min(0, width / 2 - px)) : 0;
  const y = active
    ? Math.max(-height * 0.65, Math.min(0, height * 0.55 - py))
    : 0;
  return (
    <View style={{ gap: 7 }}>
      <View
        onLayout={(e) => resize(e.nativeEvent.layout.width)}
        style={{
          height,
          backgroundColor: "#d9efe5",
          borderRadius: 22,
          overflow: "hidden",
        }}
      >
        <Camera key={active ? "play" : "overview"} x={x} y={y}>
          <View
            style={{
              width: active ? width * 1.65 : width,
              height: active ? height * 1.65 : height,
            }}
          >
            {online &&
              tiles.map(({ uri, left, top }) => (
                <Image
                  key={uri}
                  source={{
                    uri,
                    headers: {
                      "User-Agent": "PennyBudget/3.3 (com.paytin.budget)",
                    },
                  }}
                  onError={() => fail(true)}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width: 256,
                    height: 256,
                  }}
                />
              ))}
            <Svg
              style={{ position: "absolute", left: 0, top: 0 }}
              width={active ? width * 1.65 : width}
              height={active ? height * 1.65 : height}
            >
              {count > 1 && points.length > 1 && (
                <Polyline
                  points={points
                    .slice(0, count)
                    .map((p) => p.join(","))
                    .join(" ")}
                  fill="none"
                  stroke="#344dc4"
                  strokeWidth={4}
                  strokeDasharray="7 4"
                />
              )}
              {points.map(([cx, cy], i) => (
                <Circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={6}
                  stroke="#211710"
                  strokeWidth={2}
                  fill={i < count ? "#ff7927" : "white"}
                />
              ))}
            </Svg>
            {points[count - 1] && validPin(rows[index]?.purchasePin) && (
              <Marker x={points[count - 1][0]} y={points[count - 1][1]} />
            )}
          </View>
        </Camera>
        {active && item && (
          <Arrive
            key={item.id}
            delay={index ? 640 : 40}
            style={{
              position: "absolute",
              left: 12,
              right: 12,
              ...(py + y < 115 ? { bottom: 32 } : { top: 12 }),
            }}
          >
            <Btn
              label={"Open " + item.name}
              onPress={() => go("Details", { id: item.id })}
              style={{
                borderRadius: 18,
                padding: 12,
                backgroundColor: "#fff8ed",
                borderWidth: 1.5,
                borderColor: "#211911",
                ...between,
              }}
            >
              <View style={{ flex: 1 }}>
                <T b numberOfLines={2}>
                  {item.name}
                </T>
                <T size={13}>
                  {db.names[item.cat]}
                  {validPin(item.purchasePin) ? "" : " · Add location"}
                </T>
              </View>
              <T b>{money(item.amount, true)}</T>
            </Btn>
          </Arrive>
        )}
        {online && (
          <Btn
            style={{ backgroundColor: "#fffaf0", padding: 3 }}
            outer={{ position: "absolute", bottom: 4, right: 6 }}
            onPress={() =>
              Linking.openURL("https://www.openstreetmap.org/copyright")
            }
          >
            <T size={12}>© OpenStreetMap contributors</T>
          </Btn>
        )}
      </View>
      <T size={14}>
        {pins.length} of {rows.length} pinned · Dots connect purchases, not your
        actual route.{failed ? " Some streets could not load." : ""}
      </T>
      {blocked && (
        <T>Google Maps could not load. Showing the route with OpenStreetMap.</T>
      )}
      {coordinates && (
        <View style={between}>
          <Link title="Open Google Maps" press={openMap} />
          <Link
            title="Google map view"
            press={() => {
              block(false);
              showRoute(false);
            }}
          />
        </View>
      )}
      {!!message && <T>{message}</T>}
    </View>
  );
}
export function Replay() {
  const { m, L, db, monthPicker, money, today } = useApp();
  return <Day key={m} {...{ m, L, db, monthPicker, money, today }} />;
}
function Day({ m, L, db, monthPicker, money, today }) {
  const { go, nav } = useApp();
  useEffect(() => nav.addListener("blur", () => play(false)), [nav]);
  const scroll = React.useRef(null);
  const [day, select] = useState(
      L.spentRows[0]?.day || (today.startsWith(m) ? today : stamp(m, 1)),
    ),
    [step, seek] = useState(null),
    [playing, play] = useState(false);
  const rows = stops(L.spentRows, day),
    last = rows.length - 1,
    index = Math.min(step ?? last, last),
    current = rows[index];
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(index + 1), 3200);
    return () => clearTimeout(timer);
  }, [playing, index, last]);
  const [track, setTrack] = useState(0);
  const offset = asDate(m).getDay();
  return (
    <Shell title="Spending replay" tourScroll={scroll}>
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
                entries = L.spentRows.filter((t) => t.day === date);
              return (
                <View key={i} style={{ width: "14.285%", padding: 1 }}>
                  {n > 0 && (
                    <Btn
                      label={
                        date + " " + money(sum(entries.map((t) => t.amount)))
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
                      <T b>{n}</T>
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
      {current ? (
        <>
          <MapPanel rows={rows} index={index} active={step !== null} />
          {step === null ? (
            <Action
              title="Replay this day"
              press={() => {
                scroll.current?.scrollTo({ y: 0, animated: false });
                seek(0);
                play(last > 0);
              }}
            />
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
                    <View
                      style={{
                        height: 9,
                        borderRadius: 9,
                        backgroundColor: "#3555dc",
                        width: (100 * index) / last + "%",
                      }}
                    />
                    <View
                      style={{
                        position: "absolute",
                        top: -5,
                        left: (100 * index) / last + "%",
                        marginLeft: -9,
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
      ) : (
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
  const t = L.rows.find((r) => r.id === p.id);
  const message = t
    ? receipt(
        t,
        money,
        t.to ? "Transfer" : t.refund ? "Refund" : db.names[t.cat] || "Income",
      )
    : "";
  const url = whatsappURL(phone, message);
  const tasks = findTasks(text.trim().replace(/^open\s+/i, ""))
    .flatMap((group) => group[2])
    .filter((item) => item[1] !== "WhatsApp");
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
          label="Message or tool name"
          value={text}
          set={type}
          multiline
          maxLength={1500}
          placeholder="Spent 800 on groceries"
        />
        <Action
          title="Review in Talk to Penny"
          disabled={!text.trim()}
          press={() => go("Companion", { question: text.trim() })}
        />
      </Panel>
      <H size={20}>Open a tool</H>
      {tasks.slice(0, 5).map(([title, name, , params]) => (
        <Link key={title} title={title} press={() => go(name, params)} />
      ))}
      <Link title="All tools" press={() => go("Directory")} />
    </Shell>
  );
}
