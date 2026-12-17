import {
  backupBeforeLogout,
  checkedCopy,
  sameBudget,
  beforeLogout,
  recoveryKey,
  recover,
  sameSync,
} from "./recovery";
import {
  Print,
  Strip,
  Figure,
  Pad,
  colors as paint,
  Summary as MathRows,
} from "./Paper";
import { pennyServer } from "./publicConfig";
import { useIdentity } from "./Identity";
import { Skyline, MainButton, TextButton, CodeBoxes } from "./FirstRun";
import { Switch } from "react-native";
import { white } from "./ui";
import { enableSync } from "./sync";
import React, { useState, useEffect } from "react";
import { View, Modal, Platform } from "react-native";
import {
  Cloud,
  HardDrive,
  Users,
  LogOut,
  House,
  Mail,
  LockKeyhole,
  Server,
  ShieldCheck,
} from "lucide-react-native";
import * as Local from "expo-local-authentication";
import {
  T,
  Avatar,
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
  const { guard, guarded, lock, go, db, save, syncStatus, demo } = useApp(),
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
    <Shell title="Privacy">
      {!demo && (
        <Row
          title={syncStatus || "Sync settings"}
          icon={Server}
          press={() => go("Auth")}
        />
      )}
      <Row
        title="Save chats"
        value={db.memory !== false ? "On" : "Off"}
        press={() => save({ memory: db.memory === false })}
      />
      {demo ? (
        <T>Demo changes are temporary and never sync.</T>
      ) : (
        <>
          <Row title="Backup & export" press={() => go("Backup")} />
          <T>
            Sign-in connects your cloud account. Signing out keeps your local
            budget on this device.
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
              {guard && (
                <Action title="Lock now" light press={() => lock(true)} />
              )}
            </>
          )}
          <Notice text={error} />
        </>
      )}
    </Shell>
  );
}
export function Auth() {
  const [completed, finish] = useState(false),
    [repeat, repeatPassword] = useState(""),
    [cloudSetup, chooseCloud] = useState(false);
  const [found, foundCopy] = useState(null),
    [attempt, retryLookup] = useState(0);
  const [checkingSaved, checkSaved] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [choice, selectCopy] = useState(null);
  const [automatic, auto] = useState(false);
  const provider = useIdentity();
  const [legacy, setLegacy] = useState(false);
  const clerk = legacy ? null : provider;
  useEffect(() => {
    let live = true;
    if (!provider?.account)
      session
        .get()
        .then((raw) => {
          const saved = JSON.parse(raw);
          if (!live) return;
          if (saved && !saved.clerk) setLegacy(true);
          else if (!saved && p.mode !== "register")
            get("lastLogin")
              .then((last) => {
                if (live && last) {
                  type(last.email);
                  setLegacy(!last.clerk);
                }
              })
              .catch(() => {});
        })
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [provider?.account?.token]);
  async function social(strategy) {
    if (busy) return;
    wait(true);
    warn("");
    say("");
    try {
      if (await provider.social(strategy)) {
        setLegacy(false);
        secret("");
        finish(true);
      }
    } catch {
      warn("Couldn’t complete sign-in. Try again or use email.");
    } finally {
      wait(false);
    }
  }
  const { p, draft, syncStatus, user, replaceBudget, reset, go, nav } =
    useApp();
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
        connect(!a?.clerk && a?.expires > Date.now() ? a : null);
      })
      .catch(() => connect(null));
  }, [legacy, clerk?.ready, clerk?.account?.token, clerk?.account?.email]);
  useEffect(() => {
    if (!account || p.deletion || (!completed && !checkingSaved && user))
      return;
    let active = true;
    selectCopy(null);
    foundCopy(null);
    recover(account, user, get, (a) => request(a.base, "budget", null, a.token))
      .then((result) => {
        if (active) foundCopy(result);
      })
      .catch(() => {
        if (active) foundCopy({ failed: true });
      });
    return () => {
      active = false;
    };
  }, [
    account?.token,
    account?.email,
    completed,
    checkingSaved,
    user,
    attempt,
    p.deletion,
  ]);
  async function resumeSaved(copy) {
    if (busy || !found?.copies?.includes(copy)) return;
    wait(true);
    try {
      if (!copy.local) await replaceBudget(copy.budget);
      if (
        !checkingSaved &&
        !found.offline &&
        found.copies.length === 1 &&
        sameSync(copy.sync, account)
      )
        await put("sync", copy.sync);
      else if (found.copies.length > 1) await put("sync", null);
      reset("Home");
    } catch {
      warn("Couldn’t open this budget. Try again before starting a new one.");
    } finally {
      wait(false);
    }
  }
  function switchMode(next) {
    change(next);
    warn("");
    say("");
    secret("");
    repeatPassword("");
    enter("");
  }
  async function clear() {
    checkSaved(false);
    setLeaving(null);
    await put("sync", null);
    auto(false);
    await session.save(null);
    connect(null);
    setLegacy(!!account && !account.clerk);
    if (account) type(account.email);
    foundCopy(null);
    finish(false);
    chooseCloud(false);
    review(undefined);
    ask("");
    switchMode("login");
  }
  async function resend() {
    if (busy) return;
    wait(true);
    warn("");
    say("");
    try {
      if (clerk) await clerk.resend(mode, email.trim());
      else
        await request(
          endpoint(base),
          mode === "recover" ? "forgot" : "register",
          { email: email.trim(), ...(mode === "verify" ? { password } : {}) },
        );
      enter("");
      say("Check your email for the latest code.");
    } catch (e) {
      warn(e.errors?.[0]?.longMessage || e.message);
    } finally {
      wait(false);
    }
  }
  async function run(action) {
    if (busy) return;
    if (!account) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
        return warn("Enter your email address.");
      if (mode === "login" && !password) return warn("Enter your password.");
      if (["register", "recover"].includes(mode) && password.length < 10)
        return warn("Use at least 10 characters.");
      if (mode === "recover" && repeat !== password)
        return warn("Passwords don’t match.");
      if (
        ["verify", "second", "recover"].includes(mode) &&
        code.trim().length !== (clerk ? 6 : 10)
      )
        return warn("Enter the complete code from your email.");
    }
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
          say("");
        } else {
          secret("");
          repeatPassword("");
          finish(true);
          enter("");
          say(
            "Signed in. Your local budget stays on this device until you choose to sync.",
          );
        }
        return;
      }
      if (account) {
        if (action === "reviewLogout") {
          setLeaving({ checking: true });
          try {
            const copy = checkedCopy(
              await request(account.base, "budget", null, account.token),
            );
            setLeaving({ copy });
          } catch {
            setLeaving({ failed: true });
          }
          return;
        }
        if (action === "backupLogout" || action === "logout") {
          await beforeLogout(account, user, get, put);
          if (action === "backupLogout") {
            try {
              await backupBeforeLogout(user, leaving.copy, (body) =>
                request(account.base, "budget", body, account.token),
              );
            } catch (e) {
              setLeaving({ failed: true });
              warn(e.message);
              return;
            }
            action = "logout";
          }
        }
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
          await put(recoveryKey(account), null);
          await put("lastLogin", null);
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
          say("");
          return;
        }
        if (result.verify) {
          change("verify");
          enter("");
          say("");
          return;
        }
        if (!result.token || !result.email || !result.expires)
          throw Error("Invalid response from Penny Cloud.");
        const a = { ...result, base: url };
        await session.save(JSON.stringify(a));
        secret("");
        connect(a);
        finish(true);
        enter("");
        repeatPassword("");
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
    forgot: "Send code",
    recover: "Update password",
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
      placeholder={mode === "login" ? "Your password" : "Create a password"}
    />
  );
  function start() {
    if (user) reset("Home");
    else nav.replace(draft?.step || "Personal", draft?.params);
  }
  if (account === undefined)
    return (
      <Shell setup title="Account">
        <T>Checking session…</T>
      </Shell>
    );
  if (account && p.deletion)
    return (
      <Shell setup title="Delete account">
        <T b>{account.email}</T>
        <T>
          This permanently deletes your Penny account and its cloud budget. This
          device’s budget and independent Google Drive backups remain.
        </T>
        {!clerk && pass}
        {confirm === "delete" ? (
          <Action
            disabled={busy}
            title="Permanently delete account"
            press={() => run("delete")}
          />
        ) : (
          <Action title="Delete account" press={() => ask("delete")} />
        )}
        <Link title="Cancel" disabled={busy} press={() => nav.goBack()} />
        <Notice text={error} />
      </Shell>
    );
  if (account && leaving)
    return (
      <Shell setup title="Sign out" back={() => !busy && setLeaving(null)}>
        <T b>{account.email}</T>
        <T>
          This phone · {user.name} · {user.rows.length} entries ·{" "}
          {user.bills.length} bills
        </T>
        {leaving.checking ? (
          <T>Checking Penny Cloud…</T>
        ) : leaving.failed ? (
          <>
            <T>Cloud backup isn’t confirmed. Your phone copy is still here.</T>
            <Action
              title="Check again"
              disabled={busy}
              press={() => run("reviewLogout")}
            />
          </>
        ) : sameBudget(user, leaving.copy.budget) ? (
          <T>Penny Cloud already has this budget.</T>
        ) : (
          <>
            {leaving.copy.budget ? (
              <T>
                Penny Cloud · {leaving.copy.budget.name} ·{" "}
                {leaving.copy.budget.rows.length} entries ·{" "}
                {new Date(Number(leaving.copy.updated)).toLocaleString()}.
                Backing up replaces this cloud copy.
              </T>
            ) : (
              <T>No cloud backup yet.</T>
            )}
            <T>
              Save your full budget, including notes, chats and photo, to this
              account before signing out?
            </T>
            <Action
              title="Back up and sign out"
              disabled={busy}
              press={() => run("backupLogout")}
            />
          </>
        )}
        <T>Signing out keeps your local budget accessible on this phone.</T>
        <Link
          title={
            sameBudget(user, leaving.copy?.budget)
              ? "Sign out"
              : "Sign out without uploading"
          }
          disabled={busy}
          press={() => run("logout")}
        />
        <Link title="Cancel" disabled={busy} press={() => setLeaving(null)} />
        <Notice text={error} />
      </Shell>
    );
  if (account && (!user || completed || checkingSaved) && !found?.empty)
    return (
      <Shell
        setup
        title={checkingSaved ? "Saved budgets" : "Welcome back"}
        back={checkingSaved ? () => checkSaved(false) : undefined}
      >
        <T b>{account.email}</T>
        {!found && <T>Checking for saved budgets…</T>}
        {(found?.failed || found?.offline || found?.invalid) && (
          <>
            <T>
              {found.invalid
                ? "Couldn’t read the last sign-out copy."
                : "Couldn’t verify Penny Cloud."}{" "}
              Your data hasn’t been replaced.
            </T>
            <Action
              title="Check again"
              disabled={busy}
              press={() => retryLookup(attempt + 1)}
            />
          </>
        )}
        {found?.copies?.length > 1 && (
          <T>
            These budgets differ. Choose which to open. Automatic sync will
            pause.
          </T>
        )}
        {found?.copies?.map((copy) => (
          <View key={copy.from} style={s.panel}>
            <T b>
              {copy.from}
              {copy.inCloud ? " · Also in Penny Cloud" : ""}
            </T>
            <T>
              {copy.budget.name} · {copy.budget.rows.length} entries ·{" "}
              {copy.budget.bills.length} bills
            </T>
            {!!copy.saved && (
              <T>{new Date(Number(copy.saved)).toLocaleString()}</T>
            )}
            {user && choice === copy ? (
              <>
                <T>
                  This replaces your current phone budget. Export any changes
                  you want to keep first.
                </T>
                <Action
                  title="Confirm replacement"
                  disabled={busy}
                  press={() => resumeSaved(copy)}
                />
                <Link
                  title="Cancel"
                  disabled={busy}
                  press={() => selectCopy(null)}
                />
              </>
            ) : (
              <Action
                title={
                  copy.local ? "Open phone budget" : "Restore and open budget"
                }
                disabled={busy}
                press={() =>
                  user && !copy.local ? selectCopy(copy) : resumeSaved(copy)
                }
              />
            )}
          </View>
        ))}
        <Link
          title="Check Google Drive"
          disabled={busy}
          press={() => go("Backup", { drive: true })}
        />
        <Notice text={error} />
        <Link
          title="Sign out"
          disabled={busy}
          press={() => run(user ? "reviewLogout" : "logout")}
        />
      </Shell>
    );
  if (account && completed)
    return (
      <Shell setup brand back={() => finish(false)}>
        <View style={{ gap: 14 }}>
          <Print id="success" label="You’re signed in" />
          <T style={{ textAlign: "center" }}>{account.email}</T>
          <T>
            Keep your budget on this phone or review a cloud copy before
            syncing.
          </T>
          {account.base ? (
            <View style={[s.split, s.tile]}>
              <T b style={s.fill}>
                Set up cloud sync
              </T>
              <Switch
                accessibilityLabel="Set up cloud sync"
                value={cloudSetup}
                onValueChange={chooseCloud}
              />
            </View>
          ) : (
            <T>Sync is currently unavailable.</T>
          )}
          {cloudSetup && (
            <T>
              Next, compare your device and cloud copies. Nothing uploads until
              you confirm.
            </T>
          )}
          <MainButton
            auth
            title={cloudSetup ? "Review sync settings" : "Continue to Penny"}
            press={() => (cloudSetup ? finish(false) : start())}
          />
          <TextButton title="Account settings" press={() => finish(false)} />
          <Print id="cloud" max={228} />
        </View>
      </Shell>
    );
  if (account)
    return (
      <Shell setup title="Account & sync">
        <View style={s.row}>
          <Avatar size={50} />
          <View style={s.fill}>
            <H size={20}>{user?.nickname || user?.name || "Penny account"}</H>
            <T size={14} c={gray}>
              {account.email}
            </T>
          </View>
        </View>
        {!!user && (
          <Row
            small
            title="Find saved budgets"
            icon={HardDrive}
            press={() => {
              foundCopy(null);
              checkSaved(true);
            }}
          />
        )}
        {account.base && (
          <>
            <Strip
              title="Penny Cloud"
              color={2}
              Icon={Cloud}
              sub={automatic ? "Automatic sync on" : "Manual sync"}
            />
            <T size={14} c={gray}>
              {automatic
                ? syncStatus ||
                  "Checks every 30 seconds on Home. Pauses if both copies change."
                : "Compare your budget with the cloud before choosing what to sync."}
            </T>
            <Action
              title={
                busy
                  ? "Connecting…"
                  : remote
                    ? "Refresh comparison"
                    : "Check cloud copy"
              }
              disabled={busy}
              press={() => run("check")}
            />
            <Notice text={error} />
            {!!note && <T size={14}>{note}</T>}
            {remote && (
              <>
                <View style={s.panel}>
                  <T b>On this device</T>
                  <T size={14}>
                    {user
                      ? user.name + " · " + user.rows.length + " entries"
                      : "No local budget"}
                  </T>
                  <T b>In Penny Cloud</T>
                  <T size={14}>
                    {remote.budget
                      ? remote.budget.name +
                        " · " +
                        remote.budget.rows.length +
                        " entries · " +
                        new Date(remote.updated).toLocaleString()
                      : "No cloud budget yet"}
                  </T>
                </View>
                {user &&
                remote.budget &&
                JSON.stringify(user) === JSON.stringify(remote.budget) ? (
                  <T b>Both copies match.</T>
                ) : (
                  !confirm && (
                    <>
                      {!!user && (
                        <Action
                          light
                          disabled={busy}
                          title="Upload device budget"
                          press={() => ask("upload")}
                        />
                      )}
                      {!!remote.budget && (
                        <Action
                          light
                          disabled={busy}
                          title="Download cloud budget"
                          press={() => ask("download")}
                        />
                      )}
                    </>
                  )
                )}
                {confirm && (
                  <View style={s.panel}>
                    <T>
                      {confirm === "upload"
                        ? "Save your full budget, including notes, photo and chats? This replaces any Penny Cloud copy."
                        : "Replace the budget on this device with the cloud copy? Export local changes first."}
                    </T>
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
            {(automatic ||
              (user &&
                remote?.budget &&
                JSON.stringify(user) === JSON.stringify(remote.budget))) && (
              <View style={s.row}>
                <View style={s.fill}>
                  <T b>Automatic sync</T>
                  {!automatic && (
                    <T size={14} c={gray}>
                      Sync the full budget every 30 seconds on Home. Pause if
                      both copies change.
                    </T>
                  )}
                </View>
                <Switch
                  accessibilityLabel="Automatic sync"
                  value={automatic}
                  disabled={busy}
                  onValueChange={async (value) => {
                    try {
                      if (value) await enableSync(account, user);
                      else await put("sync", null);
                      auto(value);
                    } catch {
                      warn("Couldn’t change automatic sync.");
                    }
                  }}
                />
              </View>
            )}
            <View>
              {!!user && (
                <Row
                  small
                  title="Google Drive backup"
                  icon={HardDrive}
                  sub="Separate, manual snapshot"
                  press={() => go("Backup", { drive: true })}
                />
              )}
              <Row
                small
                title="Shared household"
                icon={Users}
                press={() => go("Household")}
              />
            </View>
          </>
        )}
        <View>
          <Row
            small
            title={user ? "Open budget" : "Start a budget"}
            icon={House}
            press={() => (user ? reset("Home") : nav.replace("Personal"))}
          />
          <Row
            small
            title="Sign out"
            icon={LogOut}
            press={() => !busy && run(user ? "reviewLogout" : "logout")}
          />
          <Row
            small
            title="Delete account"
            icon={LockKeyhole}
            press={() => !busy && nav.replace("Auth", { deletion: true })}
          />
        </View>
      </Shell>
    );
  const verify = ["verify", "second", "recover"].includes(mode);
  const heading = {
    login: "Welcome back",
    register: "Create account",
    verify: "Verify your email",
    second: "Verify sign in",
    forgot: "Forgot password?",
    recover: "Reset password",
  }[mode];
  const back = () => {
    if (busy) return;
    if (verify)
      switchMode(
        mode === "verify"
          ? "register"
          : mode === "recover"
            ? "forgot"
            : "login",
      );
    else if (mode !== p.mode && mode !== "login") switchMode("login");
    else nav.goBack();
  };
  return (
    <Shell setup brand back={back}>
      <View style={{ gap: 10 }}>
        {p.deletion && !note && (
          <T>Sign in to the account you want to delete.</T>
        )}
        <Print
          key={mode}
          id={mode === "second" ? "verify" : mode}
          label={heading}
          max={mode === "login" ? 254 : 328}
        />
        {mode === "forgot" && (
          <T style={{ textAlign: "center" }}>We’ll email you a reset code.</T>
        )}
        {verify ? (
          <>
            <T style={{ textAlign: "center" }}>Enter the code sent to</T>
            <T b style={{ textAlign: "center" }}>
              {email.trim()}
            </T>
            {clerk ? (
              <CodeBoxes value={code} set={enter} />
            ) : (
              <Field
                label="Email code"
                icon={Mail}
                value={code}
                set={enter}
                maxLength={10}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="10 characters"
              />
            )}
            <View style={s.split}>
              <TextButton title="Resend code" disabled={busy} press={resend} />
              <TextButton title="Change email" disabled={busy} press={back} />
            </View>
          </>
        ) : (
          <Field
            label="Email address"
            icon={Mail}
            value={email}
            set={type}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
        )}
        {!["forgot", "verify", "second"].includes(mode) && pass}
        {mode === "recover" && (
          <Field
            label="Confirm password"
            icon={LockKeyhole}
            secure
            value={repeat}
            set={repeatPassword}
            maxLength={128}
          />
        )}
        {mode === "register" && (
          <T size={14} c={gray}>
            10 characters or more
          </T>
        )}
        {mode === "login" && (
          <TextButton
            title="Forgot password?"
            disabled={busy}
            press={() => switchMode("forgot")}
          />
        )}
        <Notice text={error} />
        {!!note && <T>{note}</T>}
        <MainButton
          auth
          title={busy ? "Connecting…" : labels[mode]}
          disabled={busy}
          press={() => run(mode)}
        />
        {provider && mode === "login" && (
          <TextButton
            title={
              legacy ? "Other sign-in options" : "Use an older Penny account"
            }
            disabled={busy}
            press={() => {
              setLegacy(!legacy);
              switchMode("login");
            }}
          />
        )}
        {provider && !legacy && ["login", "register"].includes(mode) && (
          <>
            <MainButton
              light
              title="Continue with Google"
              disabled={busy}
              press={() => social("oauth_google")}
            />
            <MainButton
              light
              title="Continue with Apple"
              disabled={busy}
              press={() => social("oauth_apple")}
            />
          </>
        )}
        {mode === "login" ? (
          <>
            <TextButton
              title="Create account"
              disabled={busy}
              press={() => {
                setLegacy(false);
                switchMode("register");
              }}
            />
            {!user && (
              <MainButton
                light
                title="Continue as guest"
                press={start}
                disabled={busy}
              />
            )}
          </>
        ) : (
          <TextButton
            title="Back to sign in"
            disabled={busy}
            press={() => switchMode("login")}
          />
        )}
        {provider && mode === "login" && (legacy || !!error) && (
          <TextButton
            title={
              legacy ? "Back to sign in" : "Sign in with an older Penny account"
            }
            disabled={busy}
            press={() => {
              switchMode("login");
              setLegacy(!legacy);
            }}
          />
        )}
        {mode !== "login" && (
          <Print
            id={
              { register: "books", forgot: "sleep", recover: "rainbow" }[
                mode
              ] || "cat"
            }
            max={240}
          />
        )}
      </View>
    </Shell>
  );
}
