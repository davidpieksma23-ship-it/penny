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

test("public Penny downloads always lead to Orion", async t => {
  const server = pennyServer(":memory:");
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  t.after(()=>server.close());
  const base = "http://127.0.0.1:"+server.address().port;
  const html = await (await fetch(base)).text();
  assert.match(html,/href="\/download"><img src="\/store\/orion.png"/);
  for(const file of ["home.png","orion.png","fredoka.ttf"])
    assert.equal((await fetch(base+"/store/"+file)).status,200);
  for(const path of ["/download","/download/?next=elsewhere"]){
    const response=await fetch(base+path,{redirect:"manual"});
    assert.equal(response.status,302);
    assert.equal(response.headers.get("location"),"https://rookieenough.github.io/Orion-Data/app/?id=penny");
  }
});
