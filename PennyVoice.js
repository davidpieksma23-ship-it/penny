import { useCallback, useEffect, useRef } from "react";
import { File, Paths } from "expo-file-system";
import { AppState, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as Speech from "expo-speech";


export function usePennyVoice(enabled, locale, notify, synthesize) {
  const reply = useAudioPlayer(null);
  const replyStatus = useAudioPlayerStatus(reply);
  const temp = useRef(null);
  function clean() {
    try { temp.current?.delete(); } catch {}
    temp.current = null;
  }
  useEffect(() => {
    if (replyStatus.didJustFinish) clean();
  }, [replyStatus.didJustFinish]);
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
    try { reply.pause(); } catch {}
    clean();
    return Speech.stop().catch(() => {});
  }, [player, reply]);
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
    if (synthesize) {
      try {
        const audio = await synthesize(text);
        if (!active.current || id !== generation.current) return;
        if (!audio) throw Error("Missing audio");
        if (Platform.OS === "web") {
          reply.replace({ uri: "data:audio/mpeg;base64," + audio });
        } else {
          const file = new File(Paths.cache, "penny-" + Date.now() + ".mp3");
          temp.current = file;
          file.write(audio, { encoding: "base64" });
          reply.replace({ uri: file.uri });
        }
        reply.play();
        return;
      } catch {
        if (!active.current || id !== generation.current) return;
        clean();
        notify("ElevenLabs unavailable. Using your phone voice.");
      }
    }
    Speech.speak(text, {
      language: locale || "en-US",
      onError: () => notify("Spoken replies unavailable."),
    });
  }
  return { greet, stop, speak, playing: status.playing };
}
