import { createHmac, randomUUID } from "node:crypto";
const root = "https://api.imagekit.io/v1/files";
export const validPhotoId = (id) =>
  typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
export function chatImages(env, transport = fetch) {
  const key = env.IMAGEKIT_PRIVATE_KEY?.trim(),
    endpoint = env.IMAGEKIT_URL_ENDPOINT?.trim().replace(/\/+$/, "");
  if (!key || !endpoint?.startsWith("https://")) return null;
  const folder = (owner) => "/penny/chat/" + owner;
  async function call(url, opts = {}) {
    const response = await transport(url, {
      ...opts,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Basic " + Buffer.from(key + ":").toString("base64"),
      },
    });
    if (!response.ok) throw Error("Image storage unavailable");
    return response;
  }
  return {
    async upload(owner, photo) {
      const id = randomUUID().replaceAll("-", "");
      const form = new FormData();
      for (const [k, v] of Object.entries({
        file: photo,
        fileName: id + ".jpg",
        folder: folder(owner),
        isPrivateFile: "true",
        useUniqueFileName: "false",
        overwriteFile: "false",
      }))
        form.set(k, v);
      const res = await call("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: form,
      });
      const file = await res.json();
      if (!file.fileId || file.filePath !== folder(owner) + "/" + id + ".jpg")
        throw Error("Unverified photo");
      return id;
    },
    url(owner, id) {
      if (!validPhotoId(id)) throw Error("Invalid photo");
      const path = folder(owner) + "/" + id + ".jpg";
      const expires = Math.floor(Date.now() / 1000) + 300;
      const signature = createHmac("sha1", key)
        // ImageKit signs the path relative to the endpoint, without the first slash.
        .update(path.slice(1) + expires)
        .digest("hex");
      return endpoint + path + "?ik-t=" + expires + "&ik-s=" + signature;
    },
    async remove(owner, id) {
      if (id && !validPhotoId(id)) throw Error("Invalid photo");
      const path = folder(owner) + "/";
      const query = new URLSearchParams({ path, limit: "100" });
      if (id) query.set("name", id + ".jpg");
      for (;;) {
        const files = await (await call(root + "?" + query)).json();
        const matches = files.filter(
          (f) =>
            f.filePath === path + f.name && (!id || f.name === id + ".jpg"),
        );
        if (!matches.length) return;
        for (let i = 0; i < matches.length; i += 5)
          await Promise.all(
            matches.slice(i, i + 5).map((f) =>
              call(root + "/" + encodeURIComponent(f.fileId), {
                method: "DELETE",
              }),
            ),
          );
        if (id || files.length < 100) return;
      }
    },
  };
}
