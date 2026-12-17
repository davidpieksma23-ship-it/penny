import React from "react";
import * as Lucide from "lucide-react-native";
import Animated, { ZoomInRotate } from "react-native-reanimated";
import { defaultIcons } from "./categories";
export const available = new Set(
  Object.keys(Lucide)
    .filter((name) => name.startsWith("Lucide") && name !== "LucideProvider")
    .map((name) => name.slice(6))
    .filter((name) => Object.prototype.hasOwnProperty.call(Lucide, name)),
);
export function CategoryArt({ name, still, ...props }) {
  const Icon = available.has(name) ? Lucide[name] : Lucide.Folder;
  return (
    <Animated.View
      key={name}
      entering={still ? undefined : ZoomInRotate.duration(320)}
    >
      <Icon {...props} />
    </Animated.View>
  );
}
export const fallbackIcon = (i) => defaultIcons[i] || "Folder";
