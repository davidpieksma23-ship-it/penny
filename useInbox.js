import { useEffect, useState } from "react";
import { NativeModules, AppState, DeviceEventEmitter } from "react-native";
import { useApp } from "./ui";
const bridge = NativeModules.PennyMessages;
export function useInbox(opened) {
  const { demo } = useApp(),
    [state, set] = useState({ queue: [] });
  useEffect(() => {
    if (!bridge || demo) {
      set({ queue: [] });
      return;
    }
    let live = true;
    const refresh = async () => {
      if (AppState.currentState === "background") return;
      try {
        const s = await bridge.status();
        if (live) set({ ...s, ready: true, queue: JSON.parse(s.queue) });
      } catch {}
    };
    refresh();
    const instant = DeviceEventEmitter.addListener("PennyTransaction", refresh);
    const event = AppState.addEventListener("change", refresh),
      timer = setInterval(refresh, opened ? 1000 : 5000);
    return () => {
      live = false;
      instant.remove();
      event.remove();
      clearInterval(timer);
    };
  }, [demo, opened]);
  return state;
}
