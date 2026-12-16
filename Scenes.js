import { useLayoutScale } from "./ui";
import React, { useState } from "react";
import {
  View,
  Image,
  Switch,
  Platform,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Path,
  Circle as Dot,
  Defs,
  LinearGradient as Gradient,
  Stop,
} from "react-native-svg";
import {
  Bell,
  Eye,
  EyeOff,
  Mic,
  CalendarDays,
  Wallet,
  ShoppingCart,
  PiggyBank,
  ChevronRight,
  ArrowRight,
  Target,
  Plane,
  ChevronLeft,
} from "lucide-react-native";
import {
  T,
  H,
  Btn,
  Avatar,
  s,
  ink,
  white,
  gray,
  catIcon,
  useApp,
  Shell,
  Row,
  Action,
  Chips,
} from "./ui";
import { Penny } from "./Penny";
import {
  forecast,
  short,
  monthName,
  shift,
  saved,
  sum,
  days,
  stamp,
  asDate,
} from "./data";
import { later, recap } from "./projections";
export const pink = "#ff5376",
  mango = "#ffbc32",
  teal = "#008b7a",
  cream = "#fffbed",
  purple = "#8170f8",
  black = "#17151b",
  peach = "#ffab63";
export function Art({ index = 0, size: requested = 145 }) {
  const { compact } = useLayoutScale();
  const size = Math.min(requested, compact ? 82 : 108);
  return (
    <View
      pointerEvents="none"
      style={{
        height: size,
        width: size,
        overflow: "hidden",
        alignSelf: "center",
      }}
    >
      <Image
        source={require("./assets/financial.png")}
        style={{
          width: size * 2,
          height: size * 2,
          left: -(index % 2) * size,
          top: -Math.floor(index / 2) * size,
        }}
      />
    </View>
  );
}
export function Panel({ children, color, style }) {
  const { compact, space } = useLayoutScale();
  return (
    <View
      style={[
        {
          borderRadius: 30,
          backgroundColor: color || white,
          padding: compact ? 13 : 16,
          gap: space,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Big({ children, size, color = ink, style, center = false }) {
  const { figure } = useLayoutScale();
  const { width, fontScale } = useWindowDimensions();
  const [measured, measure] = useState(0);
  const text = String(children);
  const limit = size ?? figure;
  // Leave room for currency codes, separators and wide digits. Long totals
  // can wrap rather than disappearing behind an ellipsis on the web.
  const available = measured || Math.min(width, 550) - 60;
  const estimated = Math.floor(
    available / (Math.max(1, text.length) * 0.61 * fontScale),
  );
  const fitted = Math.min(limit, Math.max(16, estimated));
  return (
    <View
      style={[
        {
          maxWidth: "100%",
          minWidth: 0,
          alignSelf: "stretch",
          justifyContent: "center",
        },
        style,
      ]}
      onLayout={(e) => measure(Math.round(e.nativeEvent.layout.width))}
    >
      <H
        display
        size={fitted}
        c={color}
        style={{
          letterSpacing: -fitted * 0.025,
          textAlign: center ? "center" : "auto",
          ...(Platform.OS === "web" ? { overflowWrap: "anywhere" } : {}),
        }}
      >
        {children}
      </H>
    </View>
  );
}
export function Arch({ color, height = 160, top = 0 }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top, left: 0, right: 0, height }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 160"
        preserveAspectRatio="none"
      >
        <Path fill={color} d="M0 82Q180 -72 360 82V160H0Z" />
      </Svg>
    </View>
  );
}
export function Notch({ color }) {
  return (
    <View
      style={{
        position: "absolute",
        top: -2,
        alignSelf: "center",
        width: 52,
        height: 18,
        backgroundColor: color,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 17,
          height: 5,
          borderRadius: 5,
          backgroundColor: "white",
        }}
      />
    </View>
  );
}
export function Hero({ welcome = false }) {
  const { db, go, today, save, money, dark, month, now } = useApp(),
    { height, width } = useWindowDimensions();
  const { compact, hero, gutter } = useLayoutScale();
  const f = forecast(db, today),
    size = Math.min(
      welcome ? 204 : 148,
      width * 0.415,
      Math.max(92, height * (welcome ? 0.25 : compact ? 0.145 : 0.162)),
    );
  const jump = (page, params) => {
    month(now);
    go(page, params);
  };
  const open = () => jump("Companion"),
    muted = db.hidden;
  const ratio =
    f && f.balances > 0 ? Math.min(1, Math.max(0, f.free / f.balances)) : 0;
  return (
    <LinearGradient colors={["#ff6784", "#f34470"]}>
      {welcome ? (
        <View
          style={{
            paddingTop: Math.max(24, height * 0.05),
            alignItems: "center",
          }}
        >
          <H c="white" display size={compact ? 32 : 38}>
            Meet Penny
          </H>
          <T b size={20} c="white">
            Plan around your payday.
          </T>
        </View>
      ) : (
        <View
          style={[
            s.split,
            { paddingHorizontal: gutter, paddingVertical: compact ? 7 : 12 },
          ]}
        >
          <H c="white" size={22} style={s.fill} numberOfLines={1}>
            Hi, {(db.nickname || db.name || "Friend").split(" ")[0]} 👋
          </H>
          <Btn
            label="Notifications"
            onPress={() => jump("Notifications")}
            style={[
              s.center,
              {
                backgroundColor: "#ffffff30",
                width: 44,
                height: 44,
                borderRadius: 24,
              },
            ]}
          >
            <Bell color="white" />
          </Btn>
          <Btn label="Settings" onPress={() => jump("Settings")}>
            <Avatar />
          </Btn>
        </View>
      )}
      <View
        style={{
          backgroundColor: welcome ? "transparent" : dark ? white : cream,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
        }}
      >
        {!welcome && (
          <>
            <Notch color="#f65176" />
            <View
              style={{
                paddingHorizontal: gutter,
                paddingTop: compact ? 14 : 18,
                paddingBottom: 5,
              }}
            >
              <View style={s.split}>
                <H size={20}>Safe to spend</H>
                <Btn
                  label={muted ? "Show balance" : "Hide balance"}
                  onPress={() => save({ hidden: !muted })}
                  style={[s.center, { width: 44, height: 44 }]}
                >
                  {muted ? (
                    <EyeOff color={ink} />
                  ) : (
                    <Eye color={ink} size={22} />
                  )}
                </Btn>
              </View>
              <Btn
                label="How it’s calculated"
                onPress={() =>
                  jump(f ? "Safe" : "Income", f ? {} : { edit: true })
                }
              >
                <Big size={f ? hero : 26}>
                  {!f
                    ? "Complete setup"
                    : muted
                      ? "••••"
                      : money(Math.max(0, f.free))}
                </Big>
                <View style={s.row}>
                  <T b size={16} style={{ flexShrink: 1 }}>
                    {f && f.free < 0 && !muted
                      ? money(-f.free) + " shortfall"
                      : "How it’s calculated"}
                  </T>
                  <ChevronRight color={ink} size={19} />
                </View>
              </Btn>
              {f && (
                <View style={[s.row, { marginTop: 10, gap: 8 }]}>
                  {[
                    [
                      Wallet,
                      muted ? "••••" : money(f.perDay) + " / day",
                      "#e8f2d8",
                    ],
                    [CalendarDays, f.count + " days left", "#faefd4"],
                  ].map(([Icon, title, color], i) => (
                    <Btn
                      key={i}
                      outer={s.fill}
                      onPress={() => jump(i ? "Bills" : "Projection")}
                      style={[
                        s.row,
                        s.center,
                        {
                          backgroundColor: color,
                          borderRadius: 24,
                          paddingHorizontal: 7,
                          paddingVertical: 8,
                          minHeight: 44,
                          gap: 5,
                        },
                      ]}
                    >
                      <Icon color={black} size={17} />
                      <T
                        b
                        c={black}
                        size={compact ? 14 : 15}
                        style={{ flexShrink: 1, textAlign: "center" }}
                      >
                        {title}
                      </T>
                    </Btn>
                  ))}
                </View>
              )}
            </View>
          </>
        )}
        <View style={{ marginTop: welcome ? 12 : 9 }}>
          <Arch color={mango} height={size * 1.32} />
          <View
            style={{
              marginTop: size * 0.72,
              backgroundColor: mango,
              height: size * 0.48,
            }}
          />
          <Arch color={teal} top={size * 0.595} height={size} />
          {db.showPenny !== false && (
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: size * 0.13,
              }}
            >
              <Penny
                size={size}
                still={db.still}
                look={db.look}
                mood={welcome ? "happy" : f?.free < 0 ? "concerned" : "idle"}
                onPress={welcome ? undefined : open}
                onLongPress={welcome ? undefined : () => jump("Studio")}
              />
            </View>
          )}
        </View>
        {!welcome && (
          <View style={{ backgroundColor: teal, paddingBottom: 12 }}>
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -size * 0.21,
                width: "100%",
                height: compact ? 80 : 94,
              }}
            >
              <Svg
                width="100%"
                height={compact ? 80 : 94}
                viewBox="0 0 360 114"
              >
                {Array.from({ length: 21 }, (_, i) => {
                  let t = i / 20;
                  return (
                    <Dot
                      key={i}
                      cx={24 + 312 * t}
                      cy={104 - 360 * t * (1 - t)}
                      r={i === Math.round(ratio * 20) && !muted ? 11 : 5}
                      fill={muted || t > ratio ? "#81cdbc" : "white"}
                      stroke={
                        i === Math.round(ratio * 20) && !muted ? black : "none"
                      }
                      strokeWidth={6}
                    />
                  );
                })}
              </Svg>
            </View>
            <Btn
              label="Ask Penny"
              onPress={open}
              style={[s.center, { paddingTop: 10, gap: 3 }]}
            >
              <View
                style={[
                  s.center,
                  {
                    height: 52,
                    width: 52,
                    borderWidth: 3,
                    borderRadius: 42,
                    borderColor: "#a9e1ce",
                    backgroundColor: "#19aa95",
                  },
                ]}
              >
                <Mic size={24} color="white" />
              </View>
              <H c="white" size={18}>
                Talk to Penny
              </H>
            </Btn>
          </View>
        )}
      </View>
    </LinearGradient>
  );
}
export function Graph({ values, selected, onPick, projected = false, second }) {
  const { chart } = useLayoutScale();
  const all = [...values, ...(second || [])],
    lo = Math.min(0, ...all),
    hi = Math.max(1, ...all),
    x = (i) => 12 + (276 * i) / Math.max(1, values.length - 1),
    y = (n) => 140 - ((n - lo) * 110) / (hi - lo);
  const draw = (list) =>
    list
      .map((n, i) =>
        i === 0
          ? "M12 " + y(n)
          : "C" +
            (x(i) - 138 / (list.length - 1)) +
            " " +
            y(list[i - 1]) +
            " " +
            (x(i) - 138 / (list.length - 1)) +
            " " +
            y(n) +
            " " +
            x(i) +
            " " +
            y(n),
      )
      .join(" ");
  return (
    <View style={{ height: chart }}>
      <Svg
        width="100%"
        height={chart}
        viewBox="0 0 300 160"
        preserveAspectRatio="none"
      >
        <Defs>
          <Gradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={pink} stopOpacity=".35" />
            <Stop offset="1" stopColor={pink} stopOpacity=".04" />
          </Gradient>
        </Defs>
        <Path d={draw(values) + " L288 150H12Z"} fill="url(#fade)" />
        <Path
          d={draw(values)}
          stroke={projected ? teal : pink}
          strokeDasharray={projected ? "6 5" : undefined}
          strokeWidth={3}
          fill="none"
        />
        {second && (
          <Path d={draw(second)} stroke={mango} strokeWidth={3} fill="none" />
        )}
        {values.map((n, i) => (
          <Dot
            key={i}
            cx={x(i)}
            cy={y(n)}
            r={i === selected ? 7 : 4}
            strokeWidth={2}
            stroke={i === selected ? black : projected ? teal : pink}
            fill="white"
          />
        ))}
      </Svg>
      <View style={{ position: "absolute", inset: 0, flexDirection: "row" }}>
        {values.map((n, i) => (
          <Btn
            key={i}
            outer={s.fill}
            label={"Point " + (i + 1)}
            onPress={() => onPick?.(i)}
            style={s.fill}
          />
        ))}
      </View>
    </View>
  );
}
export function Analytics() {
  const { L, m, money, db, monthPicker } = useApp();
  const period = recap(db, m + "-01", stamp(m, 31));
  const weeks = Array.from(
    { length: Math.ceil(days(m) / 7) },
    (_, i) => recap(db, stamp(m, 1 + 7 * i), stamp(m, 7 + i * 7)).spent,
  );
  const [index, pick] = useState(0);
  return (
    <View style={{ gap: 10 }}>
      <View style={s.split}>
        <H>Insights</H>
        <Btn
          label="Month"
          onPress={monthPicker}
          style={{
            alignSelf: "flex-start",
            paddingVertical: 11,
            paddingHorizontal: 20,
            borderRadius: 22,
            backgroundColor: white,
          }}
        >
          <T b>{monthName(m)} ⌄</T>
        </Btn>
      </View>
      <View style={s.row}>
        {[
          [Wallet, "Income", period.income, "#b8edcb"],
          [ShoppingCart, "Spent", period.spent, "#ffb9c4"],
          [PiggyBank, "Saved", period.saved, "#ffe19d"],
        ].map(([Icon, name, v, bg]) => (
          <Panel
            key={name}
            color="#f4f0dd"
            style={[s.fill, s.center, { paddingHorizontal: 3, gap: 4 }]}
          >
            <View style={{ backgroundColor: bg, borderRadius: 30, padding: 8 }}>
              <Icon size={20} color={black} />
            </View>
            <T size={14} c={black}>
              {name}
            </T>
            <Big center color={black} size={20}>
              {money(v)}
            </Big>
          </Panel>
        ))}
      </View>
      <View>
        <Big>
          {L.income ? Math.round((100 * L.spent) / L.income) + "%" : "—"}
        </Big>
        <T b size={17}>
          {L.income ? "Income spent" : "No recorded income"}
        </T>
      </View>
      <T
        b
        style={{
          alignSelf: "center",
          backgroundColor: black,
          paddingHorizontal: 14,
          paddingVertical: 7,
          borderRadius: 17,
        }}
        c="white"
      >
        {money(weeks[index] ?? 0)}
      </T>
      <Graph values={weeks} selected={index} onPick={pick} />
      <View style={s.split}>
        {weeks.map((_, i) => (
          <T key={i} size={13}>
            Week {i + 1}
          </T>
        ))}
      </View>
    </View>
  );
}
export function GoalTile({ g }) {
  const { db, money, go } = useApp(),
    n = saved(g),
    r = n / g.target,
    essential = sum(db.base.slice(0, 4));
  return (
    <Btn label={g.name} onPress={() => go("Goal", { id: g.id })}>
      <LinearGradient
        colors={["#9787ff", "#6b59da"]}
        style={{ borderRadius: 30, padding: 20, gap: 12 }}
      >
        <View style={s.split}>
          <H c="white" size={23} style={s.fill}>
            {g.name}
          </H>
          <Art size={84} />
        </View>
        <View style={s.split}>
          <Big size={24} style={s.fill} color="white">
            {money(n)} of {money(g.target)}
          </Big>
          <T b c="white">
            {Math.round(100 * r)}%
          </T>
        </View>
        <View
          style={{ backgroundColor: "#ffffff55", height: 12, borderRadius: 15 }}
        >
          <View
            style={{
              height: 12,
              borderRadius: 15,
              backgroundColor: cream,
              width: Math.min(100, r * 100) + "%",
            }}
          />
        </View>
        <T b c="white">
          {essential && /emergency/i.test(g.name)
            ? (n / essential).toFixed(1) + " months of core budget"
            : "Target · " + monthName(g.deadline, true)}
        </T>
      </LinearGradient>
    </Btn>
  );
}
export function Spending() {
  const { db, money, today } = useApp(),
    [week, set] = useState(0),
    [index, pick] = useState(null);
  const dates = Array.from({ length: 7 }, (_, i) =>
    later(today, i - 6 - 7 * week),
  );
  const amounts = dates.map((d) => recap(db, d, d).spent),
    max = Math.max(1, ...amounts);
  return (
    <Panel color="#ffead7">
      <Chips
        items={["Last 7 days", "Prior week"]}
        index={week}
        change={(i) => {
          set(i);
          pick(null);
        }}
      />
      <Big color={black} size={34}>
        {money(index == null ? sum(amounts) : amounts[index])}
      </Big>
      <View style={[s.row, { alignItems: "flex-end", gap: 5 }]}>
        {dates.map((d, i) => (
          <Btn
            outer={s.fill}
            key={d}
            label={short(d) + " " + money(amounts[i])}
            onPress={() => pick(index === i ? null : i)}
            style={[s.center, { gap: 7 }]}
          >
            <LinearGradient
              colors={
                index === i
                  ? [pink, "#ffc3ce"]
                  : ["#cc5c13", "#ffbc78", "#ffd6bd"]
              }
              style={{
                borderRadius: 20,
                width: "82%",
                height: Math.max(5, (124 * amounts[i]) / max),
              }}
            />
            <T c={black} size={13}>
              {asDate(d).toLocaleDateString("en-US", { weekday: "short" })}
            </T>
          </Btn>
        ))}
      </View>
    </Panel>
  );
}
export function BillTotal() {
  const { db, today, money } = useApp(),
    f = forecast(db, today);
  return f ? (
    <Panel color="#ffe0bc">
      <T b c={black}>
        Due before payday
      </T>
      <Big color={black}>{money(f.due)}</Big>
    </Panel>
  ) : null;
}
