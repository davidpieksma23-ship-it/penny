import { useIdentity } from "./Identity";
import React, { useState, useEffect } from "react";
import { Platform } from "react-native";
import { File } from "expo-file-system";
import * as Picker from "expo-document-picker";
import { request, isBudget } from "./cloud";
import { session, get, put } from "./storage";
import { encode, decode } from "./wallet";
import { Shell, Action, Link, T, Notice, Section, useApp, gray } from "./ui";
export function Backup() {
  const identity = useIdentity();
  async function connect() {
    if (!identity?.account) return go("Auth");
    wait(true);
    warn("");
    setDrive(null);
    show(null);
    try {
      if (await identity.connectDrive()) await sync("check");
    } catch {
      warn(
        "Couldn’t connect Google Drive. Check account permissions and try again.",
      );
    } finally {
      wait(false);
    }
  }
  const { db, replaceBudget, reset, p, go } = useApp();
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
  async function sync(action) {
    wait(true);
    warn("");
    show(null);
    ask(false);
    try {
      const auth = JSON.parse(await session.get());
      if (!auth?.clerk)
        throw Error("Sign in with Google to use Drive backups.");
      if (action !== "check" && drive?.owner !== auth.token)
        throw Error("Account changed. Check the backup again.");
      const result = await request(
        auth.base,
        "drive",
        {
          action,
          ...(action === "save" ? { budget: db, updated: drive.updated } : {}),
        },
        auth.token,
      );
      if (action === "restore") {
        if (!isBudget(result.budget)) throw Error("Invalid backup.");
        show(decode(encode(result.budget)));
      } else setDrive({ ...result, owner: auth.token, email: auth.email });
    } catch (e) {
      warn(e.message);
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
      await put("beforeRestore", old);
      if (JSON.stringify(await get("beforeRestore")) !== JSON.stringify(old))
        throw Error();
      await put("sync", null);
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
    <Shell setup title={p.drive ? "Google Drive backup" : "Restore budget"}>
      {p.drive ? (
        <>
          <T>
            Save a private copy in the Google Drive linked to your Penny
            account. Backups include your full budget, notes, saved chats and
            profile photo.
          </T>
          {identity?.googleEmail && <T b>{identity.googleEmail}</T>}
          <Action
            light
            title={
              identity?.googleEmail
                ? "Update Google permissions"
                : identity?.account
                  ? "Connect Google"
                  : "Sign in to connect Google"
            }
            disabled={busy}
            press={connect}
          />
          <Action
            title="Check Google Drive"
            disabled={busy}
            press={() => sync("check")}
          />
          {!!error && (
            <Link title="Account & sign-in" press={() => go("Auth")} />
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
          <T>
            Use a JSON export you trust. You can inspect it before replacing
            this budget.
          </T>
          <Action title="Choose Penny JSON" disabled={busy} press={choose} />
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
      <Notice text={error} />
    </Shell>
  );
}
