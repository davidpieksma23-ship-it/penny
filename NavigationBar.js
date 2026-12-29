import React from "react";
import { View, Pressable, Text } from "react-native";
import {
  House,
  ChartNoAxesColumn,
  Plus,
  Target,
  LayoutGrid,
} from "lucide-react-native";
export function NavigationBar({
  palette,
  active,
  switchTab,
  addRef,
  budgetRef,
  moreRef,
  quick,
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        borderTopWidth: 1,
        borderTopColor: palette.id === "original" ? "black" : palette.chart,
        backgroundColor: palette.canvas,
        marginHorizontal: 16,
        paddingVertical: 2,
        ...(palette.dark
          ? {
              backgroundColor: "#2b1e19",
              borderTopWidth: 0,
              borderRadius: 22,
              marginVertical: 6,
              paddingHorizontal: 5,
            }
          : {}),
      }}
    >
      {[House, ChartNoAxesColumn, Plus, Target, LayoutGrid].map((Icon, i) => {
        const name = ["Home", "Budget", "Entry", "Goals", "Directory"][i];
        return (
          <Pressable
            ref={
              i === 2
                ? addRef
                : i === 1
                  ? budgetRef
                  : i === 4
                    ? moreRef
                    : undefined
            }
            accessibilityLabel={
              i === 2 ? "Add transaction" : i === 4 ? "More" : name
            }
            accessibilityRole="button"
            accessibilityState={{
              selected: name === active || (active === "Settings" && i === 4),
            }}
            key={name}
            onLongPress={i === 2 ? quick : undefined}
            onPress={() => switchTab(name)}
            style={{
              flex: 1,
              minHeight: 60,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                padding: 6,
                paddingHorizontal: i === 2 ? 6 : 15,
                borderRadius: 24,
                ...(palette.dark
                  ? {
                      borderRadius: 13,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                    }
                  : {}),
                backgroundColor:
                  i === 2 && !palette.dark
                    ? palette.accent
                    : active === name || (active === "Settings" && i === 4)
                      ? palette.selected
                      : "transparent",
              }}
            >
              <Icon
                size={22}
                color={
                  palette.id === "original"
                    ? i === 2
                      ? "white"
                      : "black"
                    : (i === 2 && !palette.dark) ||
                        name === active ||
                        (active === "Settings" && i === 4)
                      ? palette.ink
                      : palette.heading
                }
              />
            </View>
            {!palette.dark && (
              <Text
                style={{
                  fontFamily: "Body",
                  fontSize: 12,
                  color:
                    palette.id === "original" ? "#211911" : palette.heading,
                  textAlign: "center",
                }}
              >
                {["Home", "Budget", "Add", "Goals", "More"][i]}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
