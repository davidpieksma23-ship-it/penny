import { useState, useEffect, useRef } from "react";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import { get, put, session } from "./storage";
import { request, isBudget } from "./cloud";
import { encode } from "./wallet";
import { direction } from "./syncLogic";
const digest = (db) =>
  Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(encode(db)),
  );
export async function enableSync(a, user) {
  await put("sync", {
    base: a.base,
    subject: a.clerk ? a.token : undefined,
    email: a.email,
    hash: await digest(user),
  });
}
export function useSync(user, active, apply) {
  const [status, report] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    if (!active || !user) return;
    let cancelled = false;
    async function run() {
      if (cancelled || busy.current || AppState.currentState !== "active")
        return;
      busy.current = true;
      try {
        const config = await get("sync");
        if (!config) return;
        const raw = await session.get();
        const a = JSON.parse(raw);
        if (
          !a ||
          config.subject !== (a.clerk ? a.token : undefined) ||
          config.email !== a.email ||
          config.base !== a.base
        )
          return;
        const api = (body) => request(a.base, "budget", body, a.token);
        const r = await api();
        if (!r.budget || !isBudget(r.budget)) throw Error();
        const local = await digest(user),
          remote = await digest(r.budget);
        if (cancelled || raw !== (await session.get()) || cancelled) return;
        const way = direction(config.hash, local, remote);
        if (way === "conflict")
          return report("Both copies changed. Resolve in Account & sync.");
        if (way === "upload") await api({ revision: r.revision, budget: user });
        if (way === "download") await apply(r.budget);
        if (!cancelled) {
          await put("sync", {
            ...config,
            hash: way === "download" ? remote : local,
          });
          report("Synced");
        }
      } catch (e) {
        if (!cancelled)
          report(
            e.status === 401
              ? "Sign in again to sync."
              : "Sync paused. Your local copy is safe. Retrying on Home.",
          );
      } finally {
        busy.current = false;
      }
    }
    const timer = setTimeout(run, 1600),
      poll = setInterval(run, 30000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(poll);
    };
  }, [active, user]);
  return status;
}
