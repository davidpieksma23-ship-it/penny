import test from "node:test";
import assert from "node:assert/strict";
import { pennyServer } from "./server.mjs";
import { documents, effective } from "./legal.js";

test("Penny publishes both offline documents without exposing private routes", async (t) => {
  const server = pennyServer(":memory:");
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  for (const [key, doc] of Object.entries(documents)) {
    const response = await fetch(base + "/" + key + "?source=app");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    const html = (await response.text()).replaceAll("&amp;", "&");
    for (const part of [
      doc.title,
      effective,
      doc.summary,
      ...doc.sections.flat(),
    ])
      assert.ok(html.includes(part));
  }
  assert.equal((await fetch(base + "/v1/budget")).status, 401);
});

test("public Penny downloads always lead to a published Penny APK", async t => {
  const server = pennyServer(":memory:");
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>server.close());
  const base = "http://127.0.0.1:"+server.address().port;
  const html = await (await fetch(base)).text();
  assert.doesNotMatch(html,/orion/i);
  assert.equal(html.match(/href="\/download"/g).length,3);
  for(const file of ["home.png","fredoka.ttf"])
    assert.equal((await fetch(base+"/store/"+file)).status,200);
  for(const path of ["/download","/download/?next=elsewhere"]){
    const response=await fetch(base+path,{redirect:"manual"});
    assert.equal(response.status,302);
    assert.match(response.headers.get("location"),/^https:\/\/github\.com\/davidpieksma23-ship-it\/penny\/releases\/download\/(v\d+\.\d+\.\d+)\/Penny-\1\.apk$/);
  }
});

test("Penny tour supports playback and chapter seeking",async t=>{
  const server=pennyServer(":memory:");
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>server.close());
  const base="http://127.0.0.1:"+server.address().port+"/store/";
  for(const file of ["site.css","motion.js","budget.png","goals.png","outfit.ttf","poster.jpg"])
    assert.equal((await fetch(base+file)).status,200);
  const url=base+"tour.mp4";
  const clip=await fetch(url,{headers:{Range:"bytes=0-15"}});
  assert.equal(clip.status,206);
  assert.equal(clip.headers.get("content-type"),"video/mp4");
  assert.match(clip.headers.get("content-range"),/^bytes 0-15\//);
  assert.equal((await clip.arrayBuffer()).byteLength,16);
  assert.equal((await fetch(url,{headers:{Range:"bytes=999999999-"}})).status,416);
});
