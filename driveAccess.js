export const driveScope = "https://www.googleapis.com/auth/drive.appdata";
export function driveToken(tokens, accountId) {
  // Clerk can return several Google grants. Never choose a different account.
  const candidates = accountId
    ? tokens.filter((t) => t.externalAccountId === accountId)
    : tokens;
  if (!accountId && candidates.length !== 1) return null;
  const active = candidates.filter(
    (t) =>
      t.token &&
      (!t.expiresAt ||
        (t.expiresAt < 1e12 ? t.expiresAt * 1000 : t.expiresAt) > Date.now()),
  );
  return (
    active.find((t) => t.scopes?.includes(driveScope))?.token ||
    active.find((t) => !t.scopes?.length)?.token ||
    null
  );
}
export async function authorizeDrive(user, redirectUrl, open) {
  const google = user.externalAccounts.find((a) => a.provider === "google");
  const options = {
    redirectUrl,
    additionalScopes: [driveScope],
    oidcPrompt: "consent",
  };
  const linked = google
    ? await google.reauthorize(options)
    : await user.createExternalAccount({
        ...options,
        strategy: "oauth_google",
      });
  const url = linked.verification?.externalVerificationRedirectURL;
  if (url) {
    const result = await open(url.toString(), redirectUrl);
    if (result.type !== "success") return null;
  }
  const refreshed = await user.reload();
  const verified = refreshed.externalAccounts.find(
    (a) => a.provider === "google" && a.id === linked.id,
  );
  if (!verified || verified.verification?.status !== "verified")
    throw Error("verification");
  return verified.id;
}
