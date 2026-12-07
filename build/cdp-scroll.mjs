import fs from "node:fs";
const PORT = 9333, TARGET = process.argv[2];
async function getJson(p, o) { const r = await fetch("http://127.0.0.1:" + PORT + p, o); return r.json(); }
const targets = await getJson("/json/list");
let page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 1; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } });
await new Promise((r) => ws.addEventListener("open", r));
function send(method, params) { const id = nextId++; return new Promise((res, rej) => { pending.set(id, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id, method, params: params || {} })); }); }
async function ev(x) { const r = await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); return r.result ? r.result.value : undefined; }
await send("Page.enable"); await send("Runtime.enable");
await send("Page.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: TARGET });
await new Promise((r) => setTimeout(r, 9000));
await ev("(() => { const b=[...document.querySelectorAll(\"button\")].find((x)=>x.textContent.trim()===\"\\u7ee7\\u7eed\"); if(b) b.click(); })()");
await new Promise((r) => setTimeout(r, 1200));
await ev("(() => { const n=[...document.querySelectorAll(\"*\")].filter((el)=>el.children.length===0 && el.textContent && el.textContent.trim()===\"\\u5723\\u7ecf\"); if(n.length) (n[0].closest(\"button,[role=button],li,a\")||n[0]).click(); })()");
await new Promise((r) => setTimeout(r, 3000));
const info = await ev("(() => { const i=[...document.querySelectorAll(\"input\")]; return JSON.stringify(i.map((x)=>({ph:x.placeholder, rect:x.getBoundingClientRect().toJSON()}))); })()");
console.log("inputs:", info);
// 滚动到面板底部
await ev("(() => { const el=[...document.querySelectorAll(\"*\")].find((x)=>{ const s=getComputedStyle(x); return s.overflowY===\"auto\" && x.scrollHeight>x.clientHeight; }); if(el) el.scrollTop = el.scrollHeight; return !!el; })()");
await new Promise((r) => setTimeout(r, 1200));
const s = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("/tmp/bible-bottom.png", Buffer.from(s.data, "base64"));
console.log("shot ok");
ws.close(); process.exit(0);
