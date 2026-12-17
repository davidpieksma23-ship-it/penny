import React from "react";
import { View, Switch, StyleSheet } from "react-native";
import {
  Camera,
  ShieldCheck,
  Wallet,
  ArrowUpRight,
  ChevronRight,
  Upload,
  Download,
  Folder,
  CircleHelp,
  Trash2,
  Palette,
  Sticker,
  Volume2,
  Vibrate,
  EyeOff,
} from "lucide-react-native";
import { Avatar, Btn, H, T, ink, gray, s, useApp } from "./ui";
import Svg, { G, Path, Circle, Ellipse, Rect, Text } from "react-native-svg";
import { ReceiptCat } from "./ReceiptCat";
import { TextInput } from "react-native";
import { Shell, Notice, Action } from "./ui";

const yellow = "#ffe695",
  blue = "#a5dfff",
  purple = "#e3c3ff",
  pink = "#ffbaca",
  green = "#c8efb9",
  orange = "#ffc69b";
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    minHeight: 66,
  },
  tile: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  camera: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#fff6eb",
    borderRadius: 22,
    padding: 8,
    borderWidth: 1.5,
  },
});
const black = "#17100f";

export function SettingRow({
  title,
  icon: Icon,
  press,
  value,
  hint,
  color = blue,
  toggle,
}) {
  const content = (
    <>
      <View style={[styles.tile, { backgroundColor: color }]}>
        <Icon color={black} size={24} />
      </View>
      <View style={s.fill}>
        <T b size={18}>
          {title}
        </T>
        {!!hint && (
          <T size={14} c={gray}>
            {hint}
          </T>
        )}
      </View>
      {toggle ? (
        <Switch
          accessibilityLabel={title}
          value={!!value}
          onValueChange={toggle}
          trackColor={{ true: "#ff7722", false: "#cec8c1" }}
          thumbColor="white"
        />
      ) : (
        <>
          {!!value && <T c={gray}>{value}</T>}
          <ChevronRight color={ink} size={20} />
        </>
      )}
    </>
  );
  return toggle ? (
    <View style={styles.row}>{content}</View>
  ) : (
    <Btn label={title} style={styles.row} onPress={press}>
      {content}
    </Btn>
  );
}

function PhotoButton() {
  const { demo, go } = useApp();
  return (
    <Btn
      label="Change photo"
      style={{ alignItems: "center", gap: 10, paddingVertical: 12 }}
      onPress={demo ? undefined : () => go("Portrait")}
    >
      <View>
        <Avatar size={138} />
        {!demo && (
          <View style={styles.camera}>
            <Camera size={24} color={black} />
          </View>
        )}
      </View>
      {!demo && (
        <T b size={18}>
          Change photo
        </T>
      )}
    </Btn>
  );
}

