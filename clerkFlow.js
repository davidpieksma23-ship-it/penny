export function clerkFlow(login, signup) {
  async function resend(mode, email) {
    if (!login.isLoaded || !signup.isLoaded)
      throw Error("Still connecting. Please try again.");
    if (mode === "verify")
      await signup.signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
    else if (mode === "second")
      await login.signIn.prepareSecondFactor({ strategy: "email_code" });
    else
      await login.signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
  }
  async function submit(mode, email, password, code) {
    if (!login.isLoaded || !signup.isLoaded)
      throw Error("Still connecting. Please try again.");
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
      result =
        signIn.status === "needs_new_password"
          ? signIn
          : await signIn.attemptFirstFactor({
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
    if (result.status !== "complete" || !result.createdSessionId)
      throw Error("Additional verification is required. Please try again.");
    await (mode === "register" || mode === "verify" ? signup : login).setActive(
      { session: result.createdSessionId },
    );
  }
  return { submit, resend };
}

export async function socialLogin(start, strategy, redirectUrl) {
  const result = await start({ strategy, redirectUrl });
  if (["cancel", "dismiss"].includes(result.authSessionResult?.type))
    return false;
  if (!result.createdSessionId || !result.setActive)
    throw Error("Sign-in incomplete");
  await result.setActive({ session: result.createdSessionId });
  return true;
}
