import React, { useState, useEffect } from "react";
import { Platform, NativeModules, Linking } from "react-native";
import { Panel } from "./Panels";
import { H, T, Action, Link, Field, useApp } from "./ui";
import { session, get } from "./storage";
import { request } from "./cloud";
import { sameSync } from "./recovery";
import { whatsappURL } from "./replayLogic";

export function WhatsAppChat() {
  const { db, demo } = useApp();
  const [state, set] = useState(null),
    [phone, change] = useState(db.whatsappPhone || ""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function open(number, message) {
    const url = whatsappURL("+" + number, message);
    if (!url) return warn("Penny’s chat number is unavailable.");
    try {
      if (Platform.OS === "android")
        await NativeModules.PennyMessages.whatsappDraft(url);
      else await Linking.openURL(url);
    } catch {
      warn("Couldn’t open WhatsApp. Check that it’s installed.");
    }
  }
  async function run(action) {
    wait(true);
    warn("");
    try {
      const a = JSON.parse(await session.get());
      if (demo || !a?.token || !a.base)
        throw Error("Sign in to Penny Cloud to link a chat.");
      if (action === "pair") {
        const sync = await get("sync");
        if (!sync || sync.paused || !sameSync(sync, a))
          throw Error("Enable sync for this account before linking.");
        if (!whatsappURL(phone, ""))
          throw Error("Use + and your full WhatsApp number.");
      }
      const result = await request(
        a.base,
        "whatsapp",
        {
          action,
          phone: action === "pair" ? phone.replace(/[^0-9]/g, "") : undefined,
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        a.token,
      );
      if ((await session.get()) !== JSON.stringify(a)) return;
      set(result);
      if (result.code) await open(result.number, result.code);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run("status");
  }, []);
  return (
    <Panel tone={4}>
      <H size={21}>Chat with Penny on WhatsApp</H>
      {state?.enabled === false ? (
        <T>
          Penny’s WhatsApp Business number isn’t connected yet. Direct logging
          will be available once the service is connected.
        </T>
      ) : (
        <>
          <T>
            Send a command to save it straight to your cloud budget. Your phone
            catches up on the next sync. Anyone who can send from your WhatsApp
            can use this link.
          </T>
          {state?.linked ? (
            <>
              <T b>Linked · Send STOP to disconnect</T>
              <Action
                title="Open Penny chat"
                press={() => open(state.number, "HELP")}
              />
              <Link title="Disconnect WhatsApp" press={() => run("unlink")} />
            </>
          ) : state?.enabled ? (
            <>
              <Field
                label="Your WhatsApp number"
                placeholder="+254…"
                keyboardType="phone-pad"
                value={phone}
                set={change}
              />
              <T>
                Send the prepared link code from your own WhatsApp within 10
                minutes. Never forward it. Access expires after 90 days.
              </T>
              <Action
                title={
                  state.code ? "Create a new link code" : "Link my WhatsApp"
                }
                disabled={busy}
                press={() => run("pair")}
              />
              {state.code && (
                <Link title="Check connection" press={() => run("status")} />
              )}
            </>
          ) : null}
        </>
      )}
      <T b>Example messages</T>
      <T>
        Spend 350 at Market for {db.names[1] || db.names[0]} from{" "}
        {db.accounts[0]}
      </T>
      <T>Income 2000 from Client to {db.accounts[0]}</T>
      <T>
        Send SAFE for your daily guide or LIST for account and category names.
        Use keyboard dictation for spoken entries.
      </T>
      {busy && <T>Checking Penny Cloud…</T>}
      {!!error && (
        <>
          <T>{error}</T>
          <Link title="Try again" press={() => run("status")} />
        </>
      )}
    </Panel>
  );
}
