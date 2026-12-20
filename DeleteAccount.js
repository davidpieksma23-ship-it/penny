import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { deletionLayout } from "./typeScale";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  Check,
  Cloud,
  Image as Photo,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react-native";
import { Shell, T, H, Notice, useApp, mint } from "./ui";

const red = "#be171c",
  ink = "#211911";
const s = StyleSheet.create({
  center: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  button: {
    borderRadius: 17,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  panel: {
    backgroundColor: "#fffcf7",
    borderColor: "#ebdece",
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    gap: 10,
  },
  shade: { flex: 1, backgroundColor: "#16100e80", justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: "94%",
  },
  tile: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
});
function Button({ children, press, disabled, color = ink, fill, plain }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      onPress={press}
      style={({ pressed }) => [
        s.button,
        {
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
          backgroundColor: fill,
          borderWidth: fill || plain ? 0 : 1.6,
          borderColor: color,
        },
      ]}
    >
      <T b c={color} size={18} style={s.center}>
        {children}
      </T>
    </Pressable>
  );
}
function Copies() {
  return (
    <View
      style={[
        s.row,
        { backgroundColor: "#d5eeff", borderRadius: 16, padding: 14 },
      ]}
    >
      <ShieldCheck color={ink} size={26} />
      <T size={15} style={{ flex: 1 }}>
        Google Drive backups and copies on other devices remain.
      </T>
    </View>
  );
}
export function AccountDeleted() {
  const { reset } = useApp();
  const { width, height, fontScale } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const { content, gap, artHeight, artWidth } = deletionLayout(
    width - safe.left - safe.right,
    height - safe.top - safe.bottom,
    fontScale,
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: mint }}>
      <View
        style={{
          flex: 1,
          width: content,
          maxWidth: "100%",
          alignSelf: "center",
        }}
      >
        <T b size={24} style={{ textAlign: "center", paddingVertical: 8 }}>
          PENNY
        </T>
        <ScrollView
          style={{ flex: 1, width: "100%" }}
          horizontal={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            gap,
            paddingVertical: gap,
          }}
          showsHorizontalScrollIndicator={false}
        >
          <Image
            resizeMode="contain"
            style={{ alignSelf: "center", width: artWidth, height: artHeight }}
            source={require("./assets/deleted.png")}
          />
          <H size={26} style={s.center}>
            Account deleted
          </H>
          <T size={16} style={s.center}>
            Your Penny account and linked data have been deleted.
          </T>
          <Copies />
        </ScrollView>
        <View style={{ paddingVertical: 8 }}>
          <Button fill="#ff7824" press={() => reset("Welcome")}>
            Back to welcome
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
export function DeleteAccount({
  email,
  passwordField,
  busy,
  error,
  submit,
  clearError,
}) {
  const { nav } = useApp(),
    { bottom } = useSafeAreaInsets(),
    { height } = useWindowDimensions();
  const [open, show] = useState(false),
    [checked, check] = useState(false);
  function cancel() {
    if (!busy) {
      show(false);
      check(false);
      clearError();
    }
  }
  return (
    <Shell setup title="Delete account">
      <Image
        source={require("./assets/delete-review.png")}
        resizeMode="contain"
        style={{ width: "100%", height: Math.min(175, height * 0.18) }}
      />
      <H style={s.center}>Before you delete</H>
      <View
        style={[
          s.row,
          { backgroundColor: "#ffe5d2", padding: 7, borderRadius: 30 },
        ]}
      >
        <View
          style={[s.tile, { backgroundColor: "#ffa465", borderRadius: 20 }]}
        >
          <T b>{email[0]?.toUpperCase()}</T>
        </View>
        <T style={{ flex: 1 }}>{email}</T>
      </View>
      <View style={s.panel}>
        <H size={20}>What gets deleted</H>
        {[
          [User, "Your Penny account", "#ffe6ae"],
          [Cloud, "Cloud budget and linked phone budget", "#d2f3cf"],
          [Photo, "Chats and photos", "#ebd9fa"],
        ].map(([Icon, label, bg]) => (
          <View key={label} style={s.row}>
            <View style={[s.tile, { backgroundColor: bg }]}>
              <Icon color={ink} size={22} />
            </View>
            <T style={{ flex: 1 }}>{label}</T>
          </View>
        ))}
      </View>
      <Copies />
      {passwordField}
      <View style={{ marginTop: "auto" }}>
        <Button color={red} press={() => show(true)}>
          Continue to deletion
        </Button>
        <Button plain press={() => nav.goBack()}>
          Keep my account
        </Button>
      </View>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={cancel}
      >
        <View style={s.shade}>
          <View style={[s.sheet, { backgroundColor: mint }]}>
            <ScrollView
              contentContainerStyle={{
                padding: 21,
                paddingBottom: bottom + 20,
                gap: 15,
              }}
            >
              <View
                style={{
                  alignSelf: "center",
                  width: 50,
                  height: 5,
                  borderRadius: 4,
                  backgroundColor: "#baaFA4",
                }}
              />
              <Pressable
                accessibilityLabel="Close"
                accessibilityRole="button"
                disabled={busy}
                onPress={cancel}
                style={{
                  position: "absolute",
                  right: 16,
                  top: 15,
                  padding: 10,
                }}
              >
                <X color={ink} />
              </Pressable>
              {busy ? (
                <Image
                  source={require("./assets/delete-review.png")}
                  resizeMode="contain"
                  style={{ width: "100%", height: 115 }}
                />
              ) : (
                <View
                  style={[
                    s.tile,
                    {
                      alignSelf: "center",
                      height: 74,
                      width: 74,
                      borderRadius: 38,
                      backgroundColor: "#ffd6cf",
                    },
                  ]}
                >
                  <Trash2 size={36} color={red} />
                </View>
              )}
              <H style={s.center}>
                {busy ? "Deleting account…" : "Delete permanently?"}
              </H>
              <T b style={s.center}>
                {email}
              </T>
              <T style={s.center}>This action can’t be undone.</T>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked, disabled: busy }}
                disabled={busy}
                onPress={() => check(!checked)}
                style={[s.row, { minHeight: 48 }]}
              >
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    borderWidth: 2,
                    borderColor: red,
                    backgroundColor: checked ? red : "transparent",
                  }}
                >
                  {checked && <Check color="white" size={22} />}
                </View>
                <T style={{ flex: 1 }}>I understand my data will be deleted.</T>
              </Pressable>
              <Notice text={error} />
              <Button
                color="white"
                fill={red}
                disabled={!checked || busy}
                press={() => {
                  check(false);
                  submit();
                }}
              >
                {busy ? "Deleting account…" : "Permanently delete account"}
              </Button>
              <Button disabled={busy} press={cancel}>
                Cancel
              </Button>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Shell>
  );
}