export function EditProfile() {
  const { db, nav, save } = useApp();
  const [name, setName] = React.useState(db.name);
  const [nickname, setNickname] = React.useState(db.nickname || "");
  const [error, warn] = React.useState("");
  function submit() {
    if (!name.trim()) return warn("Enter your full name.");
    save({ name: name.trim(), nickname: nickname.trim() });
    nav.goBack();
  }
  return (
    <Shell title="Edit profile" setup>
      <PhotoButton />
      {[
        ["Full name", name, setName],
        ["Nickname", nickname, setNickname],
      ].map(([label, value, set]) => (
        <View key={label} style={{ gap: 6, paddingHorizontal: 6 }}>
          <T c={gray}>{label}</T>
          <TextInput
            accessibilityLabel={label}
            style={[
              s.input,
              {
                flex: 0,
                minHeight: 48,
                paddingHorizontal: 14,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: ink,
              },
            ]}
            maxLength={80}
            autoCapitalize="words"
            value={value}
            onChangeText={set}
          />
        </View>
      ))}
      {!!(nickname.trim() || name.trim()) && (
        <T c={gray} size={15} style={{ paddingHorizontal: 6 }}>
          Penny will call you {nickname.trim() || name.trim()}.
        </T>
      )}
      <Notice text={error} />
      <Action title="Save changes" press={submit} />
    </Shell>
  );
}
export function DataHelp({ onExport }) {
  const { go, demo } = useApp();

  return (
    <>
      <H size={19} c={gray}>
        Your data
      </H>
      <View>
        <SettingRow
          title="Import CSV"
          icon={Upload}
          color={green}
          press={() => go("ImportCSV")}
        />
        <SettingRow
          title="Export data"
          icon={Download}
          color={purple}
          press={onExport}
        />
        {!demo && (
          <SettingRow
            title="Restore budget"
            icon={Folder}
            color={yellow}
            press={() => go("Backup")}
          />
        )}
      </View>
      <View style={s.rule} />
      <H size={19} c={gray}>
        Support
      </H>
      <SettingRow
        title="Help"
        icon={CircleHelp}
        press={() => go("Directory")}
      />
      {!demo && (
        <>
          <View style={s.rule} />
          <SettingRow
            title="Delete account"
            icon={Trash2}
            color="#ffb6a5"
            press={() => go("Auth", { deletion: true })}
          />
        </>
      )}
    </>
  );
}
export function Personalisation() {
  const { db, save, go } = useApp();
  return (
    <Shell title="Personalisation" setup>
      <View
        style={{
          backgroundColor: pink,
          borderRadius: 22,
          overflow: "hidden",
          aspectRatio: 1.88,
          maxHeight: 210,
          width: "100%",
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 320 170"
          preserveAspectRatio="xMidYMax meet"
        >
          <G
            stroke={black}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#fffdf8"
          >
            <Path d="M48 175 Q22 170 25 143 Q26 126 36 134 Q34 155 58 150 M55 175 Q52 128 100 115 L159 104 Q170 121 168 175" />
            <Path fill="#ff6954" d="M90 127 Q157 153 183 95 L177 88 L87 115Z" />
            <Path d="M58 86 Q50 42 67 52 L93 62 Q116 44 134 46 Q150 3 159 19 L179 47 Q224 103 152 126 Q56 151 58 86Z" />
            <Path
              stroke="none"
              fill="#ff9f9b"
              d="M66 83 L66 60 L84 68Z M143 42 L154 25 L166 43Z"
            />
            <Path
              d="M88 101 q1 -9 10 -8 M148 79 q2 -9 10 -6 M120 95 q6 6 9 -5 q7 6 9 0 M125 85 l4 -1 -1 5Z M64 102 l-15 -4 M66 109 l-15 3 M184 62 l13 -7 M188 68 l12 -2 M105 36 l-5 -13 M89 42 l-9 -10 M76 49 l-12 -4"
              fill="none"
            />
            <G fill="#ffafaf" stroke="none">
              <Ellipse cx="89" cy="114" rx="10" ry="6" />
              <Ellipse cx="166" cy="84" rx="10" ry="6" />
            </G>
            <Circle cx="144" cy="141" r="13" fill={yellow} />
            <Path fill="#ffc48a" d="M177 142 L209 91 L216 95 L183 147Z" />
            <Path d="M165 139 Q192 109 197 123 Q202 132 169 150 M104 160 L106 174 M133 157 L134 174" />
            <G fill="#ffda23">
              <Path d="M207 94 Q195 80 232 67 Q232 93 215 96Z M255 33 L264 14 Q267 9 271 17 L279 33 L298 36 Q302 37 299 42 L285 56 L287 75 L266 66 L247 75 L249 54 L235 40 L236 36Z M291 87 L296 77 L301 87 L312 88 L304 96 L305 107 L296 102 L286 107 L288 96 L280 89Z" />
              <Rect
                x="223"
                y="133"
                width="60"
                height="52"
                rx="12"
                fill="#ffb6be"
              />
              <Path d="M222 135 Q222 120 252 120 Q282 120 282 135 Q281 146 269 139 Q264 167 255 140 Q245 153 240 141 Q215 151 222 135Z" />
            </G>
          </G>
          <Text
            x="144"
            y="147"
            textAnchor="middle"
            fontSize="16"
            fontWeight="bold"
          >
            P
          </Text>
        </Svg>
      </View>
      <View style={s.rule} />
      <View>
        <SettingRow
          title="Appearance & Penny"
          hint="Theme, colours and voice"
          icon={Palette}
          color={yellow}
          press={() => go("Preferences")}
        />
        <SettingRow
          title="Penny’s world"
          hint="Stickers and reactions"
          icon={Sticker}
          color={purple}
          press={() => go("Studio")}
        />
      </View>
      <View style={s.rule} />
      <H size={19} c={gray}>
        Interactions
      </H>
      <View>
        {[
          ["Speak replies", Volume2, "spoken", false, green],
          ["Haptic feedback", Vibrate, "haptics", true, orange],
          ["Reduce motion", EyeOff, "still", false, blue],
        ].map(([title, icon, key, initial, color]) => (
          <SettingRow
            key={key}
            {...{ title, icon, color }}
            value={db[key] ?? initial}
            toggle={(v) => save({ [key]: v })}
          />
        ))}
      </View>
    </Shell>
  );
}

export function ProfileHome() {
  const { db, go } = useApp();
  const show = (page) => go("Settings", { page });
  const tiles = [
    ["Account & privacy", ShieldCheck, "Backups and sync"],
    ["Budget", Wallet, db.frequency + " · " + db.currency],
    ["Personalisation", Palette, "Appearance and voice"],
    ["Data & help", CircleHelp, "Files and support"],
  ];
  return (
    <>
      <Btn
        label="Edit profile"
        onPress={() => show("Edit profile")}
        style={grid.header}
      >
        <Avatar size={56} />
        <View style={s.fill}>
          <H size={22} numberOfLines={2} c={black}>
            {db.name}
          </H>
          <T size={14} c={black} numberOfLines={1}>
            {db.email || "Local profile"}
          </T>
          <T b size={14} c={black} style={{ marginTop: 8 }}>
            Edit profile ›
          </T>
        </View>
        <ReceiptCat size={82} />
      </Btn>
      <SettingsGrid
        main
        items={tiles.map(([title, icon, value]) => [
          title,
          icon,
          () => show(title),
          value,
        ])}
      />
    </>
  );
}

const grid = StyleSheet.create({
  header: {
    backgroundColor: "#ffe79b",
    borderRadius: 22,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  container: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
  cell: { width: "50%", padding: 5 },
  tile: { flexGrow: 1, padding: 13, borderRadius: 20, gap: 6, minHeight: 104 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
});
export function SettingsGrid({ items, main = false }) {
  const colors = [
    "#b8e5ff",
    "#c9edbc",
    "#ffc7d7",
    "#e4ccff",
    "#ffd2ac",
    "#ffe79b",
  ];
  return (
    <View style={grid.container}>
      {items.map(([title, Icon, press, value], i) => (
        <Btn
          key={title}
          label={value ? title + ", " + value : title}
          onPress={press}
          outer={grid.cell}
          style={[
            grid.tile,
            { backgroundColor: colors[i % colors.length] },
            main && { minHeight: 135 },
          ]}
        >
          <View style={grid.top}>
            <Icon color={black} size={main ? 28 : 23} />
            <ArrowUpRight color={black} size={18} />
          </View>
          <T b size={main ? 17 : 16} c={black}>
            {title}
          </T>
          {!!value && (
            <T size={14} c={black}>
              {value}
            </T>
          )}
        </Btn>
      ))}
    </View>
  );
}
