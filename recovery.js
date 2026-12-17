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
export async function recover(a, user, get, cloud) {
  const snapshot = await get(recoveryKey(a));
  if (user) return { local: true, sync: snapshot?.sync };
  if (snapshot?.budget) {
    const budget = decode(snapshot.budget);
    if (isBudget(budget))
      return { budget, from: "this phone", sync: snapshot.sync };
  }
  const remote = await cloud(a);
  if (
    !remote ||
    !Number.isInteger(remote.revision) ||
    (remote.budget != null && !isBudget(remote.budget))
  )
    throw Error("Cannot verify cloud copy");
  return remote.budget
    ? { budget: remote.budget, from: "Penny Cloud" }
    : { empty: true };
}
