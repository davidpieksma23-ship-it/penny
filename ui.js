import { themes } from "./palettes";
import { pendingRollover } from "./rolloverLogic";
import { CategoryArt, fallbackIcon } from "./CategoryArt";
import { compactPhone, typeSize } from "./typeScale";
import { NavigationBar } from "./NavigationBar";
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
  Leaf,
  ChevronRight,
  ArrowLeft,
  X,
  Bell,
  House,
  ChartPie,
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
export let palette, colors;
export function theme(next) {
  if (next === palette) return;
  palette = next;
  colors = next.colors;
  [ink, mint, lime, white, gray, line, red, green, pale, cover] = [
    next.ink,
    next.paper,
    next.colors[0],
    next.paper,
    "#544c48",
    "#292420",
    "#a2372b",
    "#2549ad",
    next.id === "original" ? "#ede3ff" : next.tones[3],
    next.colors[3],
  ];
  s = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    split: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    center: { justifyContent: "center", alignItems: "center" },
    fill: { flex: 1, minWidth: 0 },
    stack: { gap: 8 },
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    panel: { padding: 16, borderRadius: 19, backgroundColor: white, gap: 12 },
    dark: { backgroundColor: ink, padding: 21, borderRadius: 24, gap: 10 },
    tile: {
      minHeight: 50,
      borderRadius: 12,
      backgroundColor: white,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      paddingHorizontal: 12,
      gap: 10,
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
      minHeight: 48,
      borderRadius: 15,
      paddingHorizontal: 14,
      paddingVertical: 8,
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
      fontSize: 16,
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
theme(themes[0]);
// Keep body text independent of screen size. Only display type and spacing adapt.
export function useLayoutScale() {
  const { width, height } = useWindowDimensions();
  const compact = compactPhone(width, height);
  return {
    compact,
    gutter: compact ? 14 : 18,
    space: compact ? 5 : 10,
    heading: compact ? 28 : 30,
    figure: compact ? 36 : 44,
    hero: compact ? 44 : 54,
    chart: compact ? 132 : 162,
  };
}
export function T({ size = 16, c = ink, b = false, style, ...props }) {
  const { width, height } = useWindowDimensions();
  const fitted = typeSize(size, compactPhone(width, height));
  return (
    <Text
      style={[
        {
          fontFamily: b ? "Title" : "Body",
          fontSize: fitted,
          maxWidth: "100%",
          ...(Platform.OS === "web" ? { overflowWrap: "anywhere" } : {}),
          color: c,
          letterSpacing: b ? -fitted * 0.018 : 0,
        },
        style,
      ]}
      {...props}
    />
  );
}
export function H({ children, size = 30, display = false, ...props }) {
  const { heading } = useLayoutScale();
  return (
    <T
      accessibilityRole="header"
      b
      size={display ? size : Math.min(size, heading)}
      {...props}
    >
      {children}
    </T>
  );
}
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
  expanded,
  targetRef,
  style,
  outer,
  disabled = false,
}) {
  const [down, set] = useState(false),
    reduce = useMotionOff();
  return (
    <Pressable
      ref={targetRef}
      style={outer}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled, expanded }}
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
        { backgroundColor: palette.accent },
        light && { backgroundColor: white, borderWidth: 1, borderColor: ink },
        style,
      ]}
    >
      {Icon && <Icon color={light ? ink : "#171519"} size={22} />}
      <T
        b
        size={17}
        style={{ flexShrink: 1, textAlign: "center" }}
        c={style?.backgroundColor === "#2457ef" ? "white" : ink}
      >
        {title}
      </T>
    </Btn>
  );
}
export function Link({ title, press, icon: Icon, targetRef, color = ink }) {
  return (
    <Btn
      label={title}
      onPress={press}
      targetRef={targetRef}
      style={[s.row, { minHeight: 44, gap: 5 }]}
    >
      {Icon && <Icon color={ink} size={20} />}
      <T b size={15} c={color}>
        {title}
      </T>
    </Btn>
  );
}
export function Circle({ label, icon: Icon, press }) {
  return (
    <Btn onPress={press} label={label} style={s.round}>
      <Icon color={ink} size={21} />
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
  if (
    !demo &&
    typeof db.photo === "string" &&
    db.photo.startsWith("data:image/jpeg;base64,")
  )
    return (
      <Image
        source={{ uri: db.photo }}
        style={{ width: size, height: size, borderRadius: size }}
      />
    );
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
const categoryComponents = new Map();
export function catIcon(i, count) {
  if (i < 0) return Wallet;
  if (count && i === count - 1) return PiggyBank;
  if (!categoryComponents.has(i)) {
    function CategorySymbol(props) {
      const { db } = useApp();
      const still = useMotionOff();
      const name = db.categoryIcons?.[i] || fallbackIcon(i);
      return (
        <CategoryArt
          {...props}
          name={name}
          still={still || !db.categoryIcons?.[i]}
        />
      );
    }
    categoryComponents.set(i, CategorySymbol);
  }
  return categoryComponents.get(i);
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
  const { compact } = useLayoutScale();
  return (
    <Btn
      label={press ? [title, value, sub].filter(Boolean).join(", ") : undefined}
      onPress={press}
      style={[
        s.tile,
        compact && { paddingVertical: 5, minHeight: 44 },
        small && { paddingHorizontal: 0, minHeight: 50 },
        style,
      ]}
    >
      {Icon && (
        <View style={box ? s.box : undefined}>
          <Icon color={ink} size={20} strokeWidth={2} />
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
      {Icon && <Icon size={20} color={ink} strokeWidth={2} />}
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
              borderRadius: 14,
              minHeight: 44,
              paddingHorizontal: 4,
              backgroundColor:
                index === i
                  ? dark
                    ? ink
                    : items[0] === "Weekly"
                      ? palette.colors[4]
                      : palette.accent
                  : white,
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
export function Sheet({ title, close, children, scroll = true }) {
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
            {scroll ? (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.stack}
              >
                {children}
              </ScrollView>
            ) : (
              children
            )}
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
export function Shell({
  children,
  title,
  top = false,
  setup = false,
  footer,
  footerColor,
  footerError,
  back,
  brand = false,
  right,
  noBack = false,
  scrollRef,
  tourScroll,
  addRef,
  budgetRef,
  moreRef,
  flush = false,
  espresso = false,
  background,
}) {
  const {
      go,
      reset,
      active,
      switchTab,
      db,
      undo,
      restore,
      clearUndo,
      nav,
      dark,
      demo,
      hour,
      today,
    } = useApp(),
    reduced = useMotionOff();
  const { gutter, space, compact } = useLayoutScale();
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
  const [quick, showQuick] = React.useState(false);
  const left = top ? (
    <View style={[s.row, { flexShrink: 1 }]}>
      <Btn label="Profile" onPress={() => go("Settings")}>
        <Avatar size={36} />
      </Btn>
      {espresso ? (
        <View style={{ flexShrink: 1 }}>
          <T b size={20} c={palette.heading}>
            Hi, {db.nickname || db.name || "Friend"}
          </T>
          <T size={13} c="#ddc9bd">
            {short(today)} · {today.slice(0, 4)}
          </T>
        </View>
      ) : (
        <T b size={28} c={palette.heading}>
          PENNY
        </T>
      )}
    </View>
  ) : noBack ? (
    <View style={{ width: 46 }} />
  ) : (
    <Circle
      icon={ArrowLeft}
      label="Back"
      press={back || (() => (nav.canGoBack() ? nav.goBack() : reset("Home")))}
    />
  );
  return (
    <View style={{ flex: 1, backgroundColor: palette.canvas }}>
      <SafeAreaView style={s.fill} edges={["left", "right", "top"]}>
        <KeyboardAvoidingView
          style={s.main}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {!flush && (
            <Animated.View
              style={[
                s.split,
                { paddingHorizontal: gutter, paddingVertical: compact ? 1 : 5 },
                effect,
              ]}
            >
              {left}
              {!top &&
                (brand ? (
                  <T b size={26} c={palette.heading}>
                    PENNY
                  </T>
                ) : (
                  <H
                    size={21}
                    c={palette.heading}
                    style={{ flexShrink: 1, textAlign: "center" }}
                  >
                    {title}
                  </H>
                ))}
              {top ? (
                <Btn
                  label="Notifications"
                  style={[
                    s.round,
                    espresso && {
                      backgroundColor: "#30201b",
                      borderRadius: 23,
                    },
                  ]}
                  onPress={() => go("Notifications")}
                >
                  <Bell size={21} color={espresso ? palette.heading : ink} />
                  {(pendingRollover(db, today) ||
                    (!db.read && db.alerts.some(Boolean))) && (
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
              ) : right && palette.dark ? (
                <View style={{ backgroundColor: white, borderRadius: 20 }}>
                  {right}
                </View>
              ) : (
                right || <View style={{ width: 46 }} />
              )}
            </Animated.View>
          )}
          <Animated.ScrollView
            style={
              palette.dark && !espresso && (!top || palette.id === "espresso")
                ? { backgroundColor: mint, borderRadius: 20 }
                : undefined
            }
            ref={scrollRef || tourScroll}
            onContentSizeChange={
              scrollRef
                ? () => scrollRef.current?.scrollToEnd({ animated: false })
                : undefined
            }
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            onScroll={handle}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: flush ? 0 : gutter,
              gap: flush ? 0 : top && compact && !espresso ? 4 : space,
              justifyContent: top && !espresso ? "space-evenly" : "flex-start",
              paddingTop: flush ? 0 : 6,
              paddingBottom: flush ? 0 : footer || compact ? space : 14,
              flexGrow: 1,
            }}
          >
            {children}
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
            style={{
              backgroundColor: footerColor || (footer ? mint : "transparent"),
            }}
          >
            {footer && (
              <View
                style={{
                  paddingHorizontal: gutter,
                  paddingVertical: compact ? 4 : 8,
                  gap: 6,
                }}
              >
                <Notice text={footerError} />
                {footer}
              </View>
            )}
            {!setup && (
              <>
                <NavigationBar
                  palette={palette}
                  quick={() => showQuick(true)}
                  moreRef={moreRef}
                  addRef={addRef}
                  budgetRef={budgetRef}
                  active={active}
                  switchTab={switchTab}
                  reduce={reduced}
                />
                {quick && <QuickAdd close={() => showQuick(false)} open={go} />}
              </>
            )}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
export function QuickAdd({ close, open, extraOnly = false }) {
  return (
    <Sheet
      title={extraOnly ? "More actions" : "Record an activity"}
      close={close}
    >
      {[
        ...(extraOnly
          ? []
          : [
              ["Expense", "Entry"],
              ["Income", "Entry", { income: true }],
              ["Transfer", "Entry", { transfer: true }],
              ["Refund", "Entry", { refund: true }],
            ]),
        ["Pay a bill", "Bills"],
        ["Save money", "Goals"],
        ["Scan receipt or dictate", "Entry", { capture: true }],
      ].map(([title, name, params]) => (
        <Row
          key={title}
          title={title}
          press={() => {
            close();
            open(name, params);
          }}
        />
      ))}
    </Sheet>
  );
}
