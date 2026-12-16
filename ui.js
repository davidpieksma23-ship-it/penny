import { Atmosphere } from "./Penny";
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { fmt, valid } from "./data";
import React, { useState, useContext, createContext } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  TextInput,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  Keyboard,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Animated, {
  withSpring,
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
} from "react-native-reanimated";
import {
  UserRound,
  Leaf,
  ChevronRight,
  ArrowLeft,
  X,
  Bell,
  House,
  ChartPie,
  Plus,
  Target,
  ChartNoAxesColumn,
  ShoppingCart,
  Bus,
  ReceiptText,
  Gamepad2,
  PiggyBank,
  Wallet,
  Zap,
  Wifi,
  Droplet,
  Laptop,
  Plane,
  Folder,
  Eye,
  EyeOff,
} from "lucide-react-native";
import { short, asDate, stamp, days, monthName, shift, pad } from "./data";
export const Context = createContext(null),
  useApp = () => useContext(Context);
export let ink, mint, lime, white, gray, line, red, green, pale, cover, s;
let last;
export function theme(dark) {
  if (dark === last) return;
  last = dark;
  [ink, mint, lime, white, gray, line, red, green, pale, cover] = dark
    ? [
        "#fff9e9",
        "#082d24",
        "#846029",
        "#113f33",
        "#c2d4c7",
        "#31594a",
        "#ffa695",
        "#9ee3bc",
        "#245444",
        "#12372d",
      ]
    : [
        "#161419",
        "#fffbed",
        "#f1bb50",
        "#fffcf4",
        "#59675c",
        "#e6decf",
        "#a2372b",
        "#196145",
        "#ede3ff",
        "#e5ead6",
      ];
  s = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    split: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    center: { justifyContent: "center", alignItems: "center" },
    fill: { flex: 1 },
    stack: { gap: 10 },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    panel: { padding: 16, borderRadius: 19, backgroundColor: white, gap: 12 },
    dark: { backgroundColor: ink, padding: 21, borderRadius: 24, gap: 10 },
    tile: {
      minHeight: 60,
      borderRadius: 18,
      backgroundColor: white,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 16,
      gap: 12,
    },
    round: {
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: white,
      alignItems: "center",
      justifyContent: "center",
    },
    pill: {
      minHeight: 54,
      borderRadius: 15,
      paddingHorizontal: 18,
      paddingVertical: 10,
      gap: 10,
      backgroundColor: lime,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    input: {
      flex: 1,
      minWidth: 0,
      color: ink,
      fontFamily: "Title",
      fontSize: 17,
      padding: 0,
    },
    box: {
      borderRadius: 14,
      width: 44,
      height: 44,
      backgroundColor: mint,
      alignItems: "center",
      justifyContent: "center",
    },
    main: { width: "100%", maxWidth: 550, alignSelf: "center", flex: 1 },
    rule: { height: 1, backgroundColor: line },
  });
}
theme(false);
export function T({ size = 16, c = ink, b = false, style, ...props }) {
  return (
    <Text
      style={[
        {
          fontFamily: b ? "Title" : "Body",
          fontSize: size,
          color: c,
          letterSpacing: b ? -size * 0.018 : 0,
        },
        style,
      ]}
      {...props}
    />
  );
}
export const H = ({ children, size = 31, ...props }) => (
  <T accessibilityRole="header" b size={size} {...props}>
    {children}
  </T>
);
export function useMotionOff() {
  const system = useReducedMotion();
  const app = useApp();
  return system || !!app?.db?.still;
}
export function Btn({
  children,
  onPress,
  label,
  selected,
  style,
  outer,
  disabled = false,
}) {
  const [down, set] = useState(false),
    reduce = useMotionOff();
  return (
    <Pressable
      style={outer}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      onPressIn={() => set(true)}
      onPressOut={() => set(false)}
      hitSlop={2}
    >
      <Animated.View
        style={[
          style,
          {
            opacity: disabled ? 0.5 : down ? 0.8 : 1,
            transform: [{ scale: down && !reduce ? 0.97 : 1 }],
            transitionProperty: ["opacity", "transform"],
            transitionDuration: reduce ? 0 : 120,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
export function Action({
  title,
  press,
  icon: Icon,
  dark,
  light,
  disabled,
  style,
}) {
  return (
    <Btn
      label={title}
      disabled={disabled}
      onPress={press}
      style={[
        s.pill,
        { backgroundColor: "#ff5276" },
        light && { backgroundColor: white, borderWidth: 1, borderColor: ink },
        style,
      ]}
    >
      {Icon && <Icon color={light ? ink : "#171519"} size={22} />}
      <T
        b
        size={17}
        style={{ flexShrink: 1, textAlign: "center" }}
        c={light ? ink : "#171519"}
      >
        {title}
      </T>
    </Btn>
  );
}
export function Link({ title, press, icon: Icon }) {
  return (
    <Btn
      label={title}
      onPress={press}
      style={[s.row, { minHeight: 44, gap: 5 }]}
    >
      {Icon && <Icon color={ink} size={20} />}
      <T b size={15}>
        {title}
      </T>
    </Btn>
  );
}
export function Circle({ label, icon: Icon, press }) {
  return (
    <Btn onPress={press} label={label} style={s.round}>
      <Icon color={ink} size={23} />
    </Btn>
  );
}
export function Logo({ size = 24 }) {
  return (
    <View style={[s.row, { gap: 6 }]}>
      <T b size={size} style={{ letterSpacing: -size * 0.04 }}>
        Penny
      </T>
    </View>
  );
}
export function Avatar({ size = 46 }) {
  const { demo, db } = useApp();
  return demo ? (
    <Image
      source={require("./assets/avatar.png")}
      accessible={false}
      style={{ width: size, height: size, borderRadius: size }}
    />
  ) : (
    <View
      style={[
        s.center,
        {
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: lime,
        },
      ]}
    >
      <T b size={size * 0.45}>
        {db.name.slice(0, 1).toUpperCase()}
      </T>
    </View>
  );
}
export function catIcon(i, count = 6) {
  return i < 0
    ? Wallet
    : i === count - 1
      ? PiggyBank
      : [House, ShoppingCart, Bus, ReceiptText, Gamepad2][i] || Folder;
}
export const goalIcon = (g) =>
  g.name.toLowerCase().includes("trip")
    ? Plane
    : g.name.toLowerCase().includes("laptop")
      ? Laptop
      : PiggyBank;
export const billIcon = (b) =>
  ({ Internet: Wifi, Electricity: Zap, Water: Droplet })[b.name] || ReceiptText;
export function Row({
  title,
  value,
  sub,
  icon: Icon,
  press,
  box = false,
  arrow = !!press,
  style,
  children,
  accent,
  small,
}) {
  return (
    <Btn
      label={press ? [title, value, sub].filter(Boolean).join(", ") : undefined}
      onPress={press}
      style={[s.tile, small && { paddingHorizontal: 0, minHeight: 50 }, style]}
    >
      {Icon && (
        <View style={box ? s.box : undefined}>
          <Icon color={ink} size={24} strokeWidth={1.8} />
        </View>
      )}
      <View style={s.fill}>
        <T b size={16}>
          {title}
        </T>
        {sub && (
          <T c={gray} size={14}>
            {sub}
          </T>
        )}
        {children}
      </View>
      {value != null && (
        <T
          b
          c={accent || ink}
          size={16}
          style={{ maxWidth: "55%", textAlign: "right" }}
        >
          {value}
        </T>
      )}
      {arrow && <ChevronRight size={19} color={ink} />}
    </Btn>
  );
}
export function Field({
  label,
  icon: Icon,
  value,
  set,
  press,
  number,
  currency,
  secure,
  placeholder,
  style,
  keyboardType,
  autoCapitalize,
  ...props
}) {
  const { db } = useApp();
  const [reveal, show] = useState(false),
    [focus, mark] = useState(false);
  const body = (
    <>
      {Icon && <Icon size={24} color={ink} strokeWidth={1.8} />}
      <View style={s.fill}>
        <T c={gray} size={14}>
          {label}
        </T>
        {press ? (
          <T b size={17} style={{ flexShrink: 1 }}>
            {value}
          </T>
        ) : (
          <TextInput
            accessibilityLabel={label}
            style={[s.input, { flex: 0, minHeight: 28 }]}
            secureTextEntry={secure && !reveal}
            autoComplete={secure ? "off" : undefined}
            value={
              number && !focus && valid(value, true)
                ? fmt(value, currency || db.currency)
                : String(value)
            }
            placeholderTextColor={gray}
            placeholder={placeholder}
            onChangeText={set}
            keyboardType={number ? "decimal-pad" : keyboardType}
            autoCapitalize={secure ? "none" : autoCapitalize}
            onFocus={() => mark(true)}
            onBlur={() => mark(false)}
            maxLength={number ? 12 : 80}
            {...props}
          />
        )}
      </View>
      {press ? (
        <ChevronRight color={ink} size={20} />
      ) : secure ? (
        <Circle
          icon={reveal ? EyeOff : Eye}
          label={reveal ? "Hide password" : "Show password"}
          press={() => show(!reveal)}
        />
      ) : null}
    </>
  );
  return press ? (
    <Btn label={label + ", " + value} onPress={press} style={[s.tile, style]}>
      {body}
    </Btn>
  ) : (
    <View
      style={[
        s.tile,
        { borderWidth: 1, borderColor: focus ? ink : line },
        style,
      ]}
    >
      {body}
    </View>
  );
}
export function Section({ title, action, press }) {
  return (
    <View style={[s.split, { minHeight: 38 }]}>
      <H size={21} style={{ flexShrink: 1 }}>
        {title}
      </H>
      {press && (
        <Btn onPress={press} style={[s.row, { minHeight: 42, gap: 2 }]}>
          <T b>{action || "See all"}</T>
          <ChevronRight size={17} color={ink} />
        </Btn>
      )}
    </View>
  );
}
export function Bar({ value, dark }) {
  const reduce = useMotionOff();
  return (
    <View
      style={{
        backgroundColor: dark ? "#709687" : line,
        borderRadius: 12,
        height: dark ? 10 : 8,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          transitionProperty: "width",
          transitionDuration: reduce ? 0 : 240,
          height: "100%",
          width: Math.max(0, Math.min(1, value || 0)) * 100 + "%",
          borderRadius: 12,
          backgroundColor: dark ? lime : "#257258",
        }}
      />
    </View>
  );
}
export function Progress({ n, total }) {
  const p = total ? n / total : 0;
  return (
    <View style={s.row}>
      <View style={s.fill}>
        <Bar value={p} dark />
      </View>
      <T c={white} b size={18}>
        {Math.round(p * 100)}%
      </T>
    </View>
  );
}
export function Chips({ items, index, change, dark = false }) {
  return (
    <View
      style={[
        s.row,
        { gap: 6 },
        dark && { backgroundColor: white, padding: 4, borderRadius: 40 },
      ]}
    >
      {items.map((item, i) => (
        <Btn
          outer={s.fill}
          key={item}
          label={item}
          selected={index === i}
          onPress={() => change(i)}
          style={[
            s.center,
            {
              borderRadius: 32,
              minHeight: 44,
              paddingHorizontal: 4,
              backgroundColor: index === i ? (dark ? ink : lime) : white,
            },
          ]}
        >
          <T
            b
            size={14}
            numberOfLines={1}
            adjustsFontSizeToFit
            c={index === i && dark ? white : ink}
          >
            {item}
          </T>
        </Btn>
      ))}
    </View>
  );
}
export function Sheet({ title, close, children }) {
  const reduce = useMotionOff(),
    safe = useSafeAreaInsets();
  const y = useSharedValue(0);
  const gesture = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      y.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > 95 || e.velocityY > 800) scheduleOnRN(close);
      else
        y.set(
          reduce
            ? 0
            : withSpring(0, {
                duration: 300,
                dampingRatio: 0.8,
                velocity: e.velocityY,
              }),
        );
    });
  const drag = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
  }));
  return (
    <Modal
      transparent
      animationType={reduce ? "none" : "fade"}
      visible
      onRequestClose={close}
    >
      <GestureHandlerRootView style={s.fill}>
        <KeyboardAvoidingView
          style={[
            s.fill,
            { backgroundColor: "#0006", justifyContent: "flex-end" },
          ]}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            accessibilityLabel="Dismiss"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            style={[
              drag,
              {
                alignSelf: "center",
                width: "100%",
                maxWidth: 550,
                backgroundColor: mint,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                padding: 20,
                paddingBottom: 20 + safe.bottom,
                gap: 10,
                maxHeight: "85%",
              },
            ]}
          >
            <GestureDetector gesture={gesture}>
              <View collapsable={false}>
                <View
                  style={{
                    width: 40,
                    height: 4,
                    backgroundColor: gray,
                    borderRadius: 4,
                    alignSelf: "center",
                  }}
                />
                <View style={s.split}>
                  <H size={25} style={{ flexShrink: 1 }}>
                    {title}
                  </H>
                  <Circle icon={X} label="Close" press={close} />
                </View>
              </View>
            </GestureDetector>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.stack}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
