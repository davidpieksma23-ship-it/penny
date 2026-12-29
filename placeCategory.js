import { validPin } from "./replayLogic.js";
const normal = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
function distance([a, b], [c, d]) {
  return 111320 * Math.hypot(a - c, (b - d) * Math.cos((a * Math.PI) / 180));
}
export function placeCategory(db, item, now = Date.now()) {
  if (!item.smartPlace || item.kind !== "expense") return null;
  const review = (reason) => ({ reason });
  if (item.checkingPlace && now - item.receivedAt < 70000)
    return review(
      "Checking movement for about a minute. You can review this payment now.",
    );
  if (
    !validPin(item.purchasePin) ||
    !(item.pinAccuracy > 0 && item.pinAccuracy <= 35) ||
    !Number.isFinite(item.motionMeters) ||
    item.motionMeters < 0
  )
    return review(
      "Penny couldn’t verify both locations. Choose a category to continue.",
    );
  const party = normal(item.party);
  const prior = new Set(
    db.rows
      .filter(
        (r) =>
          party &&
          normal(r.party) === party &&
          !r.automatic &&
          r.cat >= 0 &&
          r.cat < db.names.length - 1 &&
          validPin(r.purchasePin) &&
          distance(r.purchasePin, item.purchasePin) < 35,
      )
      .map((r) => r.cat),
  );
  const moving = item.motionMeters > Math.max(75, item.pinAccuracy + 45);
  const transport =
    /\b(uber|bolt rides?|little cab|taxi|matatu|bus fare|boda boda|railways|tuk tuk|expressway|transport services)\b/;
  const shop =
    /\b(supermarkets?|naivas|quickmart|carrefour|cleanshelf|general (?:shop|stores?)|minimart|mini mart)\b/;
  const utility =
    /\b(kplc|kenya power|water company|water and sewerage|electricity|safaricom home fibre)\b/;
  const place = normal(item.nearbyPlace);
  const nearbyMatch =
    shop.test(place) &&
    party
      .split(/\W+/)
      .some(
        (w) =>
          w.length >= 5 &&
          !/^(limited|stores|general|supermarket|enterprises)$/.test(w) &&
          place.split(/\W+/).includes(w),
      );
  const bills = shop.test(party) || utility.test(party) || nearbyMatch;
  const ride = transport.test(party);
  if (prior.size > 1 || (bills && ride))
    return review(
      "The merchant and location give mixed signals. Check the category.",
    );
  const learned = [...prior][0];
  if (learned !== undefined) {
    if (moving && normal(db.names[learned]) !== "transport" && !bills)
      return review(
        "Movement and your earlier category disagree. Check this payment.",
      );
    return { category: learned };
  }
  const target = bills ? "bills" : ride && moving ? "transport" : null;
  const category = db.names.findIndex((n) => normal(n) === target);
  if (category < 0 || category === db.names.length - 1)
    return review(
      moving
        ? "You moved after paying. Was this transport or another purchase?"
        : "No clear merchant match. Choose the category for this draft.",
    );
  return { category };
}
