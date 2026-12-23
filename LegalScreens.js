import { palette } from "./ui";
import React from "react";
import { View } from "react-native";
import { Btn, Shell, T, useApp } from "./ui";
import { documents, effective } from "./legal";

export function LegalLinks() {
  const { go } = useApp();
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-evenly",
      }}
    >
      {Object.entries(documents).map(([key, doc]) => (
        <Btn
          key={key}
          label={doc.title}
          onPress={() => go("Legal", { document: key })}
          style={{
            minHeight: 46,
            justifyContent: "center",
            paddingHorizontal: 6,
          }}
        >
          <T b size={14} style={{ textDecorationLine: "underline" }}>
            {doc.title}
          </T>
        </Btn>
      ))}
    </View>
  );
}

export function Legal() {
  const { p } = useApp();
  const privacy = p.document === "privacy";
  const doc = privacy ? documents.privacy : documents.terms;
  return (
    <Shell setup title={doc.title}>
      <View
        style={{
          backgroundColor: privacy ? palette.tones[2] : palette.tones[0],
          padding: 18,
          borderRadius: 22,
          gap: 8,
        }}
      >
        <T b size={18} c="#171519">
          PENNY · Effective {effective}
        </T>
        <T c="#171519">{doc.summary}</T>
      </View>
      {doc.sections.map(([title, body]) => (
        <View key={title} style={{ gap: 6, paddingVertical: 6 }}>
          <T accessibilityRole="header" b size={20}>
            {title}
          </T>
          <T selectable>{body}</T>
        </View>
      ))}
    </Shell>
  );
}
