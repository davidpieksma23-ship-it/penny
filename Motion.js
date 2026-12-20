import React from "react";
import Animated, {
  FadeInDown,
  ZoomIn,
  FadeInRight,
} from "react-native-reanimated";
import { useMotionOff } from "./ui";

export function Arrive({ children, delay = 0, kind, style, skip = false }) {
  const reduced = useMotionOff();
  const preset =
    kind === "pop" ? ZoomIn : kind === "slide" ? FadeInRight : FadeInDown;
  return (
    <Animated.View
      style={style}
      entering={
        skip || reduced
          ? undefined
          : preset.delay(delay).springify().mass(0.7).stiffness(175).damping(19)
      }
    >
      {children}
    </Animated.View>
  );
}
