import React, { createContext, useContext, useEffect } from "react";
import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { useSignIn, useSignUp } from "@clerk/expo/legacy";
import { tokenCache } from "@clerk/expo/token-cache";
import { bindClerk } from "./cloud";
import { session, put } from "./storage";
const identity = createContext(null);
export const useIdentity = () => useContext(identity);
const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const server = process.env.EXPO_PUBLIC_PENNY_SERVER?.replace(/\/+$/, "");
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
  async function submit(mode, email, password, code) {
    if (!login.isLoaded || !signup.isLoaded)
      throw Error("Still connecting to Clerk. Please try again.");
    const signIn = login.signIn,
      signUp = signup.signUp;
    let result;
    if (mode === "register") {
      result = await signUp.create({ emailAddress: email, password });
      if (result.status !== "complete") {
        await signUp.prepareEmailAddressVerification({
          strategy: "email_code",
        });
        return "verify";
      }
    } else if (mode === "verify")
      result = await signUp.attemptEmailAddressVerification({ code });
    else if (mode === "forgot") {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      return "recover";
    } else if (mode === "recover") {
      result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
      });
      if (result.status === "needs_new_password")
        result = await signIn.resetPassword({
          password,
          signOutOfOtherSessions: true,
        });
    } else if (mode === "second")
      result = await signIn.attemptSecondFactor({
        strategy: "email_code",
        code,
      });
    else result = await signIn.create({ identifier: email, password });
    if (
      result.status === "needs_second_factor" &&
      result.supportedSecondFactors?.some((f) => f.strategy === "email_code")
    ) {
      await signIn.prepareSecondFactor({ strategy: "email_code" });
      return "second";
    }
    if (result.status !== "complete")
      throw Error(
        "Additional verification is required. Check the email and password settings for this Clerk app.",
      );
    await (mode === "register" || mode === "verify" ? signup : login).setActive(
      { session: result.createdSessionId },
    );
  }
  return (
    <identity.Provider
      value={{
        ready: isLoaded,
        account:
          marker && email
            ? { email, token: marker, base: server, clerk: true }
            : null,
        submit,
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
