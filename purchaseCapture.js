import { iso, pad } from "./data.js";
import { validPin } from "./replayLogic.js";

// Only explicit recording actions use this path. Never tag imports, restores or edits.
export function stampNew(current, rows, now) {
  const known = new Set(current.map((t) => t.id));
  const ids = new Set();
  const time = pad(now.getHours()) + ":" + pad(now.getMinutes());
  const next = rows.map((t) => {
    if (known.has(t.id) || t.sourceId || t.feeFor || t.day !== iso(now))
      return t;
    if (!t.purchasePin) ids.add(t.id);
    return { ...t, purchaseTime: t.purchaseTime || time };
  });
  return { rows: next, ids };
}
// Never replace an edited or manually removed pin when a slow fix arrives.
export function attachPoint(rows, targets, pin) {
  let changed = false;
  const next = rows.map((row) => {
    const original = targets.get(row.id);
    if (
      !original ||
      row.purchasePin !== original.purchasePin ||
      row.day !== original.day ||
      row.purchaseTime !== original.purchaseTime ||
      row.sourceId
    )
      return row;
    changed = true;
    return { ...row, purchasePin: pin };
  });
  return changed ? { rows: next } : null;
}

export async function capturePoint(network, location, explain = () => {}) {
  const fail = (reason) => {
    explain(reason);
    return null;
  };
  const started = Date.now();
  const online = async () => {
    const state = await network.getNetworkStateAsync();
    return state.isConnected === true && state.isInternetReachable !== false;
  };
  function point(fix) {
    if (
      !fix?.coords ||
      !Number.isFinite(fix.timestamp) ||
      Math.abs(fix.timestamp - started) > 30000 ||
      Math.abs(Date.now() - fix.timestamp) > 30000 ||
      fix.coords.accuracy > 100
    )
      return null;
    const pair = [fix.coords.latitude, fix.coords.longitude];
    return validPin(pair) ? pair.map((n) => +n.toFixed(4)) : null;
  }
  let timer;
  try {
    if (!(await online())) return fail("Offline");
    let permission = await location.getForegroundPermissionsAsync();
    if (permission.status === "undetermined")
      permission = await location.requestForegroundPermissionsAsync();
    if (!permission.granted || permission.android?.accuracy === "coarse")
      return fail("Allow precise location in Settings");
    if (!(await location.hasServicesEnabledAsync()))
      return fail("Turn on phone location");
    if (Date.now() - started > 30000) return fail("Location request expired");
    const fresh = async () => {
      const cached = await location
        .getLastKnownPositionAsync?.({ maxAge: 20000, requiredAccuracy: 100 })
        .catch(() => null);
      if (point(cached) && cached.timestamp >= started - 20000)
        return point(cached);
      for (const accuracy of [
        location.Accuracy.High,
        location.Accuracy.Balanced,
      ]) {
        if (!accuracy || Date.now() - started > 15000) break;
        const result = point(
          await location
            .getCurrentPositionAsync({ accuracy })
            .catch(() => null),
        );
        if (result) return result;
      }
      return null;
    };
    const result = await Promise.race([
      fresh(),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), 15000);
      }),
    ]);
    if (!result) return fail("No accurate location fix");
    if (!(await online())) return fail("Offline");
    if (!(await location.getForegroundPermissionsAsync()).granted)
      return fail("Location access off");
    return result;
  } catch {
    return fail("Location unavailable");
  } finally {
    clearTimeout(timer);
  }
}
