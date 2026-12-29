import { createHmac } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { recentTurns, appendSpeech, clarifyAmount, questionLimit } from "./chat.js";
import { example } from "./data.js";
import { request } from "./cloud.js";
import { signInPlan } from "./recovery.js";
import { createCoach, pennyServer } from "./server.mjs";
import { chatImages } from "./chatImages.mjs";

test("prior turns exclude retries, future messages, attachments and unanswered questions", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    question: String(i),
    answer: i === 7 ? "" : "reply",
    imageId: "secret",
  }));
  const history = recentTurns(rows, "10");
  assert.deepEqual(
    history.map((v) => v.question),
    ["3", "4", "5", "6", "8", "9"],
  );
  assert.ok(!JSON.stringify(history).includes("secret"));
});

test("sign-in opens cloud on reinstall, protects offline edits and pauses divergent copies", async () => {
  const phone = { local: true, budget: "local", sync: { hash: "base" } },
    cloud = { from: "Penny Cloud", budget: "remote" };
  const plan = (...copies) => signInPlan({ copies }, async (x) => x);
  assert.equal((await plan(cloud)).chosen, cloud);
  assert.equal((await plan(phone)).chosen, phone);
  assert.equal((await plan(phone, cloud)).conflict, true);
  assert.equal((await plan({ ...phone, budget: "base" }, cloud)).chosen, cloud);
  assert.equal((await plan(phone, { ...cloud, budget: "base" })).chosen, phone);
  assert.equal(
    (await plan({ local: true, budget: "guest" }, cloud)).previous.budget,
    "guest",
  );
});

test("private ImageKit upload, signed view, and deletion are owner scoped", async () => {
  const env = {
    IMAGEKIT_PRIVATE_KEY: "test",
    IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
  };
  let file, deleted;
  const images = chatImages(env, async (url, opts) => {
    if (opts.body) {
      assert.equal(opts.body.get("isPrivateFile"), "true");
      assert.equal(opts.body.get("folder"), "/penny/chat/alice");
      const name = opts.body.get("fileName");
      file = { name, fileId: "x", filePath: "/penny/chat/alice/" + name };
      return Response.json(file);
    }
    if (opts.method === "DELETE") {
      deleted = url;
      return Response.json({});
    }
    return Response.json([
      file,
      { ...file, fileId: "y", filePath: "/penny/chat/bob/" + file.name },
    ]);
  });
  const id = await images.upload("alice", "synthetic");
  assert.match(images.url("alice", id), /alice.*ik-t=\d+&ik-s=[a-f0-9]{40}$/);
  const url = new URL(images.url("alice", id));
  const expires = url.searchParams.get("ik-t");
  assert.equal(url.pathname, "/test/penny/chat/alice/" + id + ".jpg");
  assert.equal(
    url.searchParams.get("ik-s"),
    createHmac("sha1", "test")
      .update("penny/chat/alice/" + id + ".jpg" + expires)
      .digest("hex"),
  );
  assert.notEqual(images.url("alice", id), images.url("bob", id));
  assert.throws(() => images.url("alice", "../bob"));
  await images.remove("alice", id);
  assert.equal(deleted, "https://api.imagekit.io/v1/files/x");
  assert.equal(chatImages({}), null);
});

