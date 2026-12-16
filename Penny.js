import { skies } from "./skies";
import React, { useId, useState, useEffect } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Animated } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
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

export function Atmosphere({
  dark,
  children,
  full = false,
  background,
  sky,
  night,
  hour = 12,
}) {
  return (
    <Sky
      colors={
        background
          ? [background, background, background, background]
          : dark
            ? ["#082D24", "#0B3127", "#092B23", "#06271F"]
            : ["#fffbed", "#fffdf4", "#fffbed", "#fff9ed"]
      }
      locations={full ? [0, 0.4, 0.73, 1] : [0, 0.24, 0.49, 0.82]}
      style={{ flex: 1 }}
    >
      {children}
    </Sky>
  );
}
const star = "M0 -13 Q1 -2 10 0 Q1 2 0 13 Q-1 2 -10 0 Q-1 -2 0 -13";
export function Penny({
  personality = "Warm",
  celebrate = false,
  size = 148,
  mood = "idle",
  onPress,
  still = false,
  look,
  onLongPress,
}) {
  const focused = useIsFocused(),
    reduced = useReducedMotion();
  const lift = React.useRef(new Animated.Value(0)).current;
  const [blink, close] = useState(false),
    [happy, smile] = useState(celebrate);
  useEffect(() => {
    if (!focused || still || reduced) return;
    const animation = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(lift, {
            toValue,
            duration: mood === "thinking" ? 650 : 1600,
            useNativeDriver: true,
            isInteraction: false,
          }),
        ),
      ),
    );
    animation.start();
    let timer;
    const interval = setInterval(() => {
      close(true);
      timer = setTimeout(() => close(false), 135);
    }, 4300);
    return () => {
      animation.stop();
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [focused, still, reduced, mood, lift]);
  useEffect(() => {
    if (happy) {
      const t = setTimeout(() => smile(false), 950);
      return () => clearTimeout(t);
    }
  }, [happy]);
  const worry = mood === "concerned",
    sleeping = blink || happy || mood === "resting" || mood === "happy";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onPress ? "Talk to Penny" : "Say hello to Penny"}
      onPress={onPress || (() => smile(true))}
      onLongPress={onLongPress}
      style={{ width: size, height: size * 0.82, alignSelf: "center" }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          transform: [
            {
              translateY: lift.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -4],
              }),
            },
            { rotate: mood === "curious" ? "-6deg" : "0deg" },
          ],
        }}
      >
        <Svg width={size} height={size * 0.82} viewBox="0 0 200 164">
          <G
            stroke="#281918"
            strokeWidth={3.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <Path
              fill="#fffaf0"
              d="M24 63 Q25 19 40 9 Q49 2 73 31 Q100 22 127 31 Q152 2 161 10 Q175 20 177 64 C215 114 166 143 100 143 C34 143 -14 114 24 63Z"
            />
            <Path
              fill="#ff9b9d"
              stroke="none"
              d="M37 47Q39 29 45 22L61 36Z M163 47Q161 29 155 22L139 36Z"
            />
            <Ellipse
              cx="100"
              cy="104"
              rx="79"
              ry="29"
              fill="#ffefd9"
              opacity=".55"
              stroke="none"
            />
            {[0, 1].map((i) => (
              <G
                key={i}
                transform={i ? "translate(200 0) scale(-1 1)" : undefined}
              >
                <Ellipse
                  cx="47"
                  cy="94"
                  rx="16"
                  ry="10"
                  fill="#ffb7ae"
                  stroke="none"
                />
                <Path d="M18 85l15 4 M19 103l14 -5" />
                {sleeping ? (
                  <Path d="M54 80q9 -14 19 0" fill="none" strokeWidth={6} />
                ) : (
                  <G>
                    <Ellipse
                      cx="64"
                      cy="76"
                      rx={worry ? 8 : 11}
                      ry="12"
                      fill="#201618"
                    />
                    <Circle cx="60" cy="72" r="4" fill="white" stroke="none" />
                    {worry && <Path d="M53 60l12 -5" />}
                  </G>
                )}
                <Ellipse cx="46" cy="131" rx="23" ry="17" fill="#fffaf0" />
              </G>
            ))}
            <Path
              d={
                worry
                  ? "M92 100q8 -9 16 0"
                  : "M89 90Q101 95 111 90Q100 122 89 90Z"
              }
              fill={worry ? "none" : "#ff8a8d"}
            />
            <Path d="M89 84q4 8 11 0q7 8 11 0" fill="none" />
            <Circle cx="100" cy="141" r="18" fill="#ffc733" />
            <Path d="M96 150v-18h6a6 6 0 0 1 0 12h-6" fill="none" />
            {look === "Glasses" && (
              <G fill="none">
                <Circle cx="64" cy="76" r="21" />
                <Circle cx="136" cy="76" r="21" />
                <Path d="M85 75Q100 68 115 75" />
              </G>
            )}
            {look === "Crown" && (
              <Path
                d="M79 33L72 10L90 20L100 4L110 20L128 10L121 33Z"
                fill="#ffd24a"
              />
            )}
            {look === "Bow" && (
              <Path
                d="M129 29q-19 -24 -21 0t21 1q25 23 23 -2t-23 1"
                fill="#ff729c"
              />
            )}
          </G>
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

export function Habitat({ db, dark, hour, children }) {
  const forest = db.habitat === "Firefly woods",
    blossom = db.habitat === "Cherry grove";
  const beach = db.habitat === "Coast",
    mountains = db.habitat === "Alpine",
    night = dark || hour >= 20 || hour < 6;
  const count = Math.min(8, db.journal?.length || 0);
  const id = "h" + useId().replace(/[^a-z0-9]/gi, "");
  return (
    <View
      style={{
        width: "100%",
        alignItems: "center",
        overflow: "hidden",
        borderRadius: 26,
      }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 160"
          preserveAspectRatio="xMidYMax slice"
        >
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop
                stopColor={
                  night && db.night === "Aurora"
                    ? "#173E3B"
                    : night
                      ? "#484578"
                      : skies[db.sky]?.[0] || "#abcef5"
                }
              />
              <Stop
                offset="1"
                stopColor={
                  night && db.night === "Aurora"
                    ? "#74BDB3"
                    : night
                      ? "#b695c4"
                      : skies[db.sky]?.[2] || "#fff1dc"
                }
              />
            </LinearGradient>
          </Defs>
          <Path fill={"url(#" + id + ")"} d="M0 0H360V160H0Z" />
          {night ? (
            <Path fill="#ffefcc" d="M300 18a21 21 0 1 0 20 31q-29 5-20-31" />
          ) : (
            <Circle cx="299" cy="47" r="22" fill="#fff1c6" />
          )}
          <Path
            d="M0 60Q28 34 46 52Q55 12 82 46Q103 38 118 60Z"
            fill="#fff"
            opacity=".44"
          />
          {night &&
            [32, 125, 202, 243, 336, 78, 263].map((x, i) => (
              <Path
                key={x}
                d={star}
                fill="#fff"
                transform={`translate(${x} ${14 + ((i * 13) % 67)}) scale(.34)`}
              />
            ))}
          <Path
            fill={night ? "#666396" : "#95b9ce"}
            d={
              mountains
                ? "M0 100L72 22L176 124L260 48L360 124V160H0Z"
                : beach
                  ? "M0 98H360V160H0Z"
                  : "M0 82Q78 63 180 117Q321 51 360 89V160H0Z"
            }
          />
          {mountains && (
            <Path d="M44 52L72 22L109 58L82 49L68 60L60 46Z" fill="white" />
          )}
          <Path
            fill={beach ? "#ffdbb2" : night ? "#42486d" : "#88b6aa"}
            d="M0 117Q61 95 182 136Q315 90 360 111V160H0Z"
          />
          <Path
            fill={beach ? "#fff0ce" : night ? "#36395f" : "#aed6be"}
            d="M0 142Q159 115 360 146V160H0Z"
          />
          {(forest || blossom) &&
            [12, 58, 302, 347].map((x, i) => (
              <G
                key={x}
                transform={"translate(" + x + " " + (i % 2 ? 15 : 0) + ")"}
              >
                <Path d="M-4 135L0 51L6 135Z" fill="#594967" />
                {blossom ? (
                  <>
                    <Circle cy="58" r="39" fill="#F2AABF" />
                    <Circle cx="12" cy="48" r="27" fill="#FFD5DB" />
                  </>
                ) : (
                  <Path
                    d="M0 16L-32 80H-19L-42 109H42L19 80H32Z"
                    fill={night ? "#28445C" : "#43867A"}
                  />
                )}
                {[0, 1, 2, 3, 4, 5].map((j) => (
                  <Circle
                    key={j}
                    cx={Math.cos(j * 7) * 25}
                    cy={56 + j * 10}
                    r={2 + (j % 2)}
                    fill={forest ? "#FFED98" : "#FFF0F5"}
                  />
                ))}
              </G>
            ))}
          {Array.from({ length: count }, (_, i) => (
            <G
              key={i}
              transform={`translate(${i % 2 === 0 ? 47 + i * 10 : 321 - i * 10} ${142 - i * 2})`}
            >
              <Path d="M0 8V-8" stroke="#508b79" strokeWidth="3" />
              <Circle cy="-9" r="6" fill={i % 2 ? "#ffe2e8" : "white"} />
              <Circle cy="-9" r="2.6" fill="#ffb354" />
            </G>
          ))}
        </Svg>
      </View>
      {children}
    </View>
  );
}
