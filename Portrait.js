import React, { useState } from "react";
import * as Picker from "expo-image-picker";
import { Shell, Avatar, Action, T, Link, useApp } from "./ui";
import { session } from "./storage";
import { request } from "./cloud";

export function Portrait() {
  const { db, save, go } = useApp();
  const [message, say] = useState(""),
    [busy, wait] = useState(false);
  async function pick() {
    wait(true);
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.45,
        base64: true,
      });
      if (result.canceled) return;
      const base64 = result.assets[0].base64;
      if (!base64?.startsWith("/9j/") || base64.length > 699970)
        return say("Choose a smaller JPEG or crop it closer.");
      save({ photo: "data:image/jpeg;base64," + base64 });
      say("Photo saved in this budget.");
    } catch {
      say("Couldn’t open this photo. Try another image.");
    } finally {
      wait(false);
    }
  }
  async function upload() {
    wait(true);
    try {
      const auth = JSON.parse(await session.get());
      if (!auth?.token) return say("Sign in to upload a profile photo.");
      await request(auth.base, "portrait", { photo: db.photo }, auth.token);
      say("Private photo uploaded.");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Shell title="Profile photo" setup>
      <Avatar size={112} />
      <T>
        Choose a square photo for your budget. Your backups will include it.
      </T>
      <Action title="Choose photo" disabled={busy} press={pick} />
      {!!db.photo && (
        <>
          <T>Upload a private copy to ImageKit through your Penny account.</T>
          <Action light title="Upload photo" disabled={busy} press={upload} />
          <Link
            title="Remove from budget"
            press={() => {
              save({ photo: null });
              say("Removed from this budget.");
            }}
          />
        </>
      )}
      {!!message && <T>{message}</T>}
      {message.startsWith("Sign in") && (
        <Link title="Sign in" press={() => go("Auth")} />
      )}
    </Shell>
  );
}
