import React, { useState } from "react";
import {
  Pressable,
  View,
  Text,
  StyleSheet,
  Image,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useReducedMotion,
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { ArrowUpRight, ArrowRight, BadgeDollarSign } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
export const ink = "#161917",
  lime = "#c6ee60",
  mint = "#effbdd",
  white = "#ffffff",
  gray = "#565e54",
  line = "#e7ede2",
  red = "#a82d21";
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  split: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  panel: { padding: 18, borderRadius: 24, backgroundColor: white, gap: 12 },
  round: {
    height: 48,
    width: 48,
    borderRadius: 32,
    backgroundColor: white,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 40,
    backgroundColor: lime,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  field: {
    borderRadius: 14,
    backgroundColor: white,
    padding: 14,
    fontFamily: "Body",
    fontSize: 16,
    color: ink,
    minHeight: 50,
  },
  center: { alignItems: "center", justifyContent: "center" },
  fill: { flex: 1 },
});
export function T({ size = 15, c = ink, b = false, style, ...props }) {
  return (
    <Text
      style={[
        {
          fontFamily: b ? "Title" : "Body",
          fontSize: size,
          color: c,
          letterSpacing: b ? -size * 0.032 : 0,
        },
        style,
      ]}
      {...props}
    />
  );
}
export function Btn({ children, onPress, style, label, selected }) {
  const [down, set] = useState(false),
    reduce = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={() => set(true)}
      onPressOut={() => set(false)}
      hitSlop={3}
      pressRetentionOffset={16}
    >
      <Animated.View
        style={[
          style,
          {
            opacity: down ? 0.8 : 1,
            transform: [{ scale: down && !reduce ? 0.97 : 1 }],
            transitionProperty: ["transform", "opacity"],
            transitionDuration: 120,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
export function Welcome({ start, demo }) {
  const { width, height } = useWindowDimensions(),
    safe = useSafeAreaInsets(),
    wide = width >= 840,
    w = Math.min(width, 1300),
    pad = wide ? 48 : 24;
  const font = Math.min(
    wide ? 80 : 54,
    w * (wide ? 0.06 : 0.12),
    height * (wide ? 0.105 : 0.061),
  );
  const y = useSharedValue(0),
    reduce = useReducedMotion(),
    scroll = useAnimatedScrollHandler((e) => {
      y.value = e.contentOffset.y;
    });
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: reduce ? 0 : Math.min(y.value * 0.15, 50) }],
  }));
  const title = {
    fontSize: font,
    lineHeight: font * 1.08,
    letterSpacing: -font * 0.04,
  };
  return (
    <Animated.ScrollView
      onScroll={scroll}
      scrollEventThrottle={16}
      style={{ backgroundColor: lime }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: 0,
          width: "100%",
          height: "46%",
          opacity: 0.085,
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 300"
          preserveAspectRatio="none"
        >
          {Array.from({ length: 25 }, (_, i) => (
            <Path
              key={i}
              stroke={ink}
              strokeWidth=".6"
              d={"M" + (i * 24 - 88) + " 0 L" + (i * 54 - 448) + " 300"}
            />
          ))}
          {[1, 16, 34, 56, 84, 118, 163, 220, 295].map((n) => (
            <Path
              key={n}
              stroke={ink}
              strokeWidth=".6"
              d={"M0 " + n + "H400"}
            />
          ))}
        </Svg>
      </View>
      <View
        style={{
          width: "100%",
          maxWidth: 1300,
          alignSelf: "center",
          flexGrow: 1,
          paddingHorizontal: pad,
          paddingTop: safe.top + 20,
          paddingBottom: safe.bottom + 24,
        }}
      >
        <View style={s.row}>
          <BadgeDollarSign size={32} strokeWidth={2.2} color={ink} />
          <T b size={27}>
            Paytin
          </T>
        </View>
        <View
          style={{
            flexGrow: 1,
            flexDirection: wide ? "row" : "column",
            alignItems: "center",
            justifyContent: "space-evenly",
            gap: 16,
          }}
        >
          <Animated.View
            style={[
              {
                width: wide ? "48%" : "100%",
                height: wide
                  ? Math.min(590, height * 0.74)
                  : Math.max(225, Math.min(width * 0.95, height * 0.43)),
              },
              motion,
            ]}
          >
            <Image
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
              source={require("./assets/welcome.png")}
            />
          </Animated.View>
          <View style={{ width: wide ? "46%" : "100%", maxWidth: 570 }}>
            <T b style={title}>
              Budgeting
            </T>
            <View style={s.row}>
              <T b style={title}>
                made
              </T>
              <View
                style={[
                  s.center,
                  {
                    width: font * 2,
                    height: font * 0.78,
                    backgroundColor: ink,
                    borderRadius: 60,
                  },
                ]}
              >
                <ArrowRight size={font * 0.7} color={lime} />
              </View>
            </View>
            <T b style={title}>
              simple.
            </T>
            <T
              size={wide ? 20 : 16}
              style={{
                marginTop: 16,
                maxWidth: 380,
                lineHeight: wide ? 30 : 23,
              }}
            >
              Plan your month, track spending and see what’s left.
            </T>
            <View style={[s.split, { marginTop: wide ? 48 : 28 }]}>
              <Btn onPress={demo} style={{ paddingVertical: 14 }}>
                <T b size={16}>
                  Try demo
                </T>
              </Btn>
              <Btn onPress={start} style={s.row}>
                <T b size={18}>
                  Get started
                </T>
                <View
                  style={[
                    s.round,
                    { backgroundColor: ink, width: 60, height: 60 },
                  ]}
                >
                  <ArrowUpRight color={white} size={30} />
                </View>
              </Btn>
            </View>
          </View>
        </View>
      </View>
    </Animated.ScrollView>
  );
}
