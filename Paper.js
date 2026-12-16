import { artScale } from "./typeScale";
import React from "react";
import {
  View,
  Image,
  Pressable,
  useWindowDimensions,
  TextInput,
} from "react-native";
import { ChevronRight, Circle, CircleDot, Delete } from "lucide-react-native";
import { useLayoutScale, s, T, ink, Btn, useApp, Shell, Action } from "./ui";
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
export const colors = [
  "#ffda32",
  "#ff8fb8",
  "#80d7ff",
  "#ffbe99",
  "#dcafff",
  "#ff711f",
  "#2457ef",
  "#fcf5ec",
];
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
  peek: [6, 15, 306, 134, 40],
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
export function Summary({ f, money, pending = 0, review = false }) {
  const { db } = useApp();
  const amount = money(Math.abs(f.free));
  const guide = money(f.perDay) + " a day · " + f.count + " days left";
  return (
    <>
      <View
        style={{
          padding: review ? 16 : 0,
          backgroundColor: review ? colors[0] : undefined,
          borderRadius: 16,
        }}
      >
        {review && (
          <T b size={21}>
            Safe to spend
          </T>
        )}
        <Figure>
          {f.free < 0 ? "−" : ""}
          {amount}
        </Figure>
        {review && <T b>{guide}</T>}
      </View>
      {[
        [db.accounts?.length === 1 ? db.accounts[0] : "Balance", f.balances],
        ["Bills", -f.due - pending],
        ["Savings", -f.protected + pending],
      ].map(([t, v], i) => (
        <View
          key={i}
          style={[s.split, { borderBottomWidth: 1, paddingVertical: 10 }]}
        >
          <T b size={19}>
            {review && !i ? "Balance" : t}
          </T>
          <T b size={20}>
            {money(v)}
          </T>
        </View>
      ))}
      {!review && (
        <T b size={20}>
          {guide}
        </T>
      )}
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
