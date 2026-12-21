import { iso, pad } from "./data.js";
import { validPin } from "./replayLogic.js";

// Only explicit recording actions use this path. Never tag imports, restores or edits.
export function stampNew(current, rows, now) {
  const known = new Set(current.map((t) => t.id));
  const ids = new Set();
  const time = pad(now.getHours()) + ":" + pad(now.getMinutes());
  const next = rows.map((t) => {
    if (
      known.has(t.id) ||
      t.sourceId ||
      t.feeFor ||
      t.cat < 0 ||
      t.day !== iso(now)
    )
      return t;
    if (!t.purchasePin) ids.add(t.id);
    return { ...t, purchaseTime: t.purchaseTime || time };
  });
  return { rows: next, ids };
}
export async function capturePoint(network, location) {
  try {
    const online = async () => {
      const state = await network.getNetworkStateAsync();
      return state.isConnected === true && state.isInternetReachable !== false;
    };
    if (!(await online())) return null;
    let permission = await location.getForegroundPermissionsAsync();
    if (permission.status === "undetermined")
      permission = await location.requestForegroundPermissionsAsync();
    if (!permission.granted || !(await location.hasServicesEnabledAsync()))
      return null;
    let timer;
    try {
      const fix = await Promise.race([
        location.getCurrentPositionAsync({ accuracy: location.Accuracy.High }),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve(null), 10000);
        }),
      ]);
      if (
        !fix ||
        Math.abs(Date.now() - fix.timestamp) > 30000 ||
        !(await online())
      )
        return null;
      const point = [fix.coords.latitude, fix.coords.longitude];
      return validPin(point) ? point.map((n) => +n.toFixed(4)) : null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
