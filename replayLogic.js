import { sum } from "./data.js";
export function stops(rows, day) {
  let cents = 0;
  return rows
    .filter((t) => t.day === day && t.cat >= 0)
    .reverse()
    .sort((a, b) =>
      (a.purchaseTime || "99:99").localeCompare(b.purchaseTime || "99:99"),
    )
    .map((t) => {
      cents += Math.round(t.amount * 100);
      return { ...t, total: cents / 100 };
    });
}
export function categoryTotals(rows, names) {
  return names.flatMap((name, i) => {
    const entries = rows.filter((t) => t.cat === i);
    return entries.length
      ? [{ name, amount: sum(entries.map((t) => t.amount)) }]
      : [];
  });
}
export const validPin = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  Math.abs(p[0]) <= 85 &&
  Math.abs(p[1]) <= 180;
export function project(pins, width, height, maxZoom = 16) {
  const points = pins.map(([lat, lng]) => [
    (lng + 180) / 360,
    (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2,
  ]);
  const bounds = [0, 1].map((i) => {
    const v = points.map((p) => p[i]);
    return [Math.min(...v), Math.max(...v)];
  });
  const z = Math.max(
    0,
    Math.min(
      maxZoom,
      ...bounds.map(([a, b], i) =>
        Math.floor(Math.log2(((i ? height : width) - 62) / (256 * (b - a)))),
      ),
    ),
  );
  const scale = 256 * 2 ** z;
  const [left, top] = bounds.map(([a, b], i) =>
    Math.floor(((a + b) * scale) / 2 - (i ? height : width) / 2),
  );
  const tiles = [];
  for (
    let x = Math.max(0, Math.floor(left / 256));
    x < Math.min(2 ** z, (left + width) / 256);
    x++
  )
    for (
      let y = Math.max(0, Math.floor(top / 256));
      y < Math.min(2 ** z, (top + height) / 256);
      y++
    )
      tiles.push({
        uri: "https://tile.openstreetmap.org/" + z + "/" + x + "/" + y + ".png",
        left: x * 256 - left,
        top: y * 256 - top,
      });
  return {
    tiles,
    points: points.map(([x, y]) => [x * scale - left, y * scale - top]),
  };
}
export function receipt(t, money, category) {
  return [
    "Penny · " + t.day,
    t.name,
    category + " · " + money(t.amount, true),
  ].join("\n");
}
export function whatsappURL(phone, message) {
  const digits = phone.replace(/[ ()-]/g, "");
  if (!/^\+[1-9]\d{6,14}$/.test(digits)) return null;
  return (
    "https://wa.me/" + digits.slice(1) + "?text=" + encodeURIComponent(message)
  );
}

// Only recorded places contribute to the route. Keep the camera still at
// unlocated purchases and never imply that the missing stop has a known pin.
export function routeFrames(rows, width, height) {
  const places = rows.filter((t) => validPin(t.purchasePin));
  if (!places.length || width < 90) return null;
  const { tiles, points } = project(
    places.map((t) => t.purchasePin),
    width * 2,
    height * 2,
  );
  let cursor = -1;
  const frames = rows.map((t) => {
    const known = validPin(t.purchasePin);
    if (known) cursor++;
    const [x, y] = points[Math.max(0, cursor)];
    return {
      known,
      x,
      y,
      panX: Math.max(-width, Math.min(0, width / 2 - x)),
      panY: Math.max(-height, Math.min(0, height * 0.56 - y)),
    };
  });
  return { frames, tiles, points };
}
