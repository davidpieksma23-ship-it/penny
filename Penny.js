import React, { useId, useState, useEffect } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import Svg, {
  Path,
  Ellipse,
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  G,
} from "react-native-svg";
import { LinearGradient as Sky } from "expo-linear-gradient";

export function Atmosphere({ dark, children, full = false }) {
  return (
    <Sky
      colors={
        dark
          ? ["#242843", "#373047", "#201f30", "#191925"]
          : full
            ? ["#c4d9fa", "#e2dffa", "#ffe2d3", "#fff8ea"]
            : ["#d0dffa", "#eee6f6", "#fff0e2", "#faf8f7"]
      }
      locations={full ? [0, 0.4, 0.73, 1] : [0, 0.24, 0.49, 0.82]}
      style={{ flex: 1 }}
    >
      {children}
    </Sky>
  );
}
const breath = {
  from: { transform: [{ translateY: 2 }, { scale: 1 }] },
  to: { transform: [{ translateY: -5 }, { scale: 1.025 }] },
};
const blink = {
  "0%, 91%, 100%": { transform: [{ scaleY: 1 }] },
  "95%": { transform: [{ scaleY: 0.08 }] },
};
const bounce = {
  "0%, 100%": { transform: [{ translateY: 0 }, { rotate: "0deg" }] },
  "45%": { transform: [{ translateY: -12 }, { rotate: "-7deg" }] },
};
const star = "M0 -13 Q1 -2 10 0 Q1 2 0 13 Q-1 2 -10 0 Q-1 -2 0 -13";
export function Penny({ size = 148, mood = "idle", onPress, still = false }) {
  const id = "p" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const paint = (n) => "url(#" + id + n + ")";
  const focused = useIsFocused(),
    reduced = useReducedMotion();
  const [play, set] = useState(false),
    [rest, sleep] = useState(false);
  useEffect(() => {
    sleep(false);
    const t = setTimeout(() => sleep(true), 45000);
    return () => clearTimeout(t);
  }, [focused, mood, play]);
  useEffect(() => {
    if (play) {
      const t = setTimeout(() => set(false), 950);
      return () => clearTimeout(t);
    }
  }, [play]);
  const motion = focused && !reduced && !still;
  const happy = play || mood === "happy",
    thinking = mood === "thinking",
    worry = mood === "concerned",
    curious = mood === "curious";
  const resting = !play && (mood === "resting" || rest);
  const layers = { position: "absolute", width: size, height: size };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onPress ? "Talk to Penny" : "Say hello to Penny"}
      onPress={onPress || (() => set(true))}
      style={{ width: size, height: size, alignSelf: "center" }}
    >
      <Svg width={size} height={size} viewBox="0 0 260 260">
        <Defs>
          <RadialGradient id={id + "shadow"}>
            <Stop stopColor="#885780" stopOpacity=".26" />
            <Stop offset="1" stopColor="#885780" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="130" cy="234" rx="82" ry="13" fill={paint("shadow")} />
        {[
          [22, 98, 1],
          [226, 52, 1.24],
          [245, 154, 0.65],
          [50, 46, 0.48],
          [220, 191, 0.48],
          [34, 175, 0.6],
        ].map(([x, y, z], i) => (
          <Path
            key={i}
            d={star}
            transform={`translate(${x} ${y}) scale(${z})`}
            fill={i === 2 || i === 3 ? "#efa555" : "#ffffff"}
          />
        ))}
      </Svg>
      <Animated.View
        style={[
          layers,
          motion &&
            !resting && {
              animationName: play ? bounce : breath,
              animationDuration: play ? 460 : 2100,
              animationTimingFunction: "ease-in-out",
              animationIterationCount: play ? 2 : "infinite",
              animationDirection: play ? "normal" : "alternate",
            },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 260 260">
          <Defs>
            <RadialGradient
              id={id + "body"}
              cx="43%"
              cy="34%"
              r="73%"
              rx="73%"
              ry="73%"
            >
              <Stop stopColor="#ffffff" />
              <Stop offset=".46" stopColor="#fffdf7" />
              <Stop offset=".73" stopColor="#ffebe7" />
              <Stop offset=".91" stopColor="#e9cced" />
              <Stop offset="1" stopColor="#c5bced" />
            </RadialGradient>
            <LinearGradient id={id + "paw"} x2=".4" y2="1">
              <Stop stopColor="#fffefa" />
              <Stop offset=".57" stopColor="#ffe2e5" />
              <Stop offset="1" stopColor="#c4b6eb" />
            </LinearGradient>
            <LinearGradient id={id + "gold"} x2=".35" y2="1">
              <Stop stopColor="#fff6a5" />
              <Stop offset=".55" stopColor="#ffbf64" />
              <Stop offset="1" stopColor="#ed874a" />
            </LinearGradient>
            <RadialGradient id={id + "blush"}>
              <Stop stopColor="#ff8b9e" stopOpacity=".86" />
              <Stop offset="1" stopColor="#ff97a4" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <G fill={paint("paw")}>
            <Ellipse
              cx="83"
              cy="204"
              rx="21"
              ry="24"
              transform="rotate(32 83 204)"
            />
            <Ellipse
              cx="175"
              cy="204"
              rx="21"
              ry="24"
              transform="rotate(-30 175 204)"
            />
            <Path d="M73 159 Q30 192 26 156 Q27 135 63 131Z" />
            <Path
              d={
                happy || mood === "encouraging"
                  ? "M183 128Q225 75 233 106 Q238 132 192 154Z"
                  : "M188 126Q243 149 224 172Q206 185 181 151Z"
              }
            />
          </G>
          <Path
            fill={paint("body")}
            d="M45 150C44 128 58 112 62 90C65 66 59 35 80 33Q96 31 113 62Q132 57 150 61C169 24 189 19 196 41Q202 58 195 92C197 109 217 123 215 153C213 197 177 218 130 218C81 218 46 197 45 150Z"
          />
          <Path
            fill="#ffc2c9"
            d="M74 74 Q68 28 87 50 L98 67Z M164 63 Q192 23 185 73Z"
          />
          <Ellipse cx="82" cy="140" rx="20" ry="12" fill={paint("blush")} />
          <Ellipse cx="178" cy="140" rx="20" ry="12" fill={paint("blush")} />
          <Path
            d={
              resting
                ? "M126 141q4 2 8 0"
                : worry
                  ? "M122 144Q130 137 138 144"
                  : curious || thinking
                    ? "M126 139a4 5 0 1 0 .01 0"
                    : happy
                      ? "M120 135Q130 139 140 135Q131 157 120 135Z"
                      : "M121 136 Q130 148 139 136"
            }
            fill={happy || thinking || curious ? "#633a4d" : "none"}
            stroke="#3d2b41"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Ellipse
            cx="129"
            cy="185"
            rx="21"
            ry="22"
            fill="#bb87a7"
            opacity=".25"
          />
          <Circle
            cx="130"
            cy="181"
            r="20"
            fill={paint("gold")}
            stroke="#fff4c1"
            strokeWidth="2"
          />
          <Circle
            cx="130"
            cy="181"
            r="15"
            fill="none"
            stroke="#eb9444"
            strokeWidth="1.6"
          />
          <Path
            d={star}
            transform="translate(130 181) scale(.85)"
            fill="#fff9d4"
          />
          {thinking &&
            [0, 1, 2].map((i) => (
              <Circle
                key={i}
                cx={111 + i * 17}
                cy="33"
                r={3 + i}
                fill="#75689d"
              />
            ))}
        </Svg>
        <Animated.View
          style={[
            {
              position: "absolute",
              top: (size * 102) / 260,
              width: size,
              height: (size * 34) / 260,
            },
            motion &&
              !resting &&
              !happy && {
                animationName: blink,
                animationDuration: 4100,
                animationIterationCount: "infinite",
              },
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 260 34">
            {[98, 162].map((x, i) => (
              <G key={x} transform={`translate(${x} 18)`}>
                {happy || resting ? (
                  <Path
                    d={resting ? "M-8 2 Q0 9 8 2" : "M-8 2 Q0 -11 8 2"}
                    stroke="#362737"
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                  />
                ) : (
                  <G
                    transform={
                      thinking
                        ? "translate(4 -3)"
                        : curious
                          ? "translate(3 4)"
                          : ""
                    }
                  >
                    <Ellipse rx="8.2" ry="11" fill="#35273a" />
                    <Circle cx="-2" cy="-4" r="2.8" fill="white" />
                    <Circle cx="3" cy="4" r="1.4" fill="#d9c7e7" />
                    {worry && (
                      <Path
                        d={i ? "M-8 -16l10 4" : "M-2 -12l10 -4"}
                        stroke="#56384a"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    )}
                  </G>
                )}
              </G>
            ))}
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
