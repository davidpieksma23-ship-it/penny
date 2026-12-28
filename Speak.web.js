import React from "react";
import { Mic } from "lucide-react-native";
import { Btn, ink } from "./ui";
export function Dictate({ beforeStart, type, notify, busy }) {
  return (
    <Btn
      label="Dictate question"
      disabled={busy}
      onPress={async () => {
        await beforeStart?.();
        const Voice =
          window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Voice)
          return notify("Voice recognition unavailable in this browser.");
        if (
          !window.confirm(
            "Your browser may use online speech recognition. Continue?",
          )
        )
          return;
        const recognition = new Voice();
        recognition.onresult = (e) =>
          type(e.results[e.resultIndex ?? 0][0].transcript);
        recognition.onerror = () => notify("Couldn’t hear you. Try typing.");
        recognition.start();
      }}
    >
      <Mic color={ink} />
    </Btn>
  );
}
