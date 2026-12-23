import { Appearance } from "./Appearance";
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
  Vibrate,
  EyeOff,
} from "lucide-react-native";
import { Avatar, Btn, H, T, ink, gray, s, useApp } from "./ui";

import { ReceiptCat } from "./ReceiptCat";
import { TextInput } from "react-native";
import { Shell, Notice, Action } from "./ui";

const yellow = "#ffe695",
  blue = "#a5dfff",
  purple = "#e3c3ff",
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
      <SettingRow title="Help" icon={CircleHelp} press={() => go("Help")} />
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
export function ProfileHome() {
  const { db, go, appearance } = useApp();
  const show = (page) => go("Settings", { page });
  const tiles = [
    ["Account & privacy", ShieldCheck, "Backups and sync"],
    ["Budget settings", Wallet, db.frequency + " · " + db.currency],
    ["Preferences", Palette, "Penny and reminders"],
    ["Data & help", CircleHelp, "Files and support"],
  ];
  return (
    <>
      <Btn
        label="Edit profile"
        onPress={() => show("Edit profile")}
        style={[
          grid.header,
          appearance.id !== "original" && {
            backgroundColor: appearance.tones[0],
          },
        ]}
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
      <Appearance />
      <SettingsGrid
        main
        items={tiles.map(([title, icon, value]) => [
          title,
          icon,
          () =>
            title === "Preferences"
              ? go("Preferences")
              : show(title === "Budget settings" ? "Budget" : title),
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
  const { appearance } = useApp();
  const colors =
    appearance.id !== "original"
      ? appearance.tones
      : ["#b8e5ff", "#c9edbc", "#ffc7d7", "#e4ccff", "#ffd2ac", "#ffe79b"];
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
