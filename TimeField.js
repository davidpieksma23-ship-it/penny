import React, { useState, useRef, memo } from "react";
import { View, ScrollView, Pressable, Platform } from "react-native";
import { Clock3 } from "lucide-react-native";
import { pad } from "./data";
import {
  T,
  Sheet,
  Field,
  Action,
  Link,
  palette,
  gray,
  ink,
  useMotionOff,
} from "./ui";

const step = 44;
const Marks = memo(function Marks({ count, pick }) {
  return Array.from({ length: count }, (_, i) => (
    <Pressable
      key={i}
      accessibilityRole="button"
      accessibilityLabel={i + (count === 24 ? " hours" : " minutes")}
      onPress={() => pick(i)}
      style={{
        width: step,
        height: 72,
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        ...(Platform.OS === "web" ? { scrollSnapAlign: "center" } : {}),
      }}
    >
      <T b size={17}>
        {pad(i)}
      </T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {[0, 1, 2, 3, 4].map((j) => (
          <View
            key={j}
            style={{
              width: 2,
              borderRadius: 2,
              height: j === 2 ? 20 : 8,
              backgroundColor: j === 2 ? ink : gray,
              opacity: j === 2 ? 1 : 0.35,
            }}
          />
        ))}
      </View>
    </Pressable>
  ));
});
function Ruler({ label, count, value, set }) {
  const ref = useRef(null),
    current = useRef(value),
    reduce = useMotionOff();
  const [width, measure] = useState(0);
  const pick = React.useCallback(
    (i) => ref.current?.scrollTo({ x: i * step, animated: !reduce }),
    [reduce],
  );
  return (
    <View style={{ gap: 5 }}>
      <T b size={15}>
        {label}
      </T>
      <View
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
        style={{
          backgroundColor: palette.paper,
          borderRadius: 18,
          overflow: "hidden",
          height: 72,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            alignSelf: "center",
            width: step,
            height: 72,
            borderRadius: 14,
            backgroundColor: palette.tones[0],
          }}
        />
        {!!width && (
          <ScrollView
            horizontal
            ref={ref}
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={step}
            bounces={false}
            scrollEventThrottle={16}
            style={
              Platform.OS === "web"
                ? { scrollSnapType: "x mandatory" }
                : undefined
            }
            contentContainerStyle={{ paddingHorizontal: (width - step) / 2 }}
            onContentSizeChange={() =>
              ref.current?.scrollTo({
                x: current.current * step,
                animated: false,
              })
            }
            onScroll={(e) => {
              const i = Math.max(
                0,
                Math.min(
                  count - 1,
                  Math.round(e.nativeEvent.contentOffset.x / step),
                ),
              );
              if (current.current !== i) {
                current.current = i;
                set(i);
              }
            }}
          >
            <Marks count={count} pick={pick} />
          </ScrollView>
        )}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            alignSelf: "center",
            bottom: 7,
            height: 28,
            width: 4,
            borderRadius: 3,
            backgroundColor: palette.accent,
          }}
        />
      </View>
    </View>
  );
}
export function TimeField({ label, value, set, optional }) {
  const [draft, edit] = useState(null);
  const close = () => edit(null);
  const time = draft?.map(pad).join(":");
  return (
    <>
      <Field
        label={label}
        icon={Clock3}
        value={value || "Choose time"}
        press={() => {
          const now = new Date();
          edit(
            value
              ? value.split(":").map(Number)
              : [now.getHours(), now.getMinutes()],
          );
        }}
      />
      {draft && (
        <Sheet title={label} close={close}>
          <View
            style={{
              alignItems: "center",
              paddingVertical: 10,
              backgroundColor: palette.tones[2],
              borderRadius: 22,
            }}
          >
            <T b size={36}>
              {time}
            </T>
            <T size={14}>Local time · 24-hour clock</T>
          </View>
          {["Hours", "Minutes"].map((name, index) => (
            <Ruler
              key={name}
              label={name}
              count={index ? 60 : 24}
              value={draft[index]}
              set={(n) =>
                edit((old) => old && old.map((v, i) => (index === i ? n : v)))
              }
            />
          ))}
          <Action
            title="Set time"
            press={() => {
              set(time);
              close();
            }}
          />
          {optional && value && (
            <Link
              title="Clear time"
              press={() => {
                set("");
                close();
              }}
            />
          )}
        </Sheet>
      )}
    </>
  );
}