test("authenticated photo and guidance API only pass bounded message text and scoped photo to the coach", async (t) => {
  let code, owner, context, photo;
  const id = "a".repeat(32);
  const images = {
    upload: async (o) => {
      owner = o;
      return id;
    },
    url: (o, i) => {
      assert.equal(o, owner);
      return "https://images.example/" + i;
    },
  };
  const server = pennyServer(
    ":memory:",
    null,
    (_, v) => (code = v),
    async (input, url) => {
      context = JSON.parse(input);
      photo = url;
      return "Looks good";
    },
    null,
    null,
    images,
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const email = "image@example.org";
  await assert.rejects(request(base, "chat-photo", { id }), { status: 401 });
  await request(base, "register", { email, password: "sample password" });
  const { token } = await request(base, "verify", { email, code });
  const post = (path, body) => request(base, path, body, token);
  await assert.rejects(post("chat-photo", { photo: "bogus" }), { status: 400 });
  assert.deepEqual(
    await post("chat-photo", { photo: "data:image/jpeg;base64,/9j/AA==" }),
    { id },
  );
  const long = "Monthly costs and income. ".repeat(160) + "Food 3000";
  const history = Array(9).fill({
    question: long,
    answer: "500",
    note: "private",
  });
  const summary = {
    available: 500,
    daily: 50,
    days: 10,
    protected: 0,
    bills: 0,
    spent: 0,
    budget: 500,
    history,
    imageId: id,
  };
  await post("guidance", { question: "And now?", summary });
  assert.equal(context.summary.history.length, 6);
  assert.equal(context.summary.history.at(-1).question, long);
  await post("guidance", { question: long, summary });
  assert.equal(context.question, long);
  await assert.rejects(post("guidance", {question:"a".repeat(questionLimit+1),summary}), {status:400});
  assert.equal(context.summary.history[0].note, undefined);
  assert.equal(photo, "https://images.example/" + id);
  const db = {
    ...example(),
    conversations: [
      {
        question: "And now?",
        answer: "Looks good",
        date: "2026-12-18",
        imageId: id,
      },
    ],
  };
  await post("budget", { revision: 0, budget: db });
  assert.deepEqual((await request(base, "budget", null, token)).budget, db);
});

test("busy Dahl model switches to the online fallback, vision requests use configured model", async () => {
  const calls = [];
  const coach = createCoach(
    { DAHL_API_KEY: "test", AI_VISION_MODEL: "vision" },
    async (_, options) => {
      calls.push(JSON.parse(options.body));
      return calls.length === 1
        ? new Response(null, { status: 429 })
        : Response.json({ choices: [{ message: { content: "answer" } }] });
    },
  );
  assert.equal(await coach("{}"), "answer");
  assert.notEqual(calls[0].model, calls[1].model);
  await coach("{}", "https://private.example/photo");
  assert.equal(calls[2].model, "vision");
  assert.equal(
    calls[2].messages[1].content[1].image_url.url,
    "https://private.example/photo",
  );
});

test("Xkiro gets the first attempt with its own key and the requested model", async () => {
  const calls = [];
  const coach = createCoach(
    { XKIRO_API_KEY: "primary", DAHL_API_KEY: "backup" },
    async (url, options) => {
      calls.push(url);
      assert.equal(options.headers.Authorization, "Bearer primary");
      assert.equal(JSON.parse(options.body).model, "z-ai/glm-5.3-flash-free");
      return Response.json({ choices: [{ message: { content: "first" } }] });
    },
  );
  assert.equal(await coach("{}"), "first");
  assert.deepEqual(calls, ["https://api.xkiro.com/v1/chat/completions"]);
});

test("Dahl takes over on service failure, permission errors, timeouts and unusable replies", async () => {
  for (const fail of [403, 429, 500, "timeout", "empty", "partial"]) {
    const calls = [];
    const coach = createCoach(
      { XKIRO_API_KEY: "primary", DAHL_API_KEY: "backup" },
      async (url, options) => {
        calls.push([new URL(url).hostname, options.headers.Authorization]);
        if (url.includes("xkiro")) {
          if (fail === "timeout") throw Error("timeout");
          if (typeof fail === "number")
            return new Response(null, { status: fail });
          return Response.json({
            choices: [
              {
                message: { content: fail === "empty" ? "" : "unfinished" },
                finish_reason: fail === "partial" ? "length" : "stop",
              },
            ],
          });
        }
        return Response.json({
          choices: [{ message: { content: "fallback" } }],
        });
      },
    );
    assert.equal(await coach("{}"), "fallback");
    assert.deepEqual(calls, [
      ["api.xkiro.com", "Bearer primary"],
      ["inference.dahl.global", "Bearer backup"],
    ]);
    if (fail === 403) {
      await coach("{}");
      assert.equal(calls.length, 3);
      assert.equal(calls[2][0], "inference.dahl.global");
    }
  }
});

test("an attachment cannot silently become a text-only question", async () => {
  const env = { XKIRO_API_KEY: "primary", DAHL_API_KEY: "backup" };
  const url = "https://private.example/receipt";
  let calls = 0;
  const transport = async (endpoint, opts) => {
    calls++;
    assert.equal(endpoint, "https://api.xkiro.com/v1/chat/completions");
    const body = JSON.parse(opts.body);
    assert.equal(body.model, "qwen/qwen3-vl-plus:free");
    assert.equal(body.messages[1].content[1].image_url.url, url);
    return Response.json({ choices: [{ message: { content: "KES 337" } }] });
  };
  assert.equal(await createCoach(env, transport)("{}", url), null);
  assert.equal(calls, 0);
  const vision = createCoach(
    { ...env, AI_VISION_MODEL: "qwen/qwen3-vl-plus:free" },
    transport,
  );
  assert.equal(await vision("{}", url), "KES 337");
  assert.equal(calls, 1);
});

test("default photo descriptions omit unrelated financial context", async () => {
  let body;
  const coach = createCoach(
    { XKIRO_API_KEY: "test", AI_VISION_MODEL: "vision" },
    async (_, options) => {
      body = JSON.parse(options.body);
      return Response.json({ choices: [{ message: { content: "Tea" } }] });
    },
  );
  const question = "Help me understand this photo.";
  const url = "https://private.example/photo";
  await coach(JSON.stringify({ question, summary: { available: 900 } }), url);
  assert.equal(body.messages[1].content[0].text, question);
  assert.equal(body.messages[1].content[1].image_url.url, url);
  const followup = JSON.stringify({question:"Does this fit?",summary:{available:900}});
  await coach(followup, url);
  assert.equal(body.messages[1].content[0].text, followup);
});

test("slow text routes cool down without delaying later replies or blocking vision", async () => {
  const models = [];
  const coach = createCoach({
    XKIRO_API_KEY: "first", XKIRO_MODEL: "cohere/command-a",
    DAHL_API_KEY: "second", DAHL_MODEL: "flash", DAHL_FALLBACK_MODEL: "last",
    AI_VISION_MODEL: "vision",
  }, async (_, options) => {
    const {model, max_tokens} = JSON.parse(options.body);
    models.push(model);
    if (model === "cohere/command-a") {
      assert.equal(max_tokens, 220);
      throw new DOMException("timeout", "TimeoutError");
    }
    if (model === "flash") return new Response(null,{status:429});
    return Response.json({choices:[{message:{content:"OK"}}]});
  });
  assert.equal(await coach("{}"),"OK");
  assert.equal(await coach("{}"),"OK");
  assert.equal(await coach("{}", "https://images.example/receipt"),"OK");
  assert.deepEqual(models,["cohere/command-a","flash","last","last","vision"]);
});

test("unsupported monetary claims fall through to a grounded response", async () => {
  let n=0;
  const coach=createCoach({XKIRO_API_KEY:"first",DAHL_API_KEY:"backup"},async()=>Response.json({
    choices:[{message:{content:++n===1?"Reserve KES 15,000.":"You have KES 3,000. How much is rent?"}}]
  }));
  const reply=await coach(JSON.stringify({question:"Rent is due",summary:{available:3000,currency:"KES",days:15}}));
  assert.match(reply,/How much is rent/);
});

test("dictated segments preserve typed details and the last follow-up", () => {
  const intro = "Here is my monthly breakdown. ".repeat(140);
  const question = appendSpeech(appendSpeech(intro, "Internet 4000"), "transport 1000 and food 3000");
  const answer = "Details. ".repeat(100) + "How much do you typically spend on groceries and transport monthly?";
  const [last] = recentTurns([{question, answer}]);
  assert.equal(last.question, intro + "Internet 4000 transport 1000 and food 3000");
  assert.match(clarifyAmount("3000", last), /combined/);
  assert.equal(clarifyAmount("food 3000", last), undefined);
  assert.equal(clarifyAmount("3000", {answer:"How much is rent?"}), undefined);
});

test("spoken subscriptions with repeated fillers retain every named amount", async () => {
  const { chatPlan } = await import("./chatPlan.js");
  const result = chatPlan({...example(), currency:"KES"}, "2026-12-28",
    "Create a budget my subscriptions are internet which is for 4,000 and my y my my transport is 1,000 my food is 3,000");
  assert.match(result.title, /internet KES 4,000, transport KES 1,000, food KES 3,000 .*KES 8,000/);
});

test("coach accepts a verified remainder for a long proposed budget",async()=>{
 const coach=createCoach({XKIRO_API_KEY:"test"},async()=>Response.json({choices:[{message:{content:"You have KES 18,400 left."}}]}));
 assert.equal(await coach(JSON.stringify({question:"Could you advise on this budget? "+"Please consider my expenses. ".repeat(40)+"income 30,000 rent 5000 water 600 electricity 2000 internet 4000",summary:{currency:"KES"}})),"You have KES 18,400 left.");
});
