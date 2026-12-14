import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { T, gray } from "./ui";
export function Surface({ children, style }) {
  return (
    <LinearGradient
      colors={["#155542", "#0C392D", "#214B32"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0.65 }}
      style={[
        { borderRadius: 24, padding: 18, overflow: "hidden", gap: 12 },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: -116,
          bottom: -129,
          width: 290,
          height: 290,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {[288, 254, 220, 186].map((d) => (
          <View
            key={d}
            style={{
              position: "absolute",
              width: d,
              height: d,
              borderRadius: d / 2,
              borderWidth: 1,
              borderColor: "#efcc7826",
            }}
          />
        ))}
      </View>
      {children}
    </LinearGradient>
  );
}
export function Caption({ children, color = gray }) {
  return (
    <T b size={11} c={color} style={{ letterSpacing: 1.25 }}>
      {children}
    </T>
  );
}
