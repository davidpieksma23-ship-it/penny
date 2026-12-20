import { documents, effective } from "./legal.js";
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function legalPage(path) {
  if (path !== "/privacy" && path !== "/terms") return null;
  const doc = documents[path.slice(1)];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(doc.title)} · Penny</title>
<style>body{margin:0 auto;padding:2rem 6%;max-width:42rem;background:#fcf5eb;color:#191514;font:1.08rem/1.6 system-ui,sans-serif}nav{display:flex;flex-wrap:wrap;gap:1rem}a{color:inherit}strong{margin-right:auto}header{margin:2rem 0;background:${path === "/privacy" ? "#ccecff" : "#ffeba1"};border-radius:24px;padding:1.3rem}h1,h2{line-height:1.18;margin:0 0 .6rem}h2{font-size:1.35rem;margin-top:2rem}p{margin:.5rem 0}</style>
<nav><strong>PENNY</strong><a href="/privacy">Privacy Policy</a><a href="/terms">Terms &amp; Conditions</a></nav>
<main><header><h1>${escape(doc.title)}</h1>Effective ${effective}<p>${escape(doc.summary)}</p></header>
${doc.sections.map(([title, body]) => `<h2>${escape(title)}</h2><p>${escape(body)}</p>`).join("")}</main></html>`;
}
