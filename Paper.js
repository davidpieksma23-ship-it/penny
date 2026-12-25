import { palette } from "./ui";
import Svg, {
  Circle as SunCircle,
  Path,
  ClipPath,
  Defs,
  Image as SvgImage,
  Polygon,
} from "react-native-svg";
import { short } from "./data";
import { artScale } from "./typeScale";
import React from "react";
import {
  View,
  Image,
  Pressable,
  useWindowDimensions,
  TextInput,
} from "react-native";
import {
  Eye,
  EyeOff,
  Wallet,
  CalendarDays,
  PiggyBank,
  Clock3,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Circle,
  CircleDot,
  Delete,
} from "lucide-react-native";
import {
  useLayoutScale,
  s,
  T,
  ink,
  Btn,
  Link,
  useApp,
  Shell,
  Action,
} from "./ui";
const sheets = [
  require("./assets/Penny-1.png"),
  require("./assets/Penny-2.png"),
  require("./assets/Penny-3.png"),
  require("./assets/Penny-4.png"),
  require("./assets/Penny-5.png"),
  require("./assets/Penny-6.png"),
  require("./assets/Penny-depth-1.png"),
  require("./assets/Penny-depth-2.png"),
  require("./assets/Penny-depth-3.png"),
  require("./assets/Penny-depth-4.png"),
];
import { colors } from "./ui";
export { colors };
// Artwork coordinates in half-resolution points. Clip only fixed illustrations and lettering.
const art = {
  myweek: [7, 270, 34, 170, 52],
  planweek: [7, 524, 34, 226, 55],
  limit: [8, 268, 39, 196, 154],
  split: [8, 519, 37, 235, 62],
  due: [9, 14, 36, 230, 63],
  calendarCat: [9, 141, 326, 107, 83],
  subs: [9, 272, 42, 227, 57],
  renew: [9, 270, 314, 232, 89],
  trim: [9, 520, 36, 235, 112],
  savingCat: [10, 23, 292, 81, 66],
  saveFirst: [10, 266, 33, 219, 163],
  checkin: [10, 520, 33, 232, 62],
  headphones: [10, 646, 96, 108, 82],
  launchLogo: [1, 15, 48, 136, 31],
  launchCat: [1, 12, 138, 150, 100],
  welcome: [1, 12, 48, 150, 190],
  personal: [1, 179, 49, 145, 68],
  focus: [1, 348, 50, 153, 88],
  income: [1, 10, 434, 154, 79],
  balance: [1, 179, 433, 153, 83],
  plan: [1, 348, 433, 154, 74],
  login: [2, 14, 70, 146, 140],
  register: [2, 181, 70, 148, 69],
  verify: [2, 350, 70, 151, 68],
  forgot: [2, 13, 454, 149, 70],
  recover: [2, 181, 452, 148, 68],
  success: [2, 348, 445, 154, 85],
  books: [2, 184, 310, 141, 64],
  sleep: [2, 14, 672, 147, 81],
  rainbow: [2, 182, 684, 147, 70],
  cloud: [2, 357, 683, 141, 71],
  cat: [2, 352, 295, 145, 78],
  home: [3, 14, 67, 147, 95],
  safe: [3, 184, 70, 144, 33],
  budget: [3, 355, 64, 135, 35],
  accounts: [3, 16, 457, 133, 35],
  expense: [3, 182, 451, 145, 34],
  activity: [3, 356, 455, 128, 34],
  bills: [4, 9, 62, 144, 35],
  payday: [4, 180, 65, 149, 139],
  rules: [4, 352, 65, 148, 159],
  move: [4, 11, 466, 150, 32],
  recovery: [4, 182, 461, 146, 37],
  csv: [4, 351, 462, 152, 110],
  wave: [4, 182, 696, 89, 34],
  goals: [5, 13, 67, 90, 80],
  jar: [5, 103, 180, 46, 54],
  goal: [5, 182, 62, 87, 27],
  debt: [5, 351, 61, 151, 99],
  spending: [5, 13, 440, 110, 28],
  worth: [5, 355, 441, 83, 28],
  forecast: [6, 12, 72, 143, 35],
  what: [6, 182, 72, 103, 33],
  stress: [6, 351, 71, 117, 34],
  shopping: [6, 184, 237, 144, 109],
  peek: [6, 15, 294, 136, 55.5],
  chat: [6, 12, 457, 141, 76],
  meet: [6, 181, 456, 149, 79],
  pet: [6, 177, 545, 99, 125],
  settings: [6, 352, 458, 99, 35],
  avatar: [6, 353, 495, 53, 49],
  face: [6, 12, 608, 49, 53],
};
export function Print({ id, label, max = 350 }) {
  const [n, x, y, w, h] = art[id],
    { width, height } = useWindowDimensions();
  const scale = artScale(id, w, h, max, width, height);
  // The chart and button in the sprite sheet overlap the ears and paws vertically.
  if (id === "peek") {
    return (
      <View
        accessible={!!label}
        accessibilityLabel={label}
        accessibilityRole="image"
      >
        <Svg width={w * scale} height={h * scale} viewBox="30 588 272 111">
          <Defs>
            <ClipPath id="peekOutline">
              <Polygon points="30,608 112,608 125,592 135,592 157,606 194,606 210,601 222,603 229,608 302,608 302,696 225,696 215,699 108,699 101,696 30,696" />
            </ClipPath>
          </Defs>
          <SvgImage
            href={sheets[n - 1]}
            width={1024}
            height={1536}
            clipPath="url(#peekOutline)"
          />
        </Svg>
      </View>
    );
  }
  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      accessibilityRole="image"
      style={{
        overflow: "hidden",
        width: w * scale,
        height: h * scale,
        alignSelf: "center",
      }}
    >
      <Image
        fadeDuration={0}
        source={sheets[n - 1]}
        style={{
          position: "absolute",
          width: (n > 6 ? 768 : 512) * scale,
          height: (n > 6 ? 512 : 768) * scale,
          left: -x * scale,
          top: -y * scale,
        }}
      />
    </View>
  );
}
export function Strip({
  title,
  sub,
  Icon,
  color = 0,
  on,
  selected,
  value,
  children,
}) {
  const { compact } = useLayoutScale();
  const Box = on ? Pressable : View;
  return (
    <Box
      onPress={on}
      accessibilityRole={on ? "button" : undefined}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={[
        s.row,
        {
          paddingHorizontal: compact ? 10 : 13,
          paddingVertical: compact ? 4 : 8,
          minHeight: compact ? 44 : 50,
          borderRadius: 13,
          backgroundColor: colors[color],
          borderWidth: color === 7 ? 1.6 : 0,
        },
      ]}
    >
      {Icon && <Icon size={compact ? 24 : 27} strokeWidth={2} color={ink} />}
      <View style={s.fill}>
        <T b size={19}>
          {title}
        </T>
        {!!sub && <T size={14}>{sub}</T>}
      </View>
      {children ??
        (value != null ? (
          <T
            b
            size={19}
            style={{ flexShrink: 1, maxWidth: "52%", textAlign: "right" }}
          >
            {value}
          </T>
        ) : selected !== undefined ? (
          selected ? (
            <CircleDot />
          ) : (
            <Circle />
          )
        ) : on ? (
          <ChevronRight />
        ) : null)}
    </Box>
  );
}
export function Figure({ children, size = 56, center = false }) {
  const [width, measure] = React.useState(0);
  const { fontScale } = useWindowDimensions();
  const text = React.Children.toArray(children).join("");
  const fit = width
    ? Math.floor(width / (Math.max(1, text.length) * 0.63 * fontScale))
    : size;
  return (
    <T
      b
      onLayout={(e) => measure(Math.round(e.nativeEvent.layout.width))}
      style={{
        alignSelf: "stretch",
        minWidth: 0,
        textAlign: center ? "center" : "auto",
      }}
      size={Math.max(16, Math.min(size, fit))}
    >
      {children}
    </T>
  );
}
export function Pad({ value, set, blue = false }) {
  const { compact } = useLayoutScale();
  return (
    <View style={{ gap: compact ? 3 : 6 }}>
      {["123", "456", "789", ".0⌫"].map((r) => (
        <View key={r} style={s.row}>
          {[...r].map((k) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={k === "⌫" ? "Delete" : k}
              key={k}
              style={[
                s.fill,
                s.center,
                {
                  minHeight: 44,
                  borderRadius: 10,
                  borderWidth: blue ? 0 : 1,
                  backgroundColor: colors[blue ? 2 : 7],
                },
              ]}
              onPress={() => {
                const v = k === "⌫" ? value.slice(0, -1) : value + k;
                if (/^\d{0,10}(\.\d{0,2})?$/.test(v)) set(v);
              }}
            >
              {k === "⌫" ? (
                <Delete />
              ) : (
                <T b size={24}>
                  {k}
                </T>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
function GuideSun({ shortfall }) {
  return (
    <Svg width={66} height={66} viewBox="0 0 80 80">
      {Array.from({ length: 12 }, (_, i) => (
        <Path
          key={i}
          d="M40 3V10"
          transform={`rotate(${i * 30} 40 40)`}
          stroke={ink}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      ))}
      <SunCircle
        cx={40}
        cy={40}
        r={24}
        fill={shortfall ? "#fff3d8" : "#ffb548"}
        stroke={ink}
        strokeWidth={3}
      />
      {[32, 48].map((x) => (
        <SunCircle key={x} cx={x} cy={36} r={2.5} fill={ink} />
      ))}
      {[26, 54].map((x) => (
        <SunCircle key={x} cx={x} cy={43} r={3.7} fill="#ff8383" />
      ))}
      <Path
        d={shortfall ? "M35 48Q40 43 45 48" : "M33 45Q40 54 47 45"}
        fill="none"
        stroke={ink}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function Summary({ f, money, manage = false }) {
  const { go, db } = useApp();
  const [open, toggle] = React.useState(null);
  const [hidden, hide] = React.useState(!!db?.hidden);
  const show = (v, full = false) => (hidden ? "••••" : money(v, full));
  const days = f.count === 1 ? "1 day" : f.count + " days";
  const gap = f.free < 0;
  const EyeIcon = hidden ? EyeOff : Eye;
  const parts = [
    [
      "Spendable accounts",
      f.balances,
      Wallet,
      palette.tones[2],
      "Penny starts with the money in accounts you use for spending. Future income only counts once recorded.",
    ],
    [
      "Bills & subscriptions",
      f.dueNow,
      CalendarDays,
      palette.tones[1],
      "Only unpaid bills and subscriptions due today or overdue count here. Future payments count from their due date.",
    ],
    [
      "Protected savings",
      f.savings,
      PiggyBank,
      palette.tones[4],
      "Money you set aside for savings. You can release some in an emergency.",
    ],
    [
      "Pending payments",
      f.pending,
      Clock3,
      palette.tones[3],
      "Payments missing from your balance and bills. Remove a hold when it posts or becomes a listed bill.",
    ],
    [
      "Safety buffer",
      f.buffer,
      ShieldCheck,
      "#ffe0bc",
      "Extra cash you set aside for unexpected costs.",
    ],
  ];
  return (
    <>
      <View
        style={{
          borderRadius: 24,
          backgroundColor: gap && !hidden ? palette.tones[1] : palette.tones[0],
          padding: 16,
          gap: 9,
        }}
      >
        <View style={s.row}>
          <View style={s.fill}>
            <T b size={18}>
              {f.reviewHold && !hidden
                ? "Spending balance"
                : gap && !hidden
                  ? "Cash shortfall"
                  : "Your daily guide"}
            </T>
            <Figure size={41}>
              {show(f.reviewHold ? f.balances : gap ? -f.free : f.perDay, true)}
            </Figure>
          </View>
          <GuideSun shortfall={gap && !hidden} />
        </View>
        <View
          style={{
            backgroundColor: "#fff9ed",
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 15,
            gap: 3,
          }}
        >
          <View style={[s.split, { flexWrap: "wrap" }]}>
            <T b size={16}>
              {hidden
                ? "Plan details hidden"
                : gap
                  ? show(0, true) + " a day"
                  : show(f.free, true) + " ÷ " + days}
            </T>
            <T size={14}>
              {f.flexible ? "Rolling plan" : "Payday " + short(f.next.day)}
            </T>
          </View>
          <T size={14}>
            {gap && !hidden
              ? f.reviewHold
                ? "Check the savings hold above. This difference is not a loan."
                : "Your bills and reserves exceed your balance. Review them before spending."
              : f.flexible
                ? "Each morning, Penny spreads your remaining cash over the next " +
                  days +
                  ", including today."
                : "Penny divides your remaining cash across the days before payday, including today."}
          </T>
        </View>
      </View>
      <View style={s.split}>
        <T b size={21}>
          Your breakdown
        </T>
        <Btn
          label={hidden ? "Show amounts" : "Hide amounts"}
          onPress={() => hide(!hidden)}
          style={[s.center, { width: 44, height: 44 }]}
        >
          <EyeIcon size={21} color={ink} />
        </Btn>
      </View>
      <View style={{ gap: 3 }}>
        {parts.map(([label, value, Icon, color, hint], i) => {
          const expanded = open === i;
          const Chevron = expanded ? ChevronUp : ChevronDown;
          const amount = (i && value > 0 && !hidden ? "− " : "") + show(value);
          return (
            <View
              key={label}
              style={{
                borderBottomWidth: 1,
                borderColor: "#e7ded1",
                paddingBottom: 3,
              }}
            >
              <Btn
                label={label + ", " + amount}
                expanded={expanded}
                onPress={() => toggle(expanded ? null : i)}
                style={[s.row, { minHeight: 51, gap: 8 }]}
              >
                <View
                  style={[
                    s.center,
                    {
                      width: 35,
                      height: 35,
                      borderRadius: 12,
                      backgroundColor: color,
                    },
                  ]}
                >
                  <Icon size={20} color={ink} />
                </View>
                <View style={[s.split, s.fill, { flexWrap: "wrap", gap: 4 }]}>
                  <T size={15} style={{ flexBasis: 112, flexGrow: 1 }}>
                    {label}
                  </T>
                  <T b size={16}>
                    {amount}
                  </T>
                </View>
                <Chevron color={ink} size={16} />
              </Btn>
              {expanded && (
                <View
                  style={{ paddingHorizontal: 5, paddingBottom: 8, gap: 8 }}
                >
                  <T size={15} c="#544c48">
                    {hint}
                  </T>
                  {i === 1 &&
                    f.dueBills.map((b) => (
                      <View
                        key={b.id + b.date}
                        style={[s.split, { flexWrap: "wrap" }]}
                      >
                        <T style={{ flexGrow: 1, flexBasis: 125 }}>
                          {b.name} · {short(b.date)}
                        </T>
                        <T b>{show(b.price)}</T>
                      </View>
                    ))}
                  {manage && i < 2 && (
                    <Link
                      title={i ? "Review bills" : "View accounts"}
                      icon={ChevronRight}
                      press={() => go(i ? "Bills" : "Wallets")}
                    />
                  )}
                </View>
              )}
            </View>
          );
        })}
      </View>
      <View
        style={[
          s.split,
          {
            backgroundColor: palette.tones[4],
            padding: 14,
            borderRadius: 16,
            flexWrap: "wrap",
          },
          gap && !hidden && { backgroundColor: palette.tones[1] },
        ]}
      >
        <T b>
          {f.reviewHold && !hidden
            ? "Reserve gap"
            : gap && !hidden
              ? "Short by"
              : "Left to spend"}
        </T>
        <T b size={19}>
          {show(Math.abs(f.free), true)}
        </T>
      </View>
      <T size={14} c="#544c48">
        Your daily guide rounds down. Category limits in Budget still apply.
      </T>
    </>
  );
}
export function Columns({ values, labels, money }) {
  const high = Math.max(1, ...values.map(Math.abs));
  return (
    <View style={[s.row, { alignItems: "flex-end", gap: 5 }]}>
      {values.map((v, i) => (
        <View key={i} style={[s.fill, s.center, { gap: 4 }]}>
          {values.length < 5 && <Figure size={16}>{money(v)}</Figure>}
          <View
            style={{
              backgroundColor:
                colors[values.length > 4 ? (i % 2 ? 6 : 5) : [6, 5, 0][i]],
              height: (Math.abs(v) / high) * 130 + 1,
              width: "80%",
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
            }}
          />
          <T size={14}>{labels[i]}</T>
        </View>
      ))}
    </View>
  );
}
