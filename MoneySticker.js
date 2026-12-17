import React from "react";
import { Image } from "react-native";
import Animated, { ZoomInRotate } from "react-native-reanimated";
import { useMotionOff } from "./ui";

const art = {
  audit: [require("./assets/reactions/audit.png"), "Audit"],
  cart: [require("./assets/reactions/cart.png"), "Shopping cart"],
  deal: [require("./assets/reactions/deal.png"), "Handshake"],
  empty: [require("./assets/reactions/empty.png"), "Empty balance"],
  fall: [require("./assets/reactions/fall.png"), "Falling balance"],
  fly: [require("./assets/reactions/fly.png"), "Don’t let money fly away"],
  goal: [require("./assets/reactions/goal.png"), "Financial goals"],
  grow: [require("./assets/reactions/grow.png"), "Let your money grow"],
  ideas: [require("./assets/reactions/ideas.png"), "Financial advice"],
  invest: [require("./assets/reactions/invest.png"), "Time to invest"],
  manage: [require("./assets/reactions/manage.png"), "Manage your money"],
  report: [require("./assets/reactions/report.png"), "Report"],
  rise: [require("./assets/reactions/rise.png"), "Rising balance"],
};

export function MoneySticker({ name, fresh }) {
  const still = useMotionOff();
  if (
    typeof name !== "string" ||
    !Object.prototype.hasOwnProperty.call(art, name)
  )
    return null;
  const [source, label] = art[name];
  const ratio = name === "audit" ? 0.43 : name === "deal" ? 0.64 : 1;
  return (
    <Animated.View
      entering={fresh && !still ? ZoomInRotate.duration(320) : undefined}
      style={{ marginLeft: 56, alignSelf: "flex-start", marginTop: -4 }}
    >
      <Image
        source={source}
        accessibilityLabel={label + " sticker"}
        resizeMode="cover"
        style={{ width: 110, height: 110 * ratio }}
      />
    </Animated.View>
  );
}
