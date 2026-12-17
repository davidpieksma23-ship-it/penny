import { makeRedirectUri } from "expo-auth-session";
import {
  openAuthSessionAsync,
  maybeCompleteAuthSession,
} from "expo-web-browser";
import { clerkFlow, socialLogin } from "./clerkFlow";
import React, { createContext, useContext, useEffect } from "react";
import { ClerkProvider, useSSO, useAuth, useUser } from "@clerk/expo";
import { useSignIn, useSignUp } from "@clerk/expo/legacy";
import { tokenCache } from "@clerk/expo/token-cache";
import { bindClerk } from "./cloud";
import { session, put } from "./storage";
const identity = createContext(null);
export const useIdentity = () => useContext(identity);
import {
  pennyServer as server,
  clerkPublishableKey as key,
} from "./publicConfig";
maybeCompleteAuthSession();
export function Identity({ children }) {
  if (!key) return children;
  return (
    <ClerkProvider publishableKey={key} tokenCache={tokenCache}>
      <Bridge>{children}</Bridge>
    </ClerkProvider>
  );
}
function Bridge({ children }) {
  const { userId, getToken, isLoaded, signOut } = useAuth();
  const { user } = useUser();
  const { startSSOFlow } = useSSO();
  const login = useSignIn(),
    signup = useSignUp();
  const email = user?.primaryEmailAddress?.emailAddress;
  const marker = userId ? "clerk:" + userId : null;
  useEffect(() => bindClerk(server, marker, getToken), [marker, getToken]);
  useEffect(() => {
    if (!isLoaded) return;
    if (marker && email && server)
      session
        .save(
          JSON.stringify({ base: server, token: marker, email, clerk: true }),
        )
        .catch(() => {});
    else if (!marker)
      session
        .get()
        .then((raw) => {
          if (JSON.parse(raw)?.clerk) return session.save(null);
        })
        .catch(() => {});
  }, [marker, email, isLoaded]);
  const { submit, resend } = clerkFlow(login, signup);
  return (
    <identity.Provider
      value={{
        ready: isLoaded,
        googleEmail: user?.externalAccounts.find((a) => a.provider === "google")
          ?.emailAddress,
        async connectDrive() {
          const redirectUrl = makeRedirectUri({
            scheme: "com.paytin.budget",
            path: "sso-callback",
          });
          const options = {
            redirectUrl,
            additionalScopes: ["https://www.googleapis.com/auth/drive.appdata"],
            oidcPrompt: "consent",
          };
          const google = user.externalAccounts.find(
            (a) => a.provider === "google",
          );
          const linked = google
            ? await google.reauthorize(options)
            : await user.createExternalAccount({
                ...options,
                strategy: "oauth_google",
              });
          const url = linked.verification?.externalVerificationRedirectURL;
          if (url) {
            const result = await openAuthSessionAsync(
              url.toString(),
              redirectUrl,
            );
            if (result.type !== "success") return false;
          }
          await user.reload();
          return true;
        },
        account:
          marker && email
            ? { email, token: marker, base: server, clerk: true }
            : null,
        social: (strategy) =>
          socialLogin(
            startSSOFlow,
            strategy,
            makeRedirectUri({
              scheme: "com.paytin.budget",
              path: "sso-callback",
            }),
          ),
        submit,
        resend,
        logout: async () => {
          await signOut();
          await put("sync", null);
          await session.save(null);
        },
      }}
    >
      {children}
    </identity.Provider>
  );
}
