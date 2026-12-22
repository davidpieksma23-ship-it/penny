import React, { useState } from "react";
import { View, Switch, Platform, Linking } from "react-native";
import { T, Link, s, useApp, gray } from "./ui";
import { permit, testAlert } from "./reminder";
export function BillAlerts() {
  const { db, save, billStatus, demo, refreshAlerts } = useApp();
  const [message, say] = useState("");
  if (demo || Platform.OS === "web")
    return <T c={gray}>Phone reminders are available in your mobile budget.</T>;
  return (
    <View style={s.stack}>
      <View style={s.split}>
        <T b style={s.fill}>
          Phone alerts for bills
        </T>
        <Switch
          accessibilityLabel="Phone alerts for bills"
          trackColor={{ true: "#a6ded4" }}
          thumbColor={db.remind ? "#00877f" : undefined}
          value={!!db.remind}
          onValueChange={async (on) => {
            try {
              if (on && !(await permit()))
                return say("Allow notifications in phone settings.");
              save({ remind: on });
              say(on ? "" : "Phone alerts off.");
            } catch {
              say("Check notification permissions.");
            }
          }}
        />
      </View>
      <T size={14} c={gray}>
        One day before and on the due date. Past times are skipped.
      </T>
      {db.remind && (
        <T accessibilityLiveRegion="polite" size={14}>
          {billStatus || "Checking schedule…"}
        </T>
      )}
      {!!message && <T accessibilityLiveRegion="polite">{message}</T>}
      <View style={[s.split, { flexWrap: "wrap" }]}>
        <Link
          title="Send test"
          press={async () => {
            try {
              await testAlert();
              refreshAlerts();
              say("Test sent. Check your notifications.");
            } catch {
              say("Couldn’t send a test. Check phone settings.");
            }
          }}
        />
        <Link
          title="Phone settings"
          press={() =>
            Linking.openSettings().catch(() =>
              say("Open Settings → Apps → Penny."),
            )
          }
        />
      </View>
    </View>
  );
}
