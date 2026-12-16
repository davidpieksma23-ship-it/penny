import React, { useState, useEffect } from "react";
import { Platform } from "react-native";
import { File } from "expo-file-system";
import * as Picker from "expo-document-picker";
import { isBudget } from "./cloud";
import { get, put } from "./storage";
import { encode, decode } from "./wallet";
import { Shell, Action, Link, T, Notice, Section, useApp, gray } from "./ui";
export function Backup() {
  const { db, replaceBudget, reset } = useApp();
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
    <Shell setup title="Restore budget">
      <T>
        Use a JSON export you trust. You can inspect it before replacing this
        budget.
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
