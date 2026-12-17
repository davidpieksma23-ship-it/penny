import test from "node:test";
import assert from "node:assert/strict";
import { threads } from "./chat.js";
import { driveBackup, uploadPortrait, removePortrait } from "./providers.mjs";
import { example } from "./data.js";
import { isBudget } from "./cloud.js";
import { encode, decode } from "./wallet.js";

test("restore more than 20 turns and earlier Penny conversations in order", () => {
  const rows = Array.from({ length: 42 }, (_, i) => ({
    thread: i % 2 ? "a" : "b",
    question: String(i),
    answer: "Hi",
    date: "2026-11-11",
  })).reverse();
  rows.push({ question: "Earlier", answer: "Hello", date: "2026-11-10" });
  const db = decode(encode({ ...example(), conversations: rows }));
  assert.ok(isBudget(db));
  const chats = threads(db.conversations);
  assert.equal(chats.size, 3);
  assert.equal(chats.get("a").length, 21);
  assert.equal(chats.get("a")[0].question, "1");
  assert.equal(chats.get("previous")[0].question, "Earlier");
  assert.equal(isBudget({ ...db, conversations: [null] }), false);
});
test("Drive snapshot is private, checks revisions and validates restores", async () => {
  let files = [],
    budget = example();
  const call = (data) =>
    driveBackup("secret", "abc", data, async (url, options) => {
      assert.equal(options.headers.Authorization, "Bearer secret");
      if (url.includes("spaces=")) {
        assert.match(url, /spaces=appDataFolder/);
        return Response.json({ files });
      }
      if (url.includes("alt=media")) return Response.json(budget);
      assert.equal(options.method, files.length ? "PATCH" : "POST");
      if (!files.length) assert.match(options.body, /appDataFolder/);
      files = [{ id: "id", modifiedTime: "now", size: 400 }];
      return Response.json(files[0]);
    });
  assert.equal((await call({ action: "check" })).updated, null);
  await call({ action: "save", budget, updated: null });
  await assert.rejects(call({ action: "save", budget, updated: null }));
  await call({ action: "save", budget, updated: "now" });
  assert.equal((await call({ action: "restore" })).budget.name, budget.name);
  budget = {};
  await assert.rejects(call({ action: "restore" }));
});
test("only private portraits and exact owner deletion", async () => {
  await uploadPortrait("key", "owner", "photo", async (url, { body }) => {
    assert.equal(body.get("isPrivateFile"), "true");
    assert.equal(body.get("fileName"), "owner.jpg");
    return Response.json({ fileId: "a" });
  });
  const deleted = [];
  await removePortrait("key", "owner", async (url, opt) => {
    if (opt.method === "DELETE") {
      deleted.push(url);
      return new Response(null, { status: 204 });
    }
    return Response.json(
      ["other", "owner"].map((id) => ({
        filePath: "/penny/avatars/" + id + ".jpg",
        fileId: id,
      })),
    );
  });
  assert.deepEqual(deleted, ["https://api.imagekit.io/v1/files/owner"]);
});
