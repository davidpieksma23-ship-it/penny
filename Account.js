import { LegalLinks } from "./LegalScreens";
import { Penny } from "./Penny";
import { DeleteAccount } from "./DeleteAccount";
import { reminders } from "./reminder";
import {
  beforeLogout,
  deletePennyAccount,
  recoveryKey,
  recover,
  sameSync,
  signInPlan,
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
import { Switch, NativeModules } from "react-native";
import { white } from "./ui";
import { encode } from "./wallet";
import { enableSync, digest, belongsToAccount, syncOnce } from "./sync";
import React, { useState, useEffect } from "react";
import { ActivityIndicator, View, Modal, Platform } from "react-native";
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
    [repeat, repeatPassword] = useState("");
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
  const { p, draft, resume, syncStatus, user, replaceBudget, reset, go, nav } =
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
              !x?.paused &&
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
            .then((x) =>
              auto(!x?.paused && x?.base === a.base && x?.email === a.email),
            )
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
    (async () => {
      const own = !user || (await belongsToAccount(account));
      const result = await recover(account, own ? user : null, get, (a) =>
        request(a.base, "budget", null, a.token),
      );
      if (!active) return;
      if (checkingSaved) {
        foundCopy(result);
        return;
      }
      const plan = await signInPlan(result, digest);
      if (!active) return;
      const copy = plan.chosen;
      if (user && (!own || (copy && !copy.local))) {
        const key = own ? "beforeRestore" : await get("budgetOwner");
        const target = key || "beforeRestore";
        const previous =
          own || !key
            ? encode(user)
            : { budget: encode(user), saved: Date.now() };
        if (target === "beforeRestore") await put("beforeRestoreOwner", null);
        await put(target, previous);
        if (JSON.stringify(await get(target)) !== JSON.stringify(previous))
          throw Error("Device backup failed");
        if (target === "beforeRestore")
          await put("beforeRestoreOwner", await get("budgetOwner"));
      }
      if (!active) return;
      const config = await get("sync");
      if (!active) return;
      if (account.clerk) await session.save(JSON.stringify(account));
      if (!active) return;
      if (copy && !copy.local) await replaceBudget(copy.budget);
      if (!copy && !own) await replaceBudget(null);
      if (
        plan.conflict ||
        (sameSync(config, account) && config.paused) ||
        copy?.sync?.paused
      ) {
        await put("sync", {
          ...copy?.sync,
          ...config,
          base: account.base,
          email: account.email,
          subject: account.clerk ? account.token : undefined,
          paused: true,
        });
      } else if (result.offline && sameSync(copy?.sync, account)) {
        await put("sync", copy.sync);
      } else {
        await enableSync(
          account,
          plan.baseline?.budget ||
            (copy?.inCloud || copy?.from === "Penny Cloud"
              ? copy.budget
              : null),
        );
      }
      await put("budgetOwner", recoveryKey(account));
      if (copy) reset("Home");
      else
        nav.replace(
          (own && draft?.step) || "Personal",
          own ? draft?.params : undefined,
        );
    })().catch(() => {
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
    attempt,
    p.deletion,
  ]);
  async function resumeSaved(copy) {
    if (busy || !found?.copies?.includes(copy)) return;
    wait(true);
    try {
      if (!copy.local) await replaceBudget(copy.budget);
      if (found.copies.length > 1) {
        if (copy.inCloud || copy.from === "Penny Cloud")
          await enableSync(account, copy.budget);
        else
          await put("sync", {
            base: account.base,
            email: account.email,
            subject: account.clerk ? account.token : undefined,
            paused: true,
          });
      }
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
          say("Checking your saved budget…");
        }
        return;
      }
      if (account) {
        let checkpoint = user;
        if (action === "reviewLogout") {
          setLeaving({ checking: true });
          try {
            const status = await syncOnce(
              account,
              user,
              async (value) => {
                await replaceBudget(value);
                checkpoint = value;
              },
              async () => true,
            );
            if (status !== "Backed up to Penny Cloud") {
              setLeaving({ failed: true });
              warn(status);
              return;
            }
            setLeaving(null);
            action = "logout";
          } catch {
            setLeaving({ failed: true });
            return;
          }
        }
        if (action === "logout") {
          await beforeLogout(
            account,
            checkpoint && (await belongsToAccount(account)) ? checkpoint : null,
            get,
            put,
          );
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
          await deletePennyAccount(account, {
            get,
            put,
            api,
            password,
            clearSession: async () => {
              await clear();
              if (clerk) await clerk.logout().catch(() => {});
            },
            clearBudget: async () => {
              await replaceBudget(null);
              await NativeModules.PennyMessages?.clearDrafts?.().catch(() => {});
              resume(null);
              await reminders([], 9).catch(() => {});
            },
          });
          type("");
          secret("");
          reset("AccountDeleted");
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
          await enableSync(account, user);
          auto(true);
          review({ ...result, budget: user });
          ask("");
          say("Device budget uploaded.");
          return;
        }
        if (action === "download") {
          await replaceBudget(remote.budget);
          await enableSync(account, remote.budget);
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
        say("Checking your saved budget…");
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
  if (account === undefined)
    return (
      <Shell setup title="Account">
        <T>Checking session…</T>
      </Shell>
    );
  if (account && p.deletion)
    return (
      <DeleteAccount
        key={account.email}
        email={account.email}
        passwordField={!account.clerk && pass}
        busy={busy}
        error={error}
        clearError={() => warn("")}
        submit={() => run("delete")}
      />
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
        ) : null}
        <T>Signing out keeps your budget on this phone.</T>
        {!leaving.checking && (
          <Link
            title="Sign out without uploading"
            disabled={busy}
            press={() => run("logout")}
          />
        )}
        <Link title="Cancel" disabled={busy} press={() => setLeaving(null)} />
        <Notice text={error} />
      </Shell>
    );
  if (account && !checkingSaved && (!user || completed)) {
    return (
      <Shell setup title={found?.failed ? "Signing in" : ""}>
        {found?.failed ? (
          <>
            <T>
              Couldn’t verify your budget. Your saved data hasn’t been replaced.
            </T>
            <Action title="Try again" press={() => retryLookup(attempt + 1)} />
            <Link
              title="Sign out"
              disabled={busy}
              press={() => run("logout")}
            />
            <Notice text={error} />
          </>
        ) : (
          <View
            accessibilityLiveRegion="polite"
            style={{
              flexGrow: 1,
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              paddingBottom: 50,
            }}
          >
            <H size={36}>PENNY</H>
            <View
              style={{
                width: 174,
                height: 174,
                borderRadius: 87,
                overflow: "hidden",
                backgroundColor: "#ffeba1",
                justifyContent: "center",
              }}
            >
              <Penny size={156} mood="happy" still />
            </View>
            <H>Signing in</H>
            <T>Opening your budget…</T>
            <ActivityIndicator
              accessibilityLabel="Loading budget"
              size="large"
              color="#ff711f"
            />
          </View>
        )}
      </Shell>
    );
  }
  if (account && checkingSaved)
    return (
      <Shell setup title="Saved budgets" back={() => checkSaved(false)}>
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
                  "Backs up after edits and checks for updates while Penny is open."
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
                      Back up edits while Penny is open. Pause if both copies
                      change.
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
                      else
                        await put("sync", {
                          ...(await get("sync")),
                          paused: true,
                        });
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
        {["login", "register"].includes(mode) && (
          <T size={14} c={gray}>
            Signing in automatically backs up your budget, saved chats and
            profile to Penny Cloud.
          </T>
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
        {["register", "login"].includes(mode) && <LegalLinks />}
        <Notice text={error} />
        {!!note && <T>{note}</T>}
        <MainButton
          auth
          title={busy ? "Connecting…" : labels[mode]}
          disabled={busy}
          press={() => run(mode)}
        />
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
                press={() =>
                  nav.replace(draft?.step || "Personal", draft?.params)
                }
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
