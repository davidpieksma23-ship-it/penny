import React from "react";
import { View } from "react-native";
import { T, H, Btn, s, useApp } from "./ui";
import { Print } from "./Paper";
import { ChevronRight } from "lucide-react-native";
const tones = ["#ffeba1", "#ffd4e1", "#ccecff", "#e9d8ff", "#d6f3df"];
export function Panel({ tone = 0, children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: tones[tone % tones.length],
          borderRadius: 22,
          padding: 15,
          gap: 9,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Banner({ title, hint, art, tone }) {
  const { db } = useApp();
  return (
    <Panel tone={tone} style={s.row}>
      <View style={[s.fill, { gap: 5 }]}>
        <H size={23}>{title}</H>
        {!!hint && <T size={15}>{hint}</T>}
      </View>
      {art && db.showPenny !== false && <Print id={art} max={75} />}
    </Panel>
  );
}
export function Tiles({ items }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {items.map(([title, hint, press, Icon], i) => (
        <Btn
          key={title}
          label={hint ? title + ". " + hint : title}
          outer={{ flexGrow: 1, flexBasis: "46%" }}
          style={{ flexGrow: 1 }}
          onPress={press}
        >
          <Panel tone={i} style={{ flexGrow: 1 }}>
            {Icon && <Icon size={25} />}
            <View style={s.split}>
              <T b size={17} style={s.fill}>
                {title}
              </T>
              <ChevronRight size={18} />
            </View>
            {!!hint && <T size={14}>{hint}</T>}
          </Panel>
        </Btn>
      ))}
    </View>
  );
}
