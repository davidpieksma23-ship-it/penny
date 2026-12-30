import { exportText } from "./exportText";
import { Strip } from "./Paper";
import { HardDrive, Upload, Download } from "lucide-react-native";
import { Row } from "./ui";
import { useIdentity } from "./Identity";
import React, { useState, useEffect } from "react";
import { Platform, View } from "react-native";
import { File } from "expo-file-system";
import * as Picker from "expo-document-picker";
import { request, isBudget } from "./cloud";
import { session, get, put } from "./storage";
import { encode, decode } from "./wallet";
import { Shell, Action, Link, T, Notice, Section, useApp, gray } from "./ui";
export function Backup() {
  const identity = useIdentity();
  async function connect() {
    if (!identity?.account) {
      const account = JSON.parse(await session.get().catch(() => null));
      if (account && !account.clerk && account.expires > Date.now()) {
        warn(
          "This older Penny sign-in supports Penny Cloud. Use a manual file in Backup & restore or sign in with Google from Account & sync.",
        );
        return;
      }
      return go("Auth");
    }
    wait(true);
    warn("");
    setDrive(null);
    show(null);
    try {
      const id = await identity.connectDrive();
      if (id) await sync("check", id);
      else warn("Permission request cancelled. No backup was changed.");
    } catch (e) {
      warn(
        e.message === "verification"
          ? "Google didn’t verify this connection. Try again with the same account."
          : e.status === 422 || e.status === 400
            ? "Drive permission couldn’t be requested for this app. Save a file manually for now."
            : "Unable to finish Google authorization. Try again or save a file manually.",
      );
    } finally {
      wait(false);
    }
  }
  const { db, replaceBudget, reset, p, go, demo } = useApp();
  const [copy, show] = useState(null),
    [previous, remember] = useState(null),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    get("beforeRestore")
      .then((record) => {
        if (record) {
          const old = decode(record);
          if (isBudget(old)) remember(old);
        }
      })
      .catch(() => warn("Could not open the previous snapshot."));
  }, []);
  const [drive, setDrive] = useState(null),
    [confirm, ask] = useState(false);
  async function manual() {
    wait(true);
    warn("");
    try {
      await exportText(
        "Penny-backup-" + new Date().toISOString().slice(0, 10) + ".json",
        JSON.stringify(db),
        "application/json",
      );
    } catch {
      warn("Couldn’t share the backup file. Check available storage.");
    } finally {
      wait(false);
    }
  }
  async function sync(action, googleId = identity?.googleId) {
    wait(true);
    warn("");
    show(null);
    ask(false);
    try {
      const auth = identity?.account || JSON.parse(await session.get());
      if (!auth?.clerk)
        throw Error("Sign in with Google to use Drive backups.");
      if (
        action !== "check" &&
        (drive?.owner !== auth.token || drive.googleId !== googleId)
      )
        throw Error("Account changed. Check the backup again.");
      const result = await request(
        auth.base,
        "drive",
        {
          action,
          googleId,
          ...(action === "save" ? { budget: db, updated: drive.updated } : {}),
        },
        auth.token,
      );
      if (action === "restore") {
        if (!isBudget(result.budget)) throw Error("Invalid backup.");
        show(decode(encode(result.budget)));
      } else setDrive({ ...result, owner: auth.token, googleId });
    } catch (e) {
      warn(
        identity?.googleId &&
          e.message === "Connect a Google account to use Drive backups."
          ? "Google is linked, but Penny couldn’t get Drive access. Renew permission or use a manual file."
          : e.message,
      );
      setDrive(null);
    } finally {
      wait(false);
    }
  }
  async function choose() {
    warn("");
    show(null);
    try {
      const selection = await Picker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (selection.canceled) return;
      const f = selection.assets[0];
      if (f.size > 8 * 1024 * 1024)
        return warn("Select a JSON file under 8 MB.");
      const text =
        Platform.OS === "web"
          ? await f.file.text()
          : await new File(f.uri).text();
      const data = JSON.parse(text);
      if (!isBudget(data)) throw Error();
      show(decode(encode(data)));
    } catch {
      warn(
        "Could not validate this file. Choose a Penny JSON export. Your budget is unchanged.",
      );
    }
  }
  async function restore() {
    wait(true);
    try {
      const old = encode(db);
      await put("beforeRestoreOwner", null);
      await put("beforeRestore", old);
      if (JSON.stringify(await get("beforeRestore")) !== JSON.stringify(old))
        throw Error();
      await put("beforeRestoreOwner", await get("budgetOwner"));
      await put("sync", { ...(await get("sync")), paused: true });
      await replaceBudget({
        ...copy,
        remind: false,
        payPing: false,
        weekPing: false,
        wishPing: false,
        hidden: true,
      });
      reset("Home");
    } catch {
      warn(
        "Could not complete the restore. Check available storage and your sync preferences.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Shell setup title={p.drive ? "Google Drive backup" : "Backup & restore"}>
      {!demo && !p.drive && (
        <Action light title="Find saved budgets" press={() => go("Auth", { findCopies: true })} />
      )}
      {p.drive ? (
        <>
          <Strip
            Icon={HardDrive}
            color={4}
            title={
              drive
                ? "Drive connected"
                : identity?.googleEmail
                  ? "Google account"
                  : "Private backup"
            }
            sub={identity?.googleEmail || "Use your own Google Drive"}
          />
          <T size={14} c={gray}>
            Backups include your budget, notes, chats and photo. Only Penny can
            open its private Drive folder.
          </T>
          {!drive && (
            <Action
              title={
                busy
                  ? "Checking…"
                  : !identity?.account
                    ? "Connect Google"
                    : identity.googleId
                      ? "Check backup"
                      : "Allow Drive access"
              }
              disabled={busy}
              press={() => (identity?.googleId ? sync("check") : connect())}
            />
          )}
          <Notice text={error} />
          {identity?.googleId && (
            <Link
              title="Renew Drive permission"
              press={() => !busy && connect()}
            />
          )}
          {drive && (
            <>
              <T>
                {drive.updated
                  ? "Last backup · " + new Date(drive.updated).toLocaleString()
                  : "No backup yet"}
              </T>
              {confirm && <T>This replaces your previous Drive backup.</T>}
              <Action
                title={confirm ? "Replace Drive backup" : "Back up now"}
                disabled={busy}
                press={() =>
                  drive.updated && !confirm ? ask(true) : sync("save")
                }
              />
              {confirm && <Link title="Cancel" press={() => ask(false)} />}
              {!!drive.updated && (
                <Action
                  light
                  title="Review Drive backup"
                  disabled={busy}
                  press={() => sync("restore")}
                />
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Row
            title="Google Drive backup"
            icon={HardDrive}
            press={() => go("Backup", { drive: true })}
          />
          <View>
            <Section title="Manual backup" />
            <T size={14} c={gray}>
              This file is unencrypted. Choose a private folder in Drive or on
              your device.
            </T>
            <Row
              small
              title={
                Platform.OS === "web"
                  ? "Download backup file"
                  : "Share backup file"
              }
              icon={Upload}
              press={() => !busy && manual()}
            />
            <Row
              small
              title="Restore from file"
              icon={Download}
              press={() => !busy && choose()}
            />
          </View>
          <T size={14}>
            Only restore a trusted Penny JSON file. Review the contents before
            replacing your budget.
          </T>
          {!!previous && (
            <Action
              title="Review previous device budget"
              disabled={busy}
              press={() => {
                warn("");
                show(previous);
              }}
            />
          )}
        </>
      )}
      {copy && (
        <>
          <Section title="Review replacement" />
          <T b>
            {copy.name} · {copy.currency}
          </T>
          <T>
            {copy.rows.length} transactions · {copy.goals.length} goals ·{" "}
            {copy.bills.length} bills
          </T>
          <T c={gray}>
            This replaces all local budget data. One previous copy stays on this
            device until the next restore. Automatic sync and reminders turn
            off, and Home amounts are hidden. Your cloud copy is unchanged.
          </T>
          <Action
            title="Replace device budget"
            disabled={busy}
            press={restore}
          />
          <Link title="Cancel restore" press={() => show(null)} />
        </>
      )}
      {!p.drive && <Notice text={error} />}
    </Shell>
  );
}
