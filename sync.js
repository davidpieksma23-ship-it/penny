import { useState, useEffect, useRef } from "react";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import { get, put, session } from "./storage";
import { request } from "./cloud";
import { encode } from "./wallet";
import { direction } from "./syncLogic";
import { checkedCopy, recoveryKey, sameSync } from "./recovery";

export const digest = (db) =>
  Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(encode(db)),
  );
const configFor = (a, hash) => ({
  base: a.base,
  subject: a.clerk ? a.token : undefined,
  email: a.email,
  hash,
});
export async function enableSync(a, user) {
  await put("budgetOwner", recoveryKey(a));
  await put("sync", configFor(a, user ? await digest(user) : null));
}
export async function belongsToAccount(a) {
  const owner = await get("budgetOwner");
  if (owner) return owner === recoveryKey(a);
  const last = await get("lastLogin");
  return (
    !last ||
    (last.email.toLowerCase() === a.email.toLowerCase() &&
      !!last.clerk === !!a.clerk)
  );
}
export async function syncOnce(a, user, apply, current) {
  const config = await get("sync");
  if (config && (!sameSync(config, a) || config.paused))
    return "Automatic backup paused.";
  if (!(await belongsToAccount(a)))
    return "Sign in again to check the account for this budget.";
  const api = (body) => request(a.base, "budget", body, a.token);
  const remote = checkedCopy(await api());
  const localHash = await digest(user),
    remoteHash = remote.budget ? await digest(remote.budget) : null;
  const way =
    !remote.budget && !config?.hash
      ? "upload"
      : direction(config?.hash, localHash, remoteHash);
  if (!(await current())) return;
  const lock = remote.budget?.guardLock;
  if (way === "clean" && lock?.cloud && remote.serverTime >= lock.end) {
    const { patch } = await request(
      a.base,
      "guard",
      { op: "expiry", id: lock.id, revision: remote.revision },
      a.token,
    );
    if (await current()) await apply({ ...user, ...patch });
    return "Monthly commitment completed.";
  }
  if (way === "conflict")
    return "Copies differ. Review them in Account & sync.";
  if (way === "upload") {
    const saved = await api({ revision: remote.revision, budget: user });
    if (saved.revision !== remote.revision + 1)
      throw Error("Backup not confirmed");
  }
  if (way === "upload" && !remote.budget && (await current())) {
    const confirmed = checkedCopy(await api());
    if (!confirmed.budget || (await digest(confirmed.budget)) !== localHash)
      throw Error("Initial backup not confirmed");
  }
  if (way === "download") await apply(remote.budget);
  // If a newer edit arrived during upload, retain the revision we just saved
  // as its baseline. Never resurrect a signed-out or disabled session.
  if (
    JSON.stringify(config) === JSON.stringify(await get("sync")) &&
    (await current(true))
  ) {
    if (!config) await put("budgetOwner", recoveryKey(a));
    await put(
      "sync",
      configFor(a, way === "download" ? remoteHash : localHash),
    );
  }
  return "Backed up to Penny Cloud";
}
export function useSync(user, active, apply) {
  const [result, setResult] = useState(null);
  const busy = useRef(false);
  useEffect(() => {
    if (!user) {
      setResult(null);
      return;
    }
    if (!active) return;
    const report = (status) => setResult({ user, status });
    let cancelled = false,
      timer;
    async function run() {
      if (cancelled || AppState.currentState === "background") return;
      if (busy.current) {
        clearTimeout(timer);
        timer = setTimeout(run, 900);
        return;
      }
      busy.current = true;
      try {
        const raw = await session.get(),
          a = JSON.parse(raw);
        if (cancelled) return;
        if (!a?.token || !a.base) {
          const linked = await get("sync");
          if (!cancelled) report(linked ? "Sign in again to back up." : "");
          return;
        }
        const status = await syncOnce(
          a,
          user,
          apply,
          async (allowEdit) =>
            raw === (await session.get()) && (allowEdit || !cancelled),
        );
        if (!cancelled && status) report(status);
      } catch (e) {
        if (!cancelled)
          report(
            e.status === 401
              ? "Sign in again to back up."
              : [400, 413].includes(e.status)
                ? "Backup rejected. Keep this copy and check Account & sync."
                : "Saved on this device. Cloud backup will retry.",
          );
      } finally {
        busy.current = false;
      }
    }
    run();
    const poll = setInterval(run, 30000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") run();
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(poll);
      sub.remove();
    };
  }, [active, user]);
  return result && result.user === user
    ? result.status
    : result?.status
      ? "Checking cloud backup…"
      : "";
}
