import fs from "node:fs";

const PORT = 9333;
const TARGET = process.argv[2];
const OUT = process.argv[3] || "/tmp/cdp-shot.png";

async function getJson(path, options) {
  const r = await fetch("http://127.0.0.1:" + PORT + path, options);
  return r.json();
}

const targets = await getJson("/json/list");
let page = targets.find((t) => t.type === "page");
if (!page) page = await getJson("/json/new?about:blank", { method: "PUT" });
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 1;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
    else p.resolve(msg.result);
  }
});
await new Promise((resolve) => ws.addEventListener("open", resolve));

function send(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
}

async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return res.result ? res.result.value : undefined;
}

await send("Page.enable");
await send("Runtime.enable");
await send("Page.navigate", { url: TARGET });
await new Promise((r) => setTimeout(r, 9000));

console.log("title:", await evaluate("document.title"));
console.log("bodyLen:", await evaluate("document.body ? document.body.innerHTML.length : 0"));
console.log("BODY TEXT:", String(await evaluate("document.body.innerText.slice(0,500)")));

const clickScript = "(() => {" +
  "const nodes = [...document.querySelectorAll(\"*\")].filter((el) => el.children.length === 0 && el.textContent && el.textContent.trim() === \"\u5723\u7ecf\");" +
  "if (nodes.length === 0) return \"not-found\";" +
  "const hit = nodes[0].closest(\"button,[role=button],li,a\") || nodes[0];" +
  "hit.click();" +
  "return \"clicked:\" + nodes.length;" +
"})()";
console.log("click:", await evaluate(clickScript));
await new Promise((r) => setTimeout(r, 4000));

console.log("AFTER TEXT:", String(await evaluate("document.body.innerText.slice(0,1400)")));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync(OUT, Buffer.from(shot.data, "base64"));
console.log("screenshot:", OUT, fs.statSync(OUT).size, "bytes");
ws.close();
process.exit(0);
