import React from "react";
import { View } from "react-native";
import { Check, Palette } from "lucide-react-native";
import { Btn, Row, Sheet, T, useApp, s } from "./ui";
import { themes } from "./palettes";

export function Appearance() {
  const { appearance, chooseTheme } = useApp();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Row
        icon={Palette}
        title="Appearance"
        value={appearance.name}
        press={() => setOpen(true)}
      />
      {open && (
        <Sheet title="Appearance" close={() => setOpen(false)}>
          <T size={15}>Tap to apply a theme on this device.</T>
          {themes.map((t) => {
            const selected = appearance === t;
            return (
              <Btn
                key={t.id}
                label={t.name}
                selected={selected}
                onPress={() => chooseTheme(t)}
                style={[
                  s.row,
                  {
                    backgroundColor: t.canvas,
                    borderColor: selected ? appearance.ink : "#0002",
                    borderWidth: 2,
                    borderRadius: 18,
                    padding: 8,
                    minHeight: 55,
                  },
                ]}
              >
                <View style={{ width: 56, gap: 4 }}>
                  <View
                    style={{
                      height: 17,
                      borderRadius: 6,
                      backgroundColor: t.tones[0],
                    }}
                  />
                  <View style={{ flexDirection: "row", gap: 3 }}>
                    {[t.accent, t.tones[2], t.tones[1]].map(
                      (backgroundColor, i) => (
                        <View
                          key={i}
                          style={{
                            flex: 1,
                            height: 12,
                            borderRadius: 4,
                            backgroundColor,
                          }}
                        />
                      ),
                    )}
                  </View>
                </View>
                <View style={s.fill}>
                  <T b c={t.heading}>
                    {t.name}
                  </T>
                  {t.id === "original" && (
                    <T size={14} c={t.heading}>
                      Default
                    </T>
                  )}
                </View>
                {selected && <Check color={t.heading} size={22} />}
              </Btn>
            );
          })}
        </Sheet>
      )}
    </>
  );
}