export function Calendar({ m, marked = [], choose, selected, until = 31 }) {
  const offset = asDate(m).getDay();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((n) => (
        <T
          key={n}
          size={13}
          c={gray}
          style={{ width: "14.28%", textAlign: "center", paddingBottom: 6 }}
        >
          {n}
        </T>
      ))}
      {Array.from({ length: days(m) + offset }, (_, i) => {
        const day = i - offset + 1;
        return (
          <View key={i} style={{ alignItems: "center", width: "14.28%" }}>
            {day > 0 && (
              <Btn
                label={"Day " + day}
                disabled={day > until}
                onPress={choose ? () => choose(day) : undefined}
                style={[
                  s.center,
                  {
                    width: 38,
                    height: choose ? 44 : 34,
                    borderRadius: 24,
                    backgroundColor:
                      selected === day
                        ? ink
                        : marked.includes(day)
                          ? lime
                          : white,
                  },
                ]}
              >
                <T c={selected === day ? white : ink} b>
                  {day}
                </T>
              </Btn>
            )}
          </View>
        );
      })}
    </View>
  );
}
export function Jump({ title, children }) {
  return (
    <View style={[s.split, { alignItems: "center" }]}>
      <View style={{ flex: 1, gap: 12 }}>
        <H>{title}</H>
        {children}
      </View>
    </View>
  );
}
export function Notice({ text }) {
  return text ? (
    <T accessibilityRole="alert" c={red}>
      {text}
    </T>
  ) : null;
}
const tabs = ["Home", "Insights", "Add", "Goals", "Settings"];
export function Shell({
  children,
  title,
  top = false,
  tab,
  setup = false,
  footer,
  back,
  brand = false,
  right,
  noBack = false,
  flush = false,
  background,
}) {
  const { go, reset, db, undo, restore, clearUndo, nav, dark, demo, hour } =
      useApp(),
    reduced = useMotionOff();
  const offset = useSharedValue(0),
    handle = useAnimatedScrollHandler((e) => {
      offset.set(e.contentOffset.y);
    });
  const effect = useAnimatedStyle(() => {
    const t = reduced ? 0 : Math.min(1, Math.max(0, offset.get() / 70));
    return {
      transform: [{ translateY: -4 * t }, { scale: 1 - 0.055 * t }],
      opacity: 1 - 0.18 * t,
    };
  });
  const left = top ? (
    <Btn
      label="Settings"
      outer={{ flexShrink: 1 }}
      onPress={() => go("Settings")}
      style={s.row}
    >
      <Avatar />
      <View style={{ flexShrink: 1 }}>
        <T b size={10} c={gray} style={{ letterSpacing: 1.35 }}>
          WELCOME BACK
        </T>
        <T b size={17} numberOfLines={1}>
          {db.nickname || db.name}
          {demo ? " · Demo" : ""}
        </T>
      </View>
    </Btn>
  ) : noBack ? (
    <View style={{ width: 46 }} />
  ) : (
    <Circle
      icon={ArrowLeft}
      label="Back"
      press={back || (() => nav.goBack())}
    />
  );
  return (
    <Atmosphere
      background={background}
      dark={dark}
      hour={hour}
      sky={db.sky}
      night={db.night}
    >
      <SafeAreaView style={s.fill} edges={["left", "right", "top"]}>
        <KeyboardAvoidingView
          style={s.main}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {!flush && (
            <Animated.View
              style={[
                s.split,
                { paddingHorizontal: 18, paddingVertical: 9 },
                effect,
              ]}
            >
              {left}
              {!top &&
                (brand ? (
                  <Logo />
                ) : (
                  <H size={23} style={{ flexShrink: 1, textAlign: "center" }}>
                    {title}
                  </H>
                ))}
              {top ? (
                <Btn
                  label="Notifications"
                  style={s.round}
                  onPress={() => go("Notifications")}
                >
                  <Bell size={23} color={ink} />
                  {!db.read && db.alerts.some(Boolean) && (
                    <View
                      style={{
                        position: "absolute",
                        right: 8,
                        top: 8,
                        width: 10,
                        height: 10,
                        borderRadius: 6,
                        backgroundColor: red,
                      }}
                    />
                  )}
                </Btn>
              ) : (
                right || <View style={{ width: 46 }} />
              )}
            </Animated.View>
          )}
          <Animated.ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            onScroll={handle}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: flush ? 0 : 18,
              gap: flush ? 0 : 14,
              paddingTop: flush ? 0 : 6,
              paddingBottom: flush ? 0 : 22,
              flexGrow: 1,
            }}
          >
            {children}
            {footer && (
              <View style={{ marginTop: "auto", paddingTop: 8 }}>{footer}</View>
            )}
          </Animated.ScrollView>
          {undo && !setup && (
            <View
              style={[
                s.split,
                { paddingHorizontal: 18, backgroundColor: pale },
              ]}
            >
              <T>Entry deleted</T>
              <Link title="Undo" press={restore} />
              <Circle label="Dismiss undo" icon={X} press={clearUndo} />
            </View>
          )}
          <SafeAreaView
            edges={["bottom"]}
            style={{ backgroundColor: "transparent" }}
          >
            {!setup && (
              <View
                style={[
                  s.split,
                  {
                    marginHorizontal: 14,
                    marginVertical: 7,
                    padding: 5,
                    borderRadius: 35,
                    backgroundColor: "#242429",
                  },
                ]}
              >
                {[House, ChartNoAxesColumn, Plus, Target, UserRound].map(
                  (Icon, i) => {
                    const active = [0, 4, 2, 3, 5][i] === tab;
                    return (
                      <Btn
                        key={i}
                        label={tabs[i]}
                        selected={active}
                        outer={s.fill}
                        onPress={() =>
                          i === 2
                            ? go("Entry")
                            : i === 4
                              ? go("Settings")
                              : reset(tabs[i])
                        }
                        style={[
                          s.center,
                          {
                            width: 44,
                            height: 44,
                            borderRadius: 24,
                            alignSelf: "center",
                            backgroundColor:
                              active || i === 2 ? "#c2a7ff" : "transparent",
                          },
                        ]}
                      >
                        <Icon
                          color={active || i === 2 ? "#17161c" : "#fff"}
                          size={i === 2 ? 28 : 24}
                        />
                      </Btn>
                    );
                  },
                )}
              </View>
            )}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Atmosphere>
  );
}
