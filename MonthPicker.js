import React, { useState } from "react";
import { View, TextInput, Keyboard } from "react-native";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Check,
} from "lucide-react-native";
import { Btn, H, T, ink, palette, s } from "./ui";
import { pad, monthName } from "./data";

const yearText = (y) => String(y).padStart(4, "0");
export function MonthPicker({ selected, now, pick }) {
  const [year, setYear] = useState(Number(selected.slice(0, 4)));
  const [years, browse] = useState(false),
    [input, type] = useState("");
  const [first, page] = useState(1);
  const jump = (y) => {
    Keyboard.dismiss();
    type("");
    setYear(y);
    browse(false);
  };
  const valid = /^\d{1,4}$/.test(input) && +input > 0;
  function arrow(direction) {
    const target = years ? first + direction * 12 : year + direction;
    const Icon = direction < 0 ? ChevronLeft : ChevronRight;
    const disabled = years
      ? direction < 0
        ? first === 1
        : first + 11 === 9999
      : target < 1 || target > 9999;
    return (
      <Btn
        disabled={disabled}
        label={
          years
            ? direction < 0
              ? "Earlier years"
              : "Later years"
            : direction < 0
              ? "Previous year"
              : "Next year"
        }
        onPress={() =>
          years ? page(Math.max(1, Math.min(9988, target))) : setYear(target)
        }
        style={[s.center, { minHeight: 50, minWidth: 55, gap: 1 }]}
      >
        <Icon size={20} color={ink} />
        {!years && !disabled && <T size={13}>{yearText(target)}</T>}
      </Btn>
    );
  }
  return (
    <>
      <View
        style={[
          s.split,
          { borderRadius: 21, backgroundColor: palette.tones[0], padding: 6 },
        ]}
      >
        {arrow(-1)}
        <Btn
          label={years ? "Back to months" : "Choose year"}
          expanded={years}
          outer={s.fill}
          style={[s.row, { justifyContent: "center", minHeight: 48, gap: 5 }]}
          onPress={() => {
            if (years) return jump(year);
            page(Math.max(1, Math.min(9988, year - 4)));
            browse(true);
          }}
        >
          {!years && <CalendarDays color={ink} size={21} />}
          <H size={years ? 18 : 25} style={{ flexShrink: 1 }}>
            {years
              ? yearText(first) + " – " + yearText(first + 11)
              : yearText(year)}
          </H>
          <ChevronDown color={ink} size={17} />
        </Btn>
        {arrow(1)}
      </View>
      {years && (
        <View
          style={[
            s.row,
            {
              paddingLeft: 14,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: ink,
            },
          ]}
        >
          <TextInput
            accessibilityLabel="Jump to year"
            placeholder="Enter year"
            placeholderTextColor={ink}
            keyboardType="number-pad"
            returnKeyType="go"
            maxLength={4}
            value={input}
            onChangeText={type}
            onSubmitEditing={() => valid && jump(+input)}
            style={[s.input, { flex: 1, minHeight: 48 }]}
          />
          <Btn
            label="Go to year"
            disabled={!valid}
            onPress={() => jump(+input)}
            style={[
              s.row,
              {
                backgroundColor: palette.accent,
                paddingHorizontal: 14,
                minHeight: 44,
                borderRadius: 14,
              },
            ]}
          >
            <T b>Go</T>
            <CornerDownLeft color={ink} size={17} />
          </Btn>
        </View>
      )}
      {Array.from({ length: 4 }, (_, r) => (
        <View style={s.row} key={r}>
          {Array.from({ length: 3 }, (_, c) => {
            const index = r * 3 + c;
            const value = years
              ? yearText(first + index)
              : yearText(year) + "-" + pad(index + 1);
            const active = years ? year === +value : selected === value;
            const current = years ? now.startsWith(value) : now === value;
            const label = years ? value : monthName(value);
            return (
              <Btn
                key={value}
                label={years ? label : label + " " + yearText(year)}
                selected={active}
                outer={s.fill}
                onPress={() => (years ? jump(+value) : pick(value))}
                style={[
                  s.center,
                  {
                    minHeight: 54,
                    borderRadius: 16,
                    borderWidth: 1.5,
                    borderColor: current && !active ? ink : "transparent",
                    backgroundColor: active
                      ? palette.accent
                      : current
                        ? palette.tones[2]
                        : palette.paper,
                  },
                ]}
              >
                <View style={[s.row, { gap: 3 }]}>
                  {active && <Check size={16} color={ink} />}
                  <T b size={17}>
                    {years ? label : label.slice(0, 3)}
                  </T>
                </View>
              </Btn>
            );
          })}
        </View>
      ))}
      <Btn
        label="This month"
        onPress={() => pick(now)}
        style={[
          s.split,
          {
            paddingHorizontal: 15,
            minHeight: 52,
            borderRadius: 16,
            backgroundColor: palette.tones[4],
          },
        ]}
      >
        <T b>This month</T>
        <T size={15}>{monthName(now, true)}</T>
      </Btn>
    </>
  );
}
