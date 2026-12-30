import * as SQLite from "expo-sqlite";
import * as Secure from "expo-secure-store";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { migrate } from "./data";
import { encode, decode } from "./wallet";

let opening;
async function open() {
  const db = await SQLite.openDatabaseAsync("penny-v3.db");
  let key = await Secure.getItemAsync("penny.key");
  if (!key) {
    key = Array.from(await Crypto.getRandomBytesAsync(32), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    await Secure.setItemAsync("penny.key", key, {
      keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
  await db.execAsync(`PRAGMA key = "x'${key}'"`);
  if (!(await db.getFirstAsync("PRAGMA cipher_version"))?.cipher_version)
    throw Error("Encrypted storage requires a native build.");
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS local (id TEXT PRIMARY KEY, body TEXT NOT NULL)",
  );
  await db.runAsync("DELETE FROM local WHERE id=?", "guardApps");
  return db;
}
const database = () => (opening ??= open());
export async function get(id) {
  const row = await (
    await database()
  ).getFirstAsync("SELECT body FROM local WHERE id=?", id);
  return row ? JSON.parse(row.body) : null;
}
export async function put(id, value) {
  await (
    await database()
  ).runAsync(
    "INSERT OR REPLACE INTO local VALUES (?,?)",
    id,
    JSON.stringify(value),
  );
}
export const session = {
  get: () => Secure.getItemAsync("penny.session"),
  save: (s) =>
    s
      ? Secure.setItemAsync("penny.session", s)
      : Secure.deleteItemAsync("penny.session"),
};
export async function loadBudget() {
  const record = await get("budget");
  if (record) return decode(record);
  const [[, v], [, old]] = await AsyncStorage.multiGet(["penny:2", "paytin:1"]);
  if (!v && !old) return null;
  const data = v ? JSON.parse(v) : migrate(JSON.parse(old));
  // Keep both legacy sources in encrypted storage when an earlier Paytin
  // upgrade left two versions of the history on disk.
  const original = { penny: v, paytin: old };
  await put("legacy", original);
  if (JSON.stringify(await get("legacy")) !== JSON.stringify(original))
    throw Error("Legacy backup failed");
  const snapshot = encode(data);
  await put("budget", snapshot);
  const check = await get("budget");
  if (JSON.stringify(check) !== JSON.stringify(snapshot))
    throw Error("Migration failed");
  const verified = decode(check);
  if (JSON.stringify(encode(verified)) !== JSON.stringify(snapshot))
    throw Error("Migration mismatch");
  await AsyncStorage.multiRemove(["penny:2", "paytin:1"]);
  return verified;
}
