import React, { useEffect, useRef, useState } from "react";
import {
  ExpoSpeechRecognitionModule as speech,
  useSpeechRecognitionEvent as listen,
} from "expo-speech-recognition";
import { Mic, Square } from "lucide-react-native";
import { Btn, s, ink, T, useApp } from "./ui";
import { Alert } from "react-native";
export function Dictate({ beforeStart, type, notify, busy, onListening }) {
  const [active, set] = useState(false),
    alive = useRef(true),
    { db } = useApp();
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      try {
        speech.abort();
      } catch {}
    };
  }, []);
  listen("end", () => { set(false); onListening(false); });
  listen("error", () => {
    set(false);
    onListening(false);
    notify("Voice input unavailable. Type your question instead.");
  });
  listen("result", (e) => {
    if (e.isFinal && e.results?.[0]?.transcript) {
      type(e.results[0].transcript);
      notify("Review your question before sending.");
    }
  });
  async function start() {
    await beforeStart?.();
    try {
      if (!(await speech.requestPermissionsAsync()).granted)
        return notify("Microphone access is off. You can type instead.");
      if (!alive.current) return;
      speech.start({ lang: db.locale || "en-US", continuous: true, interimResults: false });
      set(true);
      onListening(true);
      notify("Listening…");
    } catch {
      set(false);
      notify("Couldn’t start speech recognition. Try typing.");
    }
  }
  const Icon = active ? Square : Mic;
  return (
    <Btn
      disabled={busy}
      label={active ? "Stop listening" : "Dictate question"}
      style={[s.center, { height: 46, width: 42 }]}
      onPress={() => {
        if (active) {
          speech.stop();
          notify("Review your question before sending.");
          return;
        }
        Alert.alert(
          "Speak to Penny",
          "Your device may use an online speech service. Review the transcript before sending.",
          [{ text: "Cancel" }, { text: "Listen", onPress: start }],
        );
      }}
    >
      <Icon color={ink} />
    </Btn>
  );
}
