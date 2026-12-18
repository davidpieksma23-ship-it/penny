import { encode, decode } from "./wallet.js";
import { isBudget } from "./cloud.js";

// Never use a rotating session token as the key for an email/password account.
export function recoveryKey(a) {
  return (
    "return:" +
    JSON.stringify([
      a.base,
      a.clerk ? a.token : "email",
      a.email.trim().toLowerCase(),
    ])
  );
}
export function sameSync(config, a) {
  return (
    config?.base === a.base &&
    config.email === a.email &&
    config.subject === (a.clerk ? a.token : undefined)
  );
}
export async function beforeLogout(a, user, get, put) {
  const sync = await get("sync"),
    key = recoveryKey(a);
  if (user) {
    const record = {
      budget: encode(user),
      saved: Date.now(),
      sync: sameSync(sync, a) ? sync : null,
    };
    await put(key, record);
    if (JSON.stringify(await get(key)) !== JSON.stringify(record))
      throw Error("Couldn’t verify the backup. You’re still signed in.");
  }
  await put("lastLogin", { email: a.email, clerk: !!a.clerk });
}
export function checkedCopy(remote) {
  if (
    !remote ||
    !Number.isSafeInteger(remote.revision) ||
    remote.revision < 0 ||
    !(remote.budget === null ? remote.revision === 0 : isBudget(remote.budget))
  )
    throw Error("Cannot verify cloud copy");
  return remote;
}

export function sameBudget(left, right) {
  return (
    !!left &&
    !!right &&
    JSON.stringify(encode(left)) === JSON.stringify(encode(right))
  );
}

// Only write against the exact revision reviewed by the account holder.
export async function backupBeforeLogout(user, reviewed, upload) {
  checkedCopy(reviewed);
  if (!isBudget(user)) throw Error("Couldn’t verify your phone budget.");
  if (sameBudget(user, reviewed.budget)) return;
  const saved = await upload({ budget: user, revision: reviewed.revision });
  if (saved?.revision !== reviewed.revision + 1)
    throw Error("Backup not confirmed. You’re still signed in.");
}

export async function recover(a, user, get, cloud) {
  let snapshot,
    invalid = false;
  const copies = [];
  if (user) copies.push({ budget: user, from: "This phone", local: true });
  try {
    snapshot = await get(recoveryKey(a));
    if (snapshot?.budget) {
      const saved = decode(snapshot.budget);
      if (!isBudget(saved)) throw Error("Invalid checkpoint");
      if (sameBudget(user, saved)) copies[0].sync = snapshot.sync;
      else
        copies.push({
          budget: saved,
          from: "Last sign-out",
          sync: snapshot.sync,
          saved: snapshot.saved,
        });
    }
  } catch {
    invalid = true;
  }
  let offline = false;
  try {
    const remote = checkedCopy(await cloud(a));
    if (remote.budget) {
      const match = copies.find((c) => sameBudget(c.budget, remote.budget));
      if (match) match.inCloud = true;
      else
        copies.push({
          budget: remote.budget,
          from: "Penny Cloud",
          saved: remote.updated,
        });
    }
  } catch {
    offline = true;
  }
  if (!copies.length) {
    if (offline || invalid) throw Error("Cannot verify saved budgets");
    return { empty: true };
  }
  return { copies, offline, invalid };
}

// A cloud copy wins on a fresh install. A verified unchanged cloud baseline
// allows newer offline edits to upload without losing them at sign-in.
export async function signInPlan(result, digest) {
  const copies = result.copies || [];
  const phone =
    copies.find((c) => c.local) ||
    copies.find((c) => c.from === "Last sign-out");
  const cloud = copies.find((c) => c.inCloud || c.from === "Penny Cloud");
  if (!cloud || !phone || phone === cloud) return { chosen: cloud || phone };
  const base = phone.sync?.hash;
  if (base && base === (await digest(cloud.budget)))
    return { chosen: phone, baseline: cloud };
  if (base && base !== (await digest(phone.budget)))
    return { chosen: phone, conflict: true };
  return { chosen: cloud, previous: phone };
}

export async function deletePennyAccount(
  account,
  { get, put, api, password, clearSession, clearBudget },
) {
  const key = recoveryKey(account);
  const owner = await get("budgetOwner");
  const last = await get("lastLogin");
  const matchingLogin =
    last &&
    last.email.toLowerCase() === account.email.toLowerCase() &&
    !!last.clerk === !!account.clerk;
  // An unlinked local budget could belong to someone else on this phone.
  await api("delete", account.clerk ? { confirm: true } : { password });
  await clearSession();
  await put(key, null);
  if ((await get("beforeRestoreOwner")) === key) {
    await put("beforeRestore", null);
    await put("beforeRestoreOwner", null);
  }
  if (matchingLogin) await put("lastLogin", null);
  if (owner === key) {
    await clearBudget();
    await put("budgetOwner", null);
  }
}
