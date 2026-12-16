import React, { useState, useEffect } from "react";
import { Platform } from "react-native";
import {
  ExpoSpeechRecognitionModule as speech,
  useSpeechRecognitionEvent as useSpeech,
} from "expo-speech-recognition";
import * as picker from "expo-image-picker";
import { extractTextFromImage } from "expo-text-extractor";
import { receipt } from "./receipt";
import { parseEntry } from "./projections";
import { Action, T, gray } from "./ui";
export function Capture({ apply }) {
  const [status, say] = useState(
      "Check the merchant, category and total before saving. Speech may use your device’s online service.",
    ),
    [active, toggle] = useState(false);
  useEffect(() => () => speech.abort(), []);
  useSpeech("end", () => toggle(false));
  useSpeech("error", () =>
    say("Voice unavailable. Check speech permissions or type the entry."),
  );
  useSpeech("result", (e) => {
    if (!e.isFinal) return;
    const line = e.results[0]?.transcript || "";
    const d = parseEntry(line.replace(/[.!]$/, ""));
    if (d) apply(d);
    say(
      d
        ? "Review the draft."
        : "Heard “" + line + "”. Try “Spent 25 on lunch”.",
    );
  });
  async function listen() {
    try {
      if (active) return speech.stop();
      if (!(await speech.requestPermissionsAsync()).granted)
        return say(
          "Speech and microphone access are required for voice entry.",
        );
      speech.start({ lang: "en-US", interimResults: false });
      toggle(true);
      say("Listening… Try “Spent 25 on lunch”.");
    } catch {
      say("Speech recognition unavailable.");
      toggle(false);
    }
  }
  async function scan(camera) {
    try {
      if (camera && !(await picker.requestCameraPermissionsAsync()).granted)
        return say("Allow camera access or select a photo.");
      const result = await (
        camera ? picker.launchCameraAsync : picker.launchImageLibraryAsync
      )({ mediaTypes: ["images"] });
      if (result.canceled) return;
      say("Reading receipt…");
      const uri = result.assets[0].uri;
      const draft = receipt(
        await extractTextFromImage(
          Platform.OS === "android"
            ? decodeURIComponent(uri.replace(/^file:\/\//, ""))
            : uri,
        ),
      );
      apply(draft);
      say(
        draft.amount
          ? "Check the scanned total before saving."
          : "No clear total found. Enter the amount manually.",
      );
    } catch {
      say("Could not read this photo. Try another or enter the details.");
    }
  }
  return (
    <>
      <Action
        title={active ? "Stop listening" : "Voice entry"}
        press={listen}
      />
      <Action title="Scan receipt" press={() => scan(true)} />
      <Action title="Choose receipt photo" press={() => scan(false)} />
      <T c={gray}>{status}</T>
    </>
  );
}
