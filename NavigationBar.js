import React from "react";
import { View, Pressable, Text } from "react-native";
import {
  House,
  ChartNoAxesColumn,
  Plus,
  Target,
  UserRound,
} from "lucide-react-native";
export function NavigationBar({ go, reset, addRef, budgetRef }) {
  return (
    <View
      style={{
        flexDirection: "row",
        borderTopWidth: 1,
        marginHorizontal: 16,
        paddingVertical: 2,
      }}
    >
      {[House, ChartNoAxesColumn, Plus, Target, UserRound].map((Icon, i) => {
        const name = ["Home", "Budget", "Entry", "Goals", "Settings"][i];
        return (
          <Pressable
            ref={i === 2 ? addRef : i === 1 ? budgetRef : undefined}
            accessibilityLabel={i === 2 ? "Add transaction" : name}
            accessibilityRole="button"
            key={name}
            onPress={() => (i === 2 ? go(name) : reset(name))}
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
                borderRadius: 24,
                backgroundColor: i === 2 ? "#ff711f" : "transparent",
              }}
            >
              <Icon size={22} color={i === 2 ? "white" : "black"} />
            </View>
            <Text
              style={{
                fontFamily: "Body",
                fontSize: 12,
                color: "#211911",
                textAlign: "center",
              }}
            >
              {["Home", "Budget", "Add", "Goals", "Profile"][i]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
