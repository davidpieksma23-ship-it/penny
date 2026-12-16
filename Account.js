import { pennyServer } from "./publicConfig";
import { useIdentity } from "./Identity";
import { Surface, Caption } from "./Surface";
import { enableSync } from "./sync";
import React, { useState, useEffect } from "react";
import { View, Modal, Platform } from "react-native";
import { Mail, LockKeyhole, Server, ShieldCheck } from "lucide-react-native";
import * as Local from "expo-local-authentication";
import {
  T,
  H,
  Shell,
  Field,
  Action,
  Link,
  Notice,
  Row,
  gray,
  s,
  mint,
  useApp,
} from "./ui";
import { Penny } from "./Penny";
import { get, session, put } from "./storage";
import { endpoint, request, isBudget } from "./cloud";

async function authenticate() {
  const result = await Local.authenticateAsync({
    promptMessage: "Unlock Penny",
    fallbackLabel: "Use device passcode",
    disableDeviceFallback: false,
  });
  if (!result.success)
    throw Error("Couldn’t unlock. Try your biometric or device passcode.");
}
export function Lock() {
  const { lock } = useApp(),
    [error, warn] = useState("");
  return (
    <Modal visible onRequestClose={() => {}}>
      <View
        style={[
          s.fill,
          s.center,
          { backgroundColor: mint, gap: 24, padding: 24 },
        ]}
      >
        <H>Penny is locked</H>
        <Notice text={error} />
        <Action
          title="Unlock"
          press={() =>
            authenticate()
              .then(() => lock(false))
              .catch((e) => warn(e.message))
          }
        />
      </View>
    </Modal>
  );
}
export function Security() {
  const { guard, guarded, lock, go, db, save, syncStatus } = useApp(),
    [error, warn] = useState("");
  async function toggle() {
    try {
      await authenticate();
      await put("guard", !guard);
      guarded(!guard);
    } catch (e) {
      warn(e.message);
    }
  }
  return (
    <Shell title="Privacy & sync">
      <Row
        title={syncStatus || "Sync settings"}
        icon={Server}
        press={() => go("Auth")}
      />
      <Row
        title="AI memory"
        value={db.memory ? "On" : "Off"}
        press={() => save({ memory: !db.memory })}
      />
      <Row title="Backup & export" press={() => go("Backup")} />
      <T>
        Sign-in connects your cloud account. Signing out keeps your local budget
        on this device.
      </T>
      {Platform.OS === "web" ? (
        <T>Browser storage is unencrypted. Use sample data here.</T>
      ) : (
        <>
          <T>
            Financial data is encrypted on this device. App lock uses your
            device biometrics or screen lock.
          </T>
          <Action
            icon={ShieldCheck}
            title={guard ? "Turn off app lock" : "Turn on app lock"}
            press={toggle}
          />
          {guard && <Action title="Lock now" light press={() => lock(true)} />}
        </>
      )}
      <Notice text={error} />
      <Row title="Account & sync" press={() => go("Auth")} />
    </Shell>
  );
}
export function Auth() {
  const [automatic, auto] = useState(false);
  const provider = useIdentity();
  const [legacy, setLegacy] = useState(false);
  const clerk = legacy ? null : provider;
  const [advanced, showServer] = useState(false);
  const { p, syncStatus, user, replaceBudget, reset, go, nav } = useApp();
  const [base, address] = useState(pennyServer),
    [email, type] = useState(""),
    [password, secret] = useState(""),
    [code, enter] = useState("");
  const [account, connect] = useState(),
    [mode, change] = useState(p.mode || "login"),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [note, say] = useState(""),
    [remote, review] = useState(),
    [confirm, ask] = useState("");
  useEffect(() => {
    if (clerk) {
      if (!clerk.ready) {
        connect(null);
        return;
      }
      connect(clerk.account);
      if (clerk.account)
        get("sync")
          .then((x) =>
            auto(
              x?.base === clerk.account.base &&
                x?.subject === clerk.account.token &&
                x?.email === clerk.account.email,
            ),
          )
          .catch(() => auto(false));
      return;
    }
    session
      .get()
      .then((raw) => {
        const a = JSON.parse(raw);
        if (a && !a.clerk) {
          get("sync")
            .then((x) => auto(x?.base === a.base && x?.email === a.email))
            .catch(() => auto(false));
          address(a.base);
          type(a.email);
        }
        connect(a?.expires > Date.now() ? a : null);
      })
      .catch(() => connect(null));
  }, [legacy, clerk?.ready, clerk?.account?.token, clerk?.account?.email]);
  function switchMode(next) {
    change(next);
    warn("");
    say("");
    secret("");
    enter("");
  }
  async function clear() {
    await put("sync", null);
    auto(false);
    await session.save(null);
    connect(null);
    review(undefined);
    ask("");
    switchMode("login");
  }
  async function run(action) {
    wait(true);
    warn("");
    say("");
    try {
      if (clerk && !account) {
        const next = await clerk.submit(
          mode,
          email.trim(),
          password,
          code.trim(),
        );
        if (next) {
          switchMode(next);
          say("Enter the verification code sent to your email.");
        } else {
          secret("");
          enter("");
          say(
            "Signed in. Your local budget stays on this device until you choose to sync.",
          );
        }
        return;
      }
      if (account) {
        if (clerk && action === "logout") {
          await clerk.logout();
          await clear();
          return;
        }
        const api = (path, body) =>
          request(account.base, path, body, account.token);
        if (action === "logout") {
          try {
            await api("logout", {});
          } catch {
            say(
              "Session removed locally. Remote session may last until expiry.",
            );
          }
          await clear();
          return;
        }
        if (action === "delete") {
          await api("delete", clerk ? { confirm: true } : { password });
          if (clerk) await clerk.logout().catch(() => {});
          await clear();
          say("Cloud account deleted. Your local copy remains.");
          return;
        }
        if (action === "check") {
          const copy = await api("budget");
          if (
            !Number.isInteger(copy.revision) ||
            (copy.budget && !isBudget(copy.budget))
          )
            throw Error("Unsupported cloud copy.");
          review(copy);
          ask("");
          return;
        }
        if (action === "upload") {
          const result = await api("budget", {
            budget: user,
            revision: remote.revision,
          });
          if (automatic) await enableSync(account, user);
          review({ ...result, budget: user });
          ask("");
          say("Device budget uploaded.");
          return;
        }
        if (action === "download") {
          if (automatic) await enableSync(account, remote.budget);
          await replaceBudget(remote.budget);
          reset("Home");
          return;
        }
      } else {
        const url = endpoint(base);
        const data = {
          email: email.trim(),
          ...(mode === "forgot" || mode === "verify" ? {} : { password }),
          code,
        };
        const result = await request(url, mode, data);
        if (mode === "forgot") {
          switchMode("recover");
          say("If registered, check your email for a reset code.");
          return;
        }
        if (result.verify) {
          switchMode("verify");
          say("Enter the verification code from your email.");
          return;
        }
        if (!result.token || !result.email || !result.expires)
          throw Error("Invalid response from Penny Cloud.");
        const a = { ...result, base: url };
        await session.save(JSON.stringify(a));
        secret("");
        connect(a);
        say("Signed in. Your budget stays local until you choose to sync.");
      }
    } catch (e) {
      if (!clerk && account && e.status === 401) await clear();
      if (e.status === 409) {
        review(undefined);
        ask("");
      }
      warn(e.errors?.[0]?.longMessage || e.message);
    } finally {
      wait(false);
    }
  }
  const labels = {
    register: "Create account",
    login: "Sign in",
    forgot: "Send reset code",
    recover: "Reset password",
    verify: "Verify email",
    second: "Verify sign in",
  };
  const pass = (
    <Field
      label={mode === "recover" ? "New password" : "Password"}
      icon={LockKeyhole}
      secure
      autoCorrect={false}
      value={password}
      set={secret}
      maxLength={128}
      placeholder="10 characters or more"
    />
  );
  return (
    <Shell setup title={account ? "Account & sync" : labels[mode]}>
      {account === undefined ? (
        <T>Checking session…</T>
      ) : account ? (
        <>
          <H size={22}>{account.email}</H>
          <T c={gray}>
            {account.base ||
              "Signed in with Clerk. Connect a Penny server to enable cloud tools."}
          </T>
          {!account.base && (
            <>
              <Action
                title={user ? "Open budget" : "Start a budget"}
                press={() => (user ? reset("Home") : nav.replace("Personal"))}
              />
              <Link title="Sign out" press={() => run("logout")} />
            </>
          )}
          {account.base && (
            <>
              <T>
                Uploading shares the whole budget, including notes, with your
                server. Downloading replaces your device budget.
              </T>
              <T>
                Automatic sync checks every 30 seconds on Home. It replaces an
                unchanged copy and pauses if both copies changed. Enable after
                confirming identical copies.
              </T>
              {automatic ? (
                <>
                  <T>{syncStatus || "Automatic sync enabled"}</T>
                  <Action
                    title="Disable automatic sync"
                    press={async () => {
                      await put("sync", null);
                      auto(false);
                    }}
                  />
                </>
              ) : user &&
                remote?.budget &&
                JSON.stringify(user) === JSON.stringify(remote.budget) ? (
                <Action
                  title="Enable automatic sync"
                  press={async () => {
                    try {
                      await enableSync(account, user);
                      auto(true);
                    } catch {
                      warn("Could not enable sync.");
                    }
                  }}
                />
              ) : null}
              <Action title="Shared household" press={() => go("Household")} />
              <Action
                title="Check cloud copy"
                disabled={busy}
                press={() => run("check")}
              />
              {remote && (
                <>
                  <T>
                    {remote.budget
                      ? "Cloud · " +
                        remote.budget.name +
                        " · " +
                        remote.budget.rows.length +
                        " entries · " +
                        new Date(remote.updated).toLocaleString()
                      : "No cloud budget yet."}
                  </T>
                  {!!user && (
                    <Action
                      light
                      title="Upload device budget"
                      press={() => ask("upload")}
                    />
                  )}
                  {!!remote.budget && (
                    <Action
                      light
                      title="Download cloud budget"
                      press={() => ask("download")}
                    />
                  )}
                </>
              )}
              {!user && (
                <Link
                  title="Start a new budget"
                  press={() => nav.replace("Personal")}
                />
              )}
              <Link title="Sign out" press={() => !busy && run("logout")} />
              <Link title="Delete account" press={() => ask("delete")} />
              {confirm && (
                <View style={s.panel}>
                  <T>
                    {confirm === "delete"
                      ? "Delete this account and all cloud data permanently?"
                      : confirm === "upload"
                        ? "Replace the cloud copy with this device’s data?"
                        : "Replace this device’s budget with the cloud copy? Export any changes first."}
                  </T>
                  {confirm === "delete" && !clerk && pass}
                  <Action
                    title={"Confirm " + confirm}
                    disabled={busy}
                    press={() => run(confirm)}
                  />
                  <Link title="Cancel" press={() => ask("")} />
                </View>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Surface>
            <View style={s.split}>
              <View style={[s.fill, { gap: 7 }]}>
                <Caption color="#F2C367">PENNY ACCOUNT</Caption>
                <H c="#FFF9EA" size={26}>
                  {mode === "register"
                    ? "Let’s get started"
                    : mode === "login"
                      ? "Welcome back"
                      : "Check your email"}
                </H>
                <T c="#D6E9DC" size={14}>
                  {mode === "login"
                    ? "Sign in to access your cloud budget."
                    : mode === "register"
                      ? "Keep your budget with you across devices."
                      : "Recover or verify your account."}
                </T>
              </View>
              <Penny size={94} mood={busy ? "thinking" : "happy"} />
            </View>
          </Surface>
          {!clerk && advanced && (
            <>
              <Field
                label="Penny server"
                icon={Server}
                placeholder="https://your-server.example"
                value={base}
                set={address}
                autoCorrect={false}
                autoCapitalize="none"
                keyboardType="url"
              />
            </>
          )}
          <Field
            label="Email address"
            icon={Mail}
            value={email}
            set={type}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          {["verify", "recover", "second"].includes(mode) && (
            <Field label="Email code" icon={Mail} value={code} set={enter} />
          )}
          {!["forgot", "verify", "second"].includes(mode) && pass}
          <Action
            title={labels[mode]}
            disabled={busy}
            press={() => {
              if (!clerk && !base.trim()) {
                showServer(true);
                warn("Enter the address of your Penny server to continue.");
                return;
              }
              run(mode);
            }}
          />
          {mode === "login" ? (
            <View style={s.split}>
              <Link
                title="Create account"
                press={() => switchMode("register")}
              />
              <Link
                title="Forgot password?"
                press={() => switchMode("forgot")}
              />
            </View>
          ) : (
            <Link title="Back to sign in" press={() => switchMode("login")} />
          )}
          {provider && !busy && (
            <Link
              title={legacy ? "Use Clerk" : "Use an existing Penny account"}
              press={() => {
                switchMode("login");
                setLegacy(!legacy);
              }}
            />
          )}
          {!clerk && (
            <Link
              title={advanced ? "Hide server settings" : "Server settings"}
              press={() => showServer(!advanced)}
            />
          )}
          {!user && (
            <Link
              title="Continue as guest"
              press={() => nav.replace("Personal")}
            />
          )}
        </>
      )}
      {busy && <T>Connecting…</T>}
      <Notice text={error} />
      {!!note && <T>{note}</T>}
    </Shell>
  );
}
