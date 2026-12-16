// Public testing configuration bundled with Penny. All private keys stay on Render.
export const pennyServer = (
  process.env.EXPO_PUBLIC_PENNY_SERVER || "https://budget-app-wikg.onrender.com"
).replace(/\/+$/, "");

export const clerkPublishableKey =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_aGVscGluZy1sZW1taW5nLTk3NDcuY2xlcmsuYWNjb3VudHMuZGV2JA";
