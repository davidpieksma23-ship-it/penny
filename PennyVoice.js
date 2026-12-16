import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as Speech from "expo-speech";

// The greeting is a recording. Device TTS handles arbitrary, private replies.
export function usePennyVoice(enabled, locale, notify) {
  const player = useAudioPlayer(require("./assets/penny-greeting.mp3"));
  const status = useAudioPlayerStatus(player);
  const active = useRef(false),
    pending = useRef(enabled),
    generation = useRef(0);
  const stop = useCallback(() => {
    generation.current++;
    pending.current = false;
    try {
      player.pause();
    } catch {}
    return Speech.stop().catch(() => {});
  }, [player]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      const sub = AppState.addEventListener("change", (state) => {
        active.current = state === "active";
        if (!active.current) stop();
      });
      return () => {
        active.current = false;
        sub.remove();
        stop();
      };
    }, [stop]),
  );
  const greet = useCallback(async () => {
    const stopped = stop(),
      id = generation.current;
    try {
      await stopped;
      if (!active.current || id !== generation.current) return;
      await player.seekTo(0);
      if (active.current && id === generation.current) player.play();
    } catch {
      if (active.current) notify("Couldn’t play Penny’s greeting.");
    }
  }, [stop, player, notify]);
  useEffect(() => {
    if (pending.current && status.isLoaded && active.current) greet();
  }, [status.isLoaded, greet]);
  async function speak(text) {
    const stopped = stop(),
      id = generation.current;
    await stopped;
    if (!active.current || id !== generation.current) return;
    Speech.speak(text, {
      language: locale || "en-US",
      onError: () => notify("Spoken replies unavailable."),
    });
  }
  return { greet, stop, speak, playing: status.playing };
}
