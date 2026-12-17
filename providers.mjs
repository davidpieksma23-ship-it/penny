import { isBudget } from "./cloud.js";
export async function driveBackup(token, owner, data, transport = fetch) {
  const name = "penny-" + owner + ".json";
  const api = "https://www.googleapis.com/";
  async function call(path, options = {}) {
    const result = await transport(api + path, {
      ...options,
      headers: { Authorization: "Bearer " + token, ...options.headers },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) {
      const body = await result.json().catch(() => null);
      const disabled =
        body?.error?.details?.some((d) => d.reason === "SERVICE_DISABLED") ||
        body?.error?.errors?.some((e) => e.reason === "accessNotConfigured");
      throw Object.assign(Error("Drive unavailable"), {
        status: result.status,
        disabled,
      });
    }
    return result.json();
  }
  const query = new URLSearchParams({
    spaces: "appDataFolder",
    q: "name = '" + name + "' and trashed = false",
    fields: "files(id,modifiedTime,size)",
    orderBy: "modifiedTime desc",
    pageSize: "1",
  });
  const { files } = await call("drive/v3/files?" + query);
  const file = files[0];
  if (data.action === "check") return { updated: file?.modifiedTime || null };
  if (data.action === "restore") {
    if (!file || Number(file.size) > 4194304) throw Error("Missing backup");
    const budget = await call(
      "drive/v3/files/" + encodeURIComponent(file.id) + "?alt=media",
    );
    if (!isBudget(budget)) throw Error("Invalid backup");
    return { budget };
  }
  if (
    data.action !== "save" ||
    !isBudget(data.budget) ||
    (file?.modifiedTime || null) !== data.updated
  )
    throw Error("Recheck backup");
  const boundary = "penny-" + crypto.randomUUID();
  const meta = file ? { name } : { name, parents: ["appDataFolder"] };
  const body =
    [meta, data.budget]
      .map(
        (x) =>
          "--" +
          boundary +
          "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
          JSON.stringify(x) +
          "\r\n",
      )
      .join("") +
    "--" +
    boundary +
    "--\r\n";
  const saved = await call(
    "upload/drive/v3/files" +
      (file ? "/" + encodeURIComponent(file.id) : "") +
      "?uploadType=multipart&fields=modifiedTime",
    {
      method: file ? "PATCH" : "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body,
    },
  );
  return { updated: saved.modifiedTime };
}

export async function uploadPortrait(key, owner, photo, transport = fetch) {
  const form = new FormData();
  form.set("file", photo);
  form.set("fileName", owner + ".jpg");
  form.set("folder", "/penny/avatars");
  form.set("useUniqueFileName", "false");
  form.set("isPrivateFile", "true");
  const response = await transport(
    "https://upload.imagekit.io/api/v1/files/upload",
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(key + ":").toString("base64"),
      },
      body: form,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok || !(await response.json()).fileId)
    throw Error("Upload failed");
  return { uploaded: true };
}

export async function removePortrait(key, owner, transport = fetch) {
  const path = "/penny/avatars/" + owner + ".jpg";
  const root = "https://api.imagekit.io/v1/files";
  const opts = () => ({
    headers: {
      Authorization: "Basic " + Buffer.from(key + ":").toString("base64"),
    },
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  const list = await transport(
    root +
      "?" +
      new URLSearchParams({ path: "/penny/avatars/", name: owner + ".jpg" }),
    opts(),
  );
  if (!list.ok) throw Error("Could not check portrait");
  for (const file of await list.json()) {
    if (file.filePath !== path) continue;
    const res = await transport(root + "/" + encodeURIComponent(file.fileId), {
      ...opts(),
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) throw Error("Could not remove portrait");
  }
}
