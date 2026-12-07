import path from "node:path";
import os from "node:os";

// 宿主插件装在 profile 的 node_modules 里；改完源码先跑 node build/sync.mjs。
const PROFILE_DIR = process.env.DSH_PROFILE_DIR ?? path.join(os.homedir(), ".dsh", "profiles", "desktop");
const { apply } = await import(path.join(PROFILE_DIR, "node_modules", "dsh-bible", "lib", "index.js"));

const routes = [];
let connection = null;   // simulate "connection service not provided yet"
const listeners = [];

const sctx = {
  tools: { register: () => () => {} },
  skills: { registerProvider: () => () => {} },
  effect: (fn) => { const d = fn(); return typeof d === "function" ? d : () => {}; },
  get: (name) => {
    if (name === "webServer") return { register: (route) => { routes.push(route); return () => {}; } };
    if (name === "webStartup") return { trustedHosts: [], publicUrl: "" };
    if (name === "connection") return connection;
    return undefined;
  },
  inject: (deps, fn) => { if (deps.includes("connection.authentication")) { listeners.push(() => fn(sctx)); return; } fn(sctx); },
};
const ctx = { inject: (deps, fn) => sctx.inject(deps, fn) };
apply(ctx);
for (const l of listeners) l();

function fakeReq(remote, headers) {
  return { method: "POST", headers, socket: { remoteAddress: remote, localAddress: "127.0.0.1" } };
}
function fakeRes() {
  return { code: null, body: "", writeHead(c) { this.code = c; }, end(b) { this.body = b; } };
}
const stats = routes.find((r) => r.path === "/api/dsh-bible/stats");

async function attempt(label, req) {
  const res = fakeRes();
  await stats.handler(req, res);
  console.log(label, "->", res.code, String(res.body).slice(0, 90));
}

await attempt("no connection service", fakeReq("127.0.0.1", { host: "127.0.0.1:50000" }));

connection = { admit: () => ({ rejection: 401 }) };
await attempt("admit rejects (401)", fakeReq("127.0.0.1", { host: "127.0.0.1:50000" }));

connection = { admit: () => ({ peer: "local" }) };
await attempt("admit allows, loopback", fakeReq("127.0.0.1", { host: "127.0.0.1:50000" }));

connection = { admit: () => ({ peer: "local" }) };
await attempt("admit allows, cross-site", fakeReq("127.0.0.1", { host: "127.0.0.1:50000", "sec-fetch-site": "cross-site" }));

connection = { admit: () => ({ peer: "local" }) };
await attempt("admit allows, remote peer", fakeReq("10.0.0.5", { host: "127.0.0.1:50000" }));

connection = { admit: () => ({ peer: "local" }) };
await attempt("GET method", { method: "GET", headers: { host: "127.0.0.1:50000" }, socket: { remoteAddress: "127.0.0.1", localAddress: "127.0.0.1" } });
