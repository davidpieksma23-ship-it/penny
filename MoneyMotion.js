import React, { useEffect, useRef } from "react";
import { Animated, View, Easing } from "react-native";
import { Eye, EyeOff, Banknote, Heart } from "lucide-react-native";
import { Btn, T, s, useMotionOff } from "./ui";

const ink = "#2d201c";
export function Pocket({ hidden, hide, children }) {
  const reduced = useMotionOff();
  const lift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) lift.setValue(hidden ? 0 : 1);
    else
      Animated.spring(lift, {
        toValue: hidden ? 0 : 1,
        stiffness: 170,
        damping: 17,
        mass: 0.85,
        useNativeDriver: true,
      }).start();
    return () => lift.stopAnimation();
  }, [hidden, reduced, lift]);
  const Icon = hidden ? EyeOff : Eye;
  return (
    <View style={{ paddingTop: 38 }}>
      {["#cab1ff", "#a1e6ce", "#ffcdde"].map((backgroundColor, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            top: 42,
            left: 22 - i * 6,
            right: 22 - i * 6,
            height: 50,
            borderRadius: 13,
            backgroundColor,
            borderColor: ink,
            borderWidth: 1.5,
            transform: [
              {
                translateY: lift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -40 + 12 * i],
                }),
              },
            ],
          }}
        >
          <View
            style={{
              marginTop: 4,
              marginLeft: 14,
              width: 36,
              height: 4,
              borderRadius: 3,
              backgroundColor: ink,
              opacity: 0.48,
            }}
          />
        </Animated.View>
      ))}
      <View
        style={{
          backgroundColor: "#ffeba1",
          borderRadius: 21,
          borderWidth: 1.6,
          borderColor: ink,
          paddingHorizontal: 15,
          paddingBottom: 14,
          paddingTop: 5,
          minHeight: 64,
          justifyContent: "center",
        }}
      >
        <View style={s.split}>
          <View style={{ flex: 1 }}>{children}</View>
          <Btn
            label={hidden ? "Show balances" : "Hide balances"}
            onPress={() => hide(!hidden)}
            style={[
              s.center,
              {
                height: 44,
                width: 44,
                borderRadius: 22,
                backgroundColor: "#fff7eb",
              },
            ]}
          >
            <Icon color={ink} size={22} />
          </Btn>
        </View>
      </View>
    </View>
  );
}

function Drop({ i, clock }) {
  const note = i % 5 === 3;
  const end = 108 - Math.floor(i / 4) * 17,
    start = 0.04 * i;
  const range = [
    start,
    start + 0.22,
    start + 0.26,
    start + 0.31,
    start + 0.34,
    start + 0.38,
  ];
  const move = (outputRange) =>
    clock.interpolate({ inputRange: range, outputRange, extrapolate: "clamp" });
  const x = [-32, 11, 31, -12, 22, -31, -9, 8][i % 8];
  const tilt = x * 2 + (i % 3) * 23;
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: note ? 36 : 43,
        top: 0,
        transform: [
          { translateX: move([0, x * 0.65, x * 0.8, x, x, x]) },
          { translateY: move([-40, end, end - 11, end, end - 3, end]) },
          {
            rotate: move(
              [tilt - 180, tilt - 24, tilt + 12, tilt - 6, tilt + 2, tilt].map(
                (v) => v + "deg",
              ),
            ),
          },
        ],
      }}
    >
      {note ? (
        <Banknote size={36} fill="#8fdbb0" color={ink} />
      ) : (
        <View
          style={[
            s.center,
            {
              width: 23,
              height: 23,
              borderRadius: 12,
              borderWidth: 1.6,
              borderColor: ink,
              backgroundColor: i % 3 ? "#ffda43" : "#d4b6ff",
            },
          ]}
        >
          <T b size={13}>
            P
          </T>
        </View>
      )}
    </Animated.View>
  );
}
export function SavingsJar() {
  const reduced = useMotionOff();
  const clock = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const run = Animated.timing(clock, {
      toValue: 1,
      duration: 1690,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [reduced, clock]);
  if (reduced) return null;
  return (
    <View style={[s.center, { marginBottom: 10 }]} accessible={false}>
      <View
        style={{
          backgroundColor: "#ff95ba",
          height: 17,
          width: 80,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: ink,
        }}
      />
      <View
        style={{
          width: 114,
          height: 141,
          backgroundColor: "#e4f6ff",
          borderRadius: 26,
          borderWidth: 2.5,
          borderColor: ink,
          overflow: "hidden",
        }}
      >
        {Array.from({ length: 16 }, (_, i) => (
          <Drop key={i} i={i} clock={clock} />
        ))}
        <View
          style={{
            position: "absolute",
            left: 9,
            top: 16,
            width: 6,
            height: 72,
            borderRadius: 5,
            backgroundColor: "#ffffffb0",
          }}
        />
        <View style={{ position: "absolute", left: 40, top: 46 }}>
          <Heart size={30} color={ink} fill="#ff97b8" />
        </View>
      </View>
    </View>
  );
}
