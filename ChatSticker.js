import React, { useEffect, useRef } from "react";
import { Animated, View, Text } from "react-native";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
import { colors } from "./Paper";
import { ink, white, useMotionOff } from "./ui";

const moods = {
  stop: ["🛑", 1, "Firm no"],
  pause: ["✋", 0, "Pause"],
  win: ["🎉", 0, "Celebrating"],
  love: ["💕", 1, "Sending love"],
  care: ["🫶", 4, "Here for you"],
  plan: ["🎯", 2, "Planning"],
  check: ["👍", 2, "Within forecast"],
  thinking: ["💭", 4, "Thinking"],
  curious: ["💡", 4, "Curious"],
};

export function ChatSticker({ mood, fresh }) {
  const reduce = useMotionOff();
  const progress = useRef(new Animated.Value(1)).current;
  const strict = mood === "stop",
    happy = ["win", "love", "check"].includes(mood),
    worried = ["care", "pause"].includes(mood);
  const [emoji, color, label] = Object.prototype.hasOwnProperty.call(
    moods,
    mood,
  )
    ? moods[mood]
    : moods.curious;
  useEffect(() => {
    if (!fresh || reduce) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const motion = Animated.timing(progress, {
      toValue: 1,
      duration: strict ? 480 : 650,
      useNativeDriver: true,
    });
    motion.start();
    return () => motion.stop();
  }, [fresh, mood, reduce, progress]);
  const tween = (outputRange) =>
    progress.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange });
  return (
    <View
      style={{ width: 48, height: 54 }}
      accessible
      accessibilityLabel={label}
    >
      <Animated.View
        style={{
          transform: [
            { translateX: tween(strict ? [0, -4, 4, -2, 0] : [0, 0, 0, 0, 0]) },
            { translateY: tween(happy ? [1, -7, 0, -4, 0] : [2, 0, 0, 0, 0]) },
            {
              rotate: tween(
                strict
                  ? ["0deg", "-8deg", "8deg", "-4deg", "0deg"]
                  : ["-9deg", "7deg", "-3deg", "2deg", "0deg"],
              ),
            },
          ],
        }}
      >
        <Svg width={48} height={48} viewBox="0 0 64 64">
          <Path
            fill={colors[color]}
            d="M6 8 Q17 1 53 5 Q63 7 61 24 L60 50 Q59 61 41 60 L14 60 Q1 58 3 39 L3 19 Q3 11 6 8Z"
          />
          <G
            stroke={ink}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={white}
          >
            <Path d="M10 26 Q7 11 13 10 Q17 9 25 17 Q32 15 39 17 Q48 8 52 11 Q55 14 54 26 C64 40 53 53 32 53 C10 53 1 40 10 26Z" />
            <Path
              fill={colors[1]}
              stroke="none"
              d="M13 23 L14 14 L21 20Z M43 20 L50 14 L51 23Z"
            />
            <Ellipse
              cx="17"
              cy="37"
              rx="5"
              ry="3"
              fill={colors[1]}
              stroke="none"
            />
            <Ellipse
              cx="47"
              cy="37"
              rx="5"
              ry="3"
              fill={colors[1]}
              stroke="none"
            />
            {happy ? (
              <Path fill="none" d="M16 32 Q20 24 24 32 M40 32 Q44 24 48 32" />
            ) : (
              <>
                <Circle
                  cx={mood === "thinking" ? 23 : 21}
                  cy="32"
                  r={strict ? 2 : 3}
                  fill={ink}
                />
                <Circle
                  cx={mood === "thinking" ? 45 : 43}
                  cy="32"
                  r={strict ? 2 : 3}
                  fill={ink}
                />
                {strict && <Path d="M15 23 L26 28 M38 28 L49 23" />}
                {worried && <Path d="M16 26 L24 22 M40 22 L48 26" />}
              </>
            )}
            <Path d="M30 34 L34 34 L32 36Z" fill={ink} />
            <Path
              fill="none"
              d={
                strict
                  ? "M28 41 L36 41"
                  : worried
                    ? "M28 41 Q32 36 36 41"
                    : "M25 38 Q29 43 32 37 Q36 43 39 38"
              }
            />
            <Path d="M12 37 L5 35 M12 41 L5 43 M52 37 L59 35 M52 41 L59 43" />
            <Circle cx="32" cy="53" r="7" fill={colors[0]} />
            <Path
              d="M30 56 V50 H33 C37 50 37 54 30 54"
              strokeWidth="1.8"
              fill="none"
            />
          </G>
        </Svg>
      </Animated.View>
      {mood !== "curious" && (
        <Animated.View
          style={{
            position: "absolute",
            right: -4,
            bottom: 0,
            transform: [{ scale: tween([0.25, 1.25, 0.95, 1.1, 1]) }],
          }}
        >
          <Text accessible={false} style={{ fontSize: 19 }}>
            {emoji}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

export function Thinking() {
  const still = useMotionOff();
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.timing(beat, {
        toValue: 1,
        duration: 1050,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [still, beat]);
  return (
    <View
      accessible
      accessibilityLabel="Penny is thinking"
      style={{ flexDirection: "row", height: 18, alignItems: "center", gap: 5 }}
    >
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          style={{
            backgroundColor: ink,
            borderRadius: 4,
            width: 7,
            height: 7,
            transform: [
              {
                translateY: still
                  ? 0
                  : beat.interpolate({
                      inputRange: [
                        0,
                        0.15 + i * 0.18,
                        0.3 + i * 0.18,
                        0.45 + i * 0.18,
                        1,
                      ],
                      outputRange: [0, 0, -5, 0, 0],
                    }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}
