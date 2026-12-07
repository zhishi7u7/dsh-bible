import fs from "node:fs";

const PORT = 9333;
const TARGET = process.argv[2];
const OUT = process.argv[3] || "/tmp/cdp.png";

async function getJson(path, options) {
  const r = await fetch("http://127.0.0.1:" + PORT + path, options);
  return r.json();
}
const targets = await getJson("/json/list");
let page = targets.find((t) => t.type === "page");
if (!page) page = await getJson("/json/new?about:blank", { method: "PUT" });
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 1; const pending = new Map();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
  }
});
await new Promise((r) => ws.addEventListener("open", r));
function send(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
}
async function ev(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return res.result ? res.result.value : undefined;
}
async function shot(file) {
  const s = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(file, Buffer.from(s.data, "base64"));
  console.log("shot:", file, fs.statSync(file).size);
}
await send("Page.enable"); await send("Runtime.enable");
await send("Page.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: TARGET });
await new Promise((r) => setTimeout(r, 9000));

// 关掉预览版说明
const dismissed = await ev("(() => { const b=[...document.querySelectorAll(\"button\")].find((x)=>x.textContent.trim()===\"\\u7ee7\\u7eed\"); if(!b) return \"no-modal\"; b.click(); return \"dismissed\"; })()");
console.log("modal:", dismissed);
await new Promise((r) => setTimeout(r, 1500));

// 打开圣经面板
const opened = await ev("(() => { const n=[...document.querySelectorAll(\"*\")].filter((el)=>el.children.length===0 && el.textContent && el.textContent.trim()===\"\\u5723\\u7ecf\"); if(!n.length) return \"not-found\"; (n[0].closest(\"button,[role=button],li,a\")||n[0]).click(); return \"opened\"; })()");
console.log("panel:", opened);
await new Promise((r) => setTimeout(r, 3500));
await shot("/tmp/bible-panel.png");

// 查询面板：输入约3:16 并回车
const typed = await ev("(() => { const i=[...document.querySelectorAll(\"input\")].find((x)=>x.placeholder && x.placeholder.indexOf(\"3:16\")>=0); if(!i) return \"no-input\"; const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,\"value\").set; setter.call(i,\"\\u7ea63:16\"); i.dispatchEvent(new Event(\"input\",{bubbles:true})); const btn=[...document.querySelectorAll(\"button\")].find((b)=>b.textContent.trim()===\"\\u67e5\\u8be2\"); if(btn) btn.click(); return \"typed\"; })()");
console.log("query:", typed);
await new Promise((r) => setTimeout(r, 2500));
const lookupText = await ev("document.body.innerText");
const idx = String(lookupText).indexOf("\\u7ea6\\u7ff0\\u798f\\u97f33:16");
console.log("lookup hit:", idx >= 0 ? String(lookupText).slice(idx, idx + 120) : "MISS");
await shot("/tmp/bible-lookup.png");

// 切到主题检索
await ev("(() => { const b=[...document.querySelectorAll(\"button\")].find((x)=>x.textContent.trim()===\"\\u6309\\u5f15\\u7528\"); if(b) b.click(); })()");
await new Promise((r) => setTimeout(r, 800));
await ev("(() => { const i=[...document.querySelectorAll(\"input\")].find((x)=>x.placeholder && x.placeholder.indexOf(\"\\u4e3b\\u9898\")>=0); if(!i) return; const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,\"value\").set; setter.call(i,\"\\u77e5\\u8db3\"); i.dispatchEvent(new Event(\"input\",{bubbles:true})); const btn=[...document.querySelectorAll(\"button\")].find((b)=>b.textContent.trim()===\"\\u67e5\\u8be2\"); if(btn) btn.click(); })()");
await new Promise((r) => setTimeout(r, 2500));
const searchText = await ev("document.body.innerText");
const sidx = String(searchText).indexOf("\\u4f20\\u9053\\u4e665:10");
console.log("search hit:", sidx >= 0 ? String(searchText).slice(sidx, sidx + 100) : "MISS");
await shot("/tmp/bible-search.png");
ws.close(); process.exit(0);
