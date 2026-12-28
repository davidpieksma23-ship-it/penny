import React, { useEffect, useRef, useState } from "react";
import { Keyboard, View, AppState } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import {
  ExpoSpeechRecognitionModule as speech,
  useSpeechRecognitionEvent as listen,
} from "expo-speech-recognition";
import { Mic, Check, X } from "lucide-react-native";
import { Btn, T, s, ink, palette, useApp, useMotionOff } from "./ui";

export function Dictate({ type, notify, busy, onListening }) {
  const { db } = useApp(),
    focused = useIsFocused(),
    reduce = useMotionOff();
  const session = useRef(null);
  const [phase, set] = useState(""),
    [seconds, time] = useState(0),
    [levels, draw] = useState([]);
  function finish(note = "") {
    const take = session.current;
    if (!take) return;
    session.current = null;
    clearTimeout(take.timer);
    const text = [...take.parts, take.partial].join(" ").trim();
    if (text) type(text);
    set("");
    onListening(false);
    notify(
      note ||
        (text
          ? "Review your question before sending."
          : "I didn’t catch that. Try again."),
    );
  }
  function cancel() {
    const take = session.current;
    if (!take) return;
    session.current = null;
    clearTimeout(take.timer);
    if (take.started) speech.abort();
    set("");
    onListening(false);
    notify("");
  }
  useEffect(() => {
    if (!focused) cancel();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background" && session.current?.started) cancel();
    });
    return () => sub.remove();
  }, [focused]);
  useEffect(
    () => () => {
      const take = session.current;
      session.current = null;
      clearTimeout(take?.timer);
      if (take?.started) speech.abort();
    },
    [],
  );
  useEffect(() => {
    if (phase !== "recording") return;
    const start = Date.now();
    const id = setInterval(
      () => time(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [phase]);
  listen("start", () => {
    if (session.current?.started && !session.current.timer) set("recording");
  });
  listen("volumechange", ({ value }) => {
    if (session.current && !reduce)
      draw((prev) => [...prev.slice(-23), Math.min(1, Math.max(0, value / 8))]);
  });
  listen("result", (e) => {
    const take = session.current,
      words = e.results?.[0]?.transcript;
    if (!take?.started || !words) return;
    if (e.isFinal) {
      take.parts.push(words);
      take.partial = "";
    } else take.partial = words;
  });
  listen("end", () => {
    if (session.current?.started) finish();
  });
  listen("error", (e) => {
    if (session.current?.started)
      finish(
        e.error === "not-allowed"
          ? "Microphone access is off."
          : "Recording interrupted. Check your draft before sending.",
      );
  });
  async function start() {
    if (session.current || busy) return;
    Keyboard.dismiss();
    notify("");
    const take = { parts: [], partial: "" };
    session.current = take;
    set("starting");
    onListening(true);
    time(0);
    draw([]);
    try {
      const permission = await speech.requestPermissionsAsync();
      if (session.current !== take) return;
      if (!permission.granted)
        return finish(
          "Microphone access is off. Allow it in device settings to dictate.",
        );
      take.started = true;
      speech.start({
        lang: db.locale || "en-US",
        continuous: true,
        interimResults: true,
        contextualStrings: [
          "rent",
          "income",
          "utilities",
          "M-PESA",
          "Ziidi",
          db.currency,
        ],
        volumeChangeEventOptions: { enabled: !reduce, intervalMillis: 90 },
      });
    } catch {
      if (session.current === take)
        finish("Speech recognition is unavailable. You can still type.");
    }
  }
  function accept() {
    const take = session.current;
    if (!take || take.timer) return;
    set("finishing");
    take.timer = setTimeout(() => {
      if (session.current === take) {
        finish();
        speech.abort();
      }
    }, 4500);
    try {
      speech.stop();
    } catch {
      finish();
      speech.abort();
    }
  }
  if (!phase)
    return (
      <Btn
        disabled={busy}
        label="Dictate question"
        style={[s.center, { height: 46, width: 42 }]}
        onPress={start}
      >
        <Mic color={ink} />
      </Btn>
    );
  const clock = [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
  return (
    <View style={[s.row, { flex: 1, gap: 8 }]}>
      <Btn label="Cancel recording" style={s.round} onPress={cancel}>
        <X color={ink} size={22} />
      </Btn>
      <View style={{ flex: 1 }}>
        {phase === "recording" ? (
          <View
            accessibilityLabel="Recording"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              height: 32,
            }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <View
                key={i}
                style={{
                  width: "2%",
                  height: 4 + 26 * (levels[i + levels.length - 24] || 0),
                  borderRadius: 6,
                  backgroundColor: ink,
                }}
              />
            ))}
          </View>
        ) : (
          <T size={14}>{phase === "starting" ? "Starting…" : "Finishing…"}</T>
        )}
      </View>
      <T b size={15}>
        {clock}
      </T>
      <Btn
        label="Finish recording"
        disabled={phase !== "recording"}
        style={[s.round, { backgroundColor: palette.accent }]}
        onPress={accept}
      >
        <Check color={ink} size={23} />
      </Btn>
    </View>
  );
}
