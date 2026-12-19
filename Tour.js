import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Pressable,
  ScrollView,
  StyleSheet,
  BackHandler,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import Svg, { Path } from "react-native-svg";
import { T } from "./ui";
import { Penny } from "./Penny";
import { tourSteps, spotlight } from "./tourSteps";

const cream = "#fff5e7",
  orange = "#ff893d";
export function Tour({ targets, scroll, finish }) {
  const [index, step] = useState(0),
    [size, resize] = useState({}),
    [hole, mark] = useState(null);
  const root = useRef(),
    focused = useIsFocused(),
    safe = useSafeAreaInsets();
  const [name, title, body] = tourSteps[index];
  const fixed = name === "add" || name === "budget";
  const { width: w, height: h } = size;
  useEffect(() => {
    if (!focused) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (index) step(index - 1);
      else finish();
      return true;
    });
    return () => back.remove();
  }, [focused, index, finish]);
  useEffect(() => {
    if (!w || !h || !focused) return;
    let live = true,
      timer;
    mark(null);
    if (!fixed) scroll.current?.scrollTo({ y: 0, animated: false });
    function measure(attempt) {
      if (!live) return;
      const retry = () => {
        if (live && attempt < 6)
          timer = setTimeout(() => measure(attempt + 1), 90);
      };
      const target = targets[name].current;
      if (!target || !root.current) return retry();
      root.current.measureInWindow((left, top) => {
        if (!live) return;
        target.measureInWindow((x, y, width, height) => {
          if (!live) return;
          if (!width || !height) return retry();
          const local = y - top;
          if (
            !fixed &&
            attempt === 0 &&
            local + height > h - safe.bottom - 75
          ) {
            scroll.current?.scrollTo({
              y: Math.max(0, local - safe.top - 80),
              animated: false,
            });
            return retry();
          }
          const rect = spotlight(
            { x: x - left, y: local, w: width, h: height },
            w,
            h,
          );
          if (!rect) return retry();
          mark(rect);
        });
      });
    }
    timer = setTimeout(() => measure(0), 160);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name, fixed, w, h, focused, scroll, targets, safe.top, safe.bottom]);
  const above = hole?.above;
  const anchor = hole && (hole.x + hole.right) / 2;
  const last = index === tourSteps.length - 1;
  return (
    <View
      ref={root}
      collapsable={false}
      accessibilityViewIsModal
      style={StyleSheet.absoluteFill}
      onLayout={(e) => resize(e.nativeEvent.layout)}
    >
      {hole ? (
        <Svg
          width={w}
          height={h}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Path
            fill="#120e20"
            fillOpacity={0.9}
            fillRule="evenodd"
            d={`M0 0H${w}V${h}H0Z M${hole.x + 12} ${hole.y}H${hole.right - 12}q12 0 12 12V${hole.bottom - 12}q0 12 -12 12H${hole.x + 12}q-12 0 -12 -12V${hole.y + 12}q0 -12 12 -12Z`}
          />
          <Path
            transform={`translate(${anchor} ${above ? hole.y - 5 : hole.bottom + 5}) scale(${anchor > w / 2 ? -1 : 1} ${above ? -1 : 1})`}
            d="M25 48 C-2 42 9 19 20 28 C29 37 1 39 1 2 M-6 13 L1 2 L11 10"
            fill="none"
            stroke={orange}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: "#171224ed" }]}
        />
      )}
      <ScrollView
        key={name}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: above || !hole ? safe.top + 6 : hole.bottom + 53,
          bottom: above ? h - hole.y + 53 : safe.bottom + 6,
        }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: above ? "flex-end" : hole ? "flex-start" : "center",
          alignItems: "center",
          paddingHorizontal: 20,
          gap: h < 680 ? 5 : 10,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 390,
            gap: h < 680 ? 5 : 10,
            alignItems: "center",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
            <Penny size={h < 680 ? 38 : 52} still mood="happy" />
            <T
              c={cream}
              b
              size={23}
              style={{ flexShrink: 1, textAlign: "center" }}
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
            >
              {title}
            </T>
          </View>
          <T c={cream} size={h < 680 ? 16 : 17} style={{ textAlign: "center" }}>
            {body}
          </T>
          <T c="#ffd395" size={14}>
            {index + 1} of {tourSteps.length}
          </T>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {index > 0 && (
              <Pressable
                accessibilityRole="button"
                style={styles.link}
                onPress={() => step(index - 1)}
              >
                <T b c={cream}>
                  Back
                </T>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => (last ? finish() : step(index + 1))}
              style={{
                minHeight: 48,
                justifyContent: "center",
                backgroundColor: orange,
                borderRadius: 16,
                paddingHorizontal: w < 360 ? 19 : 27,
              }}
            >
              <T b size={18}>
                {last ? "Got it!" : "Next"}
              </T>
            </Pressable>
            {!last && (
              <Pressable
                accessibilityRole="button"
                style={styles.link}
                accessibilityLabel="Skip tour"
                onPress={finish}
              >
                <T c={cream}>Skip tour</T>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 10 },
});
