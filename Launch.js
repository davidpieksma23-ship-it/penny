import React, { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { Print } from "./Paper";

export function Launch({ ready, still, finish }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ready) return;
    if (still || reduced) {
      finish(true);
      return;
    }
    // One native timeline, with a fallback in case Android interrupts startup.
    const run = Animated.timing(progress, {
      toValue: 1,
      duration: 1080,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    const timer = setTimeout(() => finish(true), 1500);
    run.start(({ finished }) => {
      if (finished) finish(true);
    });
    return () => {
      clearTimeout(timer);
      run.stop();
    };
  }, [ready, still, reduced, progress, finish]);
  const tween = (inputRange, outputRange) =>
    progress.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
  return (
    <View
      accessible
      accessibilityLabel="Opening Penny"
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fcf5ec",
      }}
    >
      <Animated.View
        style={{
          opacity: tween([0, 0.83, 1], [1, 1, 0]),
          alignItems: "center",
          gap: 12,
        }}
      >
        <Animated.View
          style={{
            transform: [{ scale: tween([0, 0.24, 0.4], [1, 1.07, 1]) }],
          }}
        >
          <Print id="launchLogo" max={215} />
        </Animated.View>
        <Animated.View
          style={{
            transform: [
              {
                translateY: tween(
                  [0, 0.12, 0.33, 0.51, 0.63, 0.74],
                  [0, 5, -16, 1, -3, 0],
                ),
              },
              {
                rotate: tween(
                  [0, 0.32, 0.56, 0.74],
                  ["0deg", "-6deg", "2deg", "0deg"],
                ),
              },
            ],
          }}
        >
          <Print id="launchCat" max={246} />
          {/* Mask the underline from the adjacent welcome lettering. */}
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "47%",
              height: "13%",
              backgroundColor: "#fcf5ec",
            }}
          />
        </Animated.View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {["#ff711f", "#ffda32", "#2457ef"].map((backgroundColor, i) => {
            const t = 0.23 + i * 0.12;
            return (
              <Animated.View
                key={backgroundColor}
                style={{
                  backgroundColor,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  transform: [
                    { translateY: tween([t, t + 0.1, t + 0.22], [0, -8, 0]) },
                  ],
                }}
              />
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}
