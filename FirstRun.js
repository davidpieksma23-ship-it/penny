import React, { useState } from "react";
import { View, TextInput, Platform } from "react-native";
import {
  ArrowLeft,
  Check,
  Mail,
  KeyRound,
  LockKeyhole,
} from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { Btn, H, T, s, ink, white, useLayoutScale, useApp } from "./ui";
import { Penny } from "./Penny";
import { Arch, pink, mango, teal, black } from "./Scenes";

const sea = "#00766b";
export function MainButton({
  title,
  press,
  disabled,
  auth = false,
  light = false,
}) {
  return (
    <Btn
      label={title}
      disabled={disabled}
      onPress={press}
      style={[
        s.pill,
        {
          borderRadius: 32,
          backgroundColor: light ? white : auth ? sea : pink,
          borderWidth: light ? 1.5 : 0,
          borderColor: ink,
        },
      ]}
    >
      <T
        b
        size={17}
        c={light ? ink : auth ? "white" : black}
        style={{ textAlign: "center", flexShrink: 1 }}
      >
        {title}
      </T>
    </Btn>
  );
}
export function TextButton({ title, press, disabled = false }) {
  return (
    <Btn
      label={title}
      disabled={disabled}
      onPress={press}
      style={[s.center, { minHeight: 44, paddingHorizontal: 6 }]}
    >
      <T
        b
        size={15}
        style={{ textAlign: "center", textDecorationLine: "underline" }}
      >
        {title}
      </T>
    </Btn>
  );
}
export function Skyline({ welcome = false, back, symbol, success = false }) {
  const { compact } = useLayoutScale(),
    { db } = useApp();
  const height = welcome
    ? compact
      ? 224
      : 286
    : symbol
      ? 136
      : compact
        ? 130
        : 168;
  const size = welcome
    ? compact
      ? 116
      : 146
    : symbol
      ? 0
      : compact
        ? 89
        : 110;
  const top = height - size * 0.82 - 16;
  return (
    <View style={{ backgroundColor: pink, height, overflow: "hidden" }}>
      {welcome && (
        <H
          display
          size={compact ? 32 : 38}
          c="white"
          style={{ textAlign: "center", marginTop: compact ? 25 : 40 }}
        >
          Meet Penny
        </H>
      )}
      {!symbol && (
        <>
          <Arch top={height - 84} height={180} color={mango} />
          <Arch top={height - 57} height={130} color={teal} />
        </>
      )}
      <Arch
        top={symbol ? 32 : height - 31}
        height={symbol ? 140 : 61}
        color={white}
      />
      {symbol ? (
        <View
          style={{
            position: "absolute",
            alignSelf: "center",
            top: 49,
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: "#e8dbff",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {symbol === "mail" ? (
            <Mail color={black} fill={mango} size={50} />
          ) : symbol === "reset" ? (
            <KeyRound size={44} color={black} fill={mango} />
          ) : (
            <LockKeyhole color={black} fill={mango} size={44} />
          )}
        </View>
      ) : (
        <View style={{ position: "absolute", left: 0, right: 0, top }}>
          <Penny
            size={size}
            mood="happy"
            celebrate={success}
            still={db.still}
          />
        </View>
      )}
      {back && (
        <View style={{ position: "absolute", top: 6, left: 10 }}>
          <Btn
            label="Back"
            onPress={back}
            style={[s.center, { height: 46, width: 46 }]}
          >
            <ArrowLeft size={23} color={black} />
          </Btn>
        </View>
      )}
    </View>
  );
}
export function Step({ n }) {
  return (
    <View
      accessible
      accessibilityLabel={"Step " + n + " of 3"}
      style={[s.row, s.center, { gap: 6, marginBottom: 4 }]}
    >
      {[1, 2, 3].map((k) => (
        <View
          key={k}
          style={{
            height: 6,
            width: 48,
            borderRadius: 6,
            backgroundColor: k <= n ? teal : "#bdb8b466",
          }}
        />
      ))}
    </View>
  );
}
export function NextStep({ title, press, skip }) {
  return (
    <View>
      <MainButton title={title} press={press} />
      {skip && <TextButton title="Skip" press={skip} />}
      <View
        pointerEvents="none"
        style={{
          height: 18,
          marginHorizontal: -18,
          marginBottom: -8,
          marginTop: 6,
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 18"
          preserveAspectRatio="none"
        >
          <Path d="M0 1 Q70 1 220 18H0Z" fill={mango} />
          <Path fill={teal} d="M80 18 Q250 -9 360 9V18Z" />
        </Svg>
      </View>
    </View>
  );
}
export function Choice({ title, Icon, active, press, priority }) {
  const accent = priority ? "#7052b1" : sea;
  const { dark } = useApp();
  return (
    <Btn
      label={title}
      selected={active}
      onPress={press}
      style={[
        s.row,
        {
          paddingHorizontal: 16,
          paddingVertical: 10,
          minHeight: 54,
          borderRadius: 16,
          borderWidth: active ? 2 : 1,
          borderColor: active ? accent : ink,
          backgroundColor: active
            ? dark
              ? "#214339"
              : priority
                ? "#e7dbff"
                : "#e2f3e9"
            : white,
        },
      ]}
    >
      <Icon size={23} color={ink} />
      <T b size={17} style={s.fill}>
        {title}
      </T>
      {active && (
        <View
          style={[
            s.center,
            {
              backgroundColor: accent,
              width: 24,
              height: 24,
              borderRadius: 12,
            },
          ]}
        >
          <Check size={16} color="white" strokeWidth={3} />
        </View>
      )}
    </Btn>
  );
}
export function CodeBoxes({ value, set }) {
  const [focused, focus] = useState(false);
  return (
    <View style={{ position: "relative", height: 56 }}>
      <View
        pointerEvents="none"
        style={[s.row, { gap: 6 }]}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <View
            key={i}
            style={[
              s.center,
              s.fill,
              {
                height: 54,
                borderWidth: focused && i === Math.min(5, value.length) ? 2 : 1,
                borderColor:
                  focused && i === Math.min(5, value.length) ? teal : ink,
                borderRadius: 12,
              },
            ]}
          >
            <T b size={23}>
              {value[i] || ""}
            </T>
          </View>
        ))}
      </View>
      <TextInput
        accessibilityLabel="Email code"
        value={value}
        onChangeText={(v) => set(v.replace(/\D/g, "").slice(0, 6))}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        keyboardType="number-pad"
        autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
        caretHidden
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: 54,
          opacity: 0.02,
          color: "transparent",
          fontSize: 20,
        }}
      />
    </View>
  );
}
