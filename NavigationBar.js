import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { cubicBezier } from "react-native-reanimated";
import {
  House,
  ChartNoAxesColumn,
  Plus,
  Target,
  UserRound,
} from "lucide-react-native";

const theme = {
  rail: "#242429",
  ink: "#17161c",
  lavender: "#c2a7ff",
  ivory: "#fffbed",
  size: 48,
  icon: 22,
  inset: 6,
  margin: 14,
  maxWidth: 480,
};
const destinations = [
  { name: "Home", Icon: House },
  { name: "Insights", Icon: ChartNoAxesColumn },
  { name: "Add", Icon: Plus },
  { name: "Goals", Icon: Target },
  { name: "Settings", Icon: UserRound },
];
const groups = {
  Insights: [
    "Insights",
    "Report",
    "Projection",
    "Simulation",
    "Stress",
    "Worth",
    "Review",
  ],
  Goals: ["Goals", "Goal", "Debts"],
  Settings: ["Settings", "Security", "ImportCSV", "Rules"],
};
const nativeGlass =
  Platform.OS === "ios" &&
  isGlassEffectAPIAvailable() &&
  isLiquidGlassAvailable();
const { rail, ink, lavender, ivory, size, icon, inset, margin, maxWidth } =
  theme;
const highlights = [ivory + "DC", ivory + "24", ivory + "08", lavender + "90"];
const clear = [ivory + "38", ivory + "09", ivory + "12", lavender + "32"];
const tinted = [ivory + "B8", ivory + "15", ivory + "00", ivory + "70"];
const ease = cubicBezier(0.23, 1, 0.32, 1);

// The underlying rail is opaque. Use translucent rims and a curved reflection
// on Android instead of repeatedly sampling a uniform background for blur.
function Lens({ selected, opaque, reduce }) {
  if (opaque)
    return (
      <View
        style={[styles.lens, { backgroundColor: selected ? lavender : rail }]}
      />
    );
  if (nativeGlass)
    return (
      <GlassView
        style={styles.lens}
        glassEffectStyle="regular"
        colorScheme={selected ? "light" : "dark"}
        tintColor={selected ? lavender : undefined}
        isInteractive={!reduce}
      />
    );
  return (
    <LinearGradient
      colors={highlights}
      locations={[0, 0.32, 0.68, 1]}
      start={{ x: 0.25, y: 0 }}
      end={{ x: 0.75, y: 1 }}
      style={styles.lens}
    >
      <LinearGradient
        colors={selected ? tinted : clear}
        locations={[0, 0.42, 0.7, 1]}
        style={[styles.body, { backgroundColor: selected ? lavender : rail }]}
      >
        <View style={styles.reflection} />
      </LinearGradient>
    </LinearGradient>
  );
}

function NavigationButton({ item, active, onPress, reduce, opaque }) {
  const { name, Icon } = item;
  const [pressed, press] = useState(false);
  const add = name === "Add";
  return (
    <Pressable
      accessibilityRole={add ? "button" : "tab"}
      accessibilityLabel={name}
      accessibilityState={add ? undefined : { selected: active }}
      aria-selected={add ? undefined : active}
      onPress={onPress}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      pressRetentionOffset={16}
      style={styles.target}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.control,
          {
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed && !reduce ? 0.97 : 1 }],
            transitionProperty: ["opacity", "transform"],
            transitionDuration: reduce ? 0 : 120,
            transitionTimingFunction: ease,
          },
        ]}
      >
        <Lens selected={active} opaque={opaque} reduce={reduce} />
        <View style={styles.glyph}>
          <Icon
            size={add ? icon + 4 : icon}
            color={active ? ink : add ? lavender : ivory}
            strokeWidth={active || add ? 2.25 : 2}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function NavigationBar({ go, reset, reduce }) {
  const route = useRoute().name;
  const section =
    Object.keys(groups).find((key) => groups[key].includes(route)) || "Home";
  const [opaque, setOpaque] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let alive = true;
    const sub = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setOpaque,
    );
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((v) => {
        if (alive) setOpaque(v);
      })
      .catch(() => {});
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  function open(name) {
    if (name === route) return;
    if (name === "Add") go("Entry");
    else if (name === "Settings") go(name);
    else reset(name);
  }
  return (
    <View style={styles.frame}>
      <View style={styles.rail}>
        {destinations.map((item) => (
          <NavigationButton
            key={item.name}
            item={item}
            active={section === item.name}
            onPress={() => open(item.name)}
            reduce={reduce}
            opaque={opaque}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    paddingHorizontal: margin,
    paddingVertical: inset,
    alignItems: "center",
  },
  rail: {
    flexDirection: "row",
    width: "100%",
    maxWidth,
    backgroundColor: rail,
    padding: inset,
    borderRadius: size,
  },
  target: {
    flex: 1,
    minHeight: size,
    alignItems: "center",
    justifyContent: "center",
  },
  glyph: { zIndex: 1 },
  control: {
    width: size,
    height: size,
    alignItems: "center",
    justifyContent: "center",
  },
  lens: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: size / 2,
    overflow: "hidden",
    padding: 1,
  },
  body: { flex: 1, overflow: "hidden", borderRadius: size / 2 },
  reflection: {
    position: "absolute",
    top: -size * 0.5,
    left: -inset,
    width: size + inset,
    height: size * 0.85,
    backgroundColor: ivory + "0C",
    borderRadius: size / 2,
  },
});
