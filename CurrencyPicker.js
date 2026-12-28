import React, { useState } from "react";
import { View, TextInput, FlatList, Keyboard } from "react-native";
import { Check, Search, X, ChevronRight } from "lucide-react-native";
import { T, Btn, s, ink, gray, line, palette } from "./ui";
import { findCurrencies } from "./currencies";
export function CurrencyPicker({ selected, pick, settings }) {
  const [query, type] = useState("");
  const rows = findCurrencies(query, selected);
  return (
    <View style={{ flexShrink: 1, gap: 12 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 14,
          borderRadius: 18,
          borderWidth: 1.5,
          borderColor: ink,
          backgroundColor: palette.paper,
        }}
      >
        <Search size={21} color={ink} />
        <TextInput
          accessibilityLabel="Search currencies"
          value={query}
          onChangeText={type}
          style={[s.input, { minHeight: 52, flex: 1 }]}
          placeholder="Name, code or country"
          placeholderTextColor={gray}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {!!query && (
          <Btn
            label="Clear search"
            onPress={() => type("")}
            style={{ paddingVertical: 12, paddingHorizontal: 6 }}
          >
            <X color={ink} size={19} />
          </Btn>
        )}
      </View>
      {settings && (
        <T size={14}>Changing currency keeps your amounts unchanged.</T>
      )}
      <View style={s.split}>
        <T b>{query.trim() ? "Search results" : "World currencies"}</T>
        <T size={14} c={gray}>
          {rows.length} {rows.length === 1 ? "currency" : "currencies"}
        </T>
      </View>
      <FlatList
        key={query}
        data={rows}
        keyExtractor={(row) => row.code}
        keyboardShouldPersistTaps="handled"
        style={{ flexShrink: 1 }}
        initialNumToRender={10}
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: palette.tones[3],
              padding: 18,
              borderRadius: 18,
              gap: 6,
            }}
          >
            <T b>No currency found</T>
            <T>Try Kenya, KES or shilling.</T>
          </View>
        }
        renderItem={({ item, index }) => {
          const active = item.index === selected;
          return (
            <Btn
              label={item.code + ", " + item.name}
              selected={active}
              onPress={() => {
                Keyboard.dismiss();
                pick(item.index);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 10,
                paddingVertical: 12,
                borderRadius: active ? 18 : 0,
                backgroundColor: active ? palette.tones[0] : "transparent",
                borderBottomWidth: active ? 0 : 1,
                borderColor: line,
              }}
            >
              <View
                style={{
                  backgroundColor: active
                    ? palette.paper
                    : palette.tones[1 + (index % 4)],
                  width: 62,
                  minHeight: 40,
                  borderRadius: 13,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T b size={16}>
                  {item.code}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T b size={17}>
                  {item.name}
                </T>
                {active && <T size={14}>Selected</T>}
              </View>
              {active ? (
                <Check color={ink} size={22} />
              ) : (
                <ChevronRight size={18} color={gray} />
              )}
            </Btn>
          );
        }}
      />
    </View>
  );
}
