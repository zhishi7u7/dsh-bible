import path from "node:path";
import os from "node:os";

// 宿主插件装在 profile 的 node_modules 里；改完源码先跑 node build/sync.mjs。
const PROFILE_DIR = process.env.DSH_PROFILE_DIR ?? path.join(os.homedir(), ".dsh", "profiles", "desktop");
const { apply } = await import(path.join(PROFILE_DIR, "node_modules", "dsh-bible", "lib", "index.js"));

const registered = [];
const routes = [];
const providers = [];

const sctx = {
  tools: { register: (def) => { registered.push(def); return () => {}; } },
  skills: { registerProvider: (fn) => { providers.push(fn()); return () => {}; } },
  effect: (fn) => { const d = fn(); return () => { if (typeof d === "function") d(); }; },
  get: (name) => {
    if (name === "webServer") return { register: (route) => { routes.push(route); return () => {}; } };
    if (name === "webStartup") return { trustedHosts: [], publicUrl: "" };
    return undefined;
  },
  inject: (deps, fn) => fn(sctx),
};

const ctx = { inject: (deps, fn) => fn(sctx) };
apply(ctx);

console.log("tools:", registered.map((t) => t.name).join(","));
console.log("routes:", routes.map((r) => r.path).join(","));
console.log("providers:", providers.length);

const lookupTool = registered.find((t) => t.name === "bible_lookup");
const searchTool = registered.find((t) => t.name === "bible_search");
const statsTool = registered.find((t) => t.name === "bible_corpus_stats");
const dailyTool = registered.find((t) => t.name === "bible_daily");

const r1 = await lookupTool.execute({ references: ["约3:16", "诗23:1-6", "太99:1"] });
console.log("lookup:", JSON.stringify(r1).slice(0, 340));
const r2 = await searchTool.execute({ query: "焦虑 惧怕", limit: 3 });
console.log("search:", JSON.stringify(r2.hits.map((h) => h.reference)));
const r3 = await statsTool.execute({});
console.log("stats:", JSON.stringify(r3));
const r4 = await dailyTool.execute({ date: "2026-12-04" });
console.log("daily:", r4.date, r4.day, r4.span, r4.body.length);
const skill = await providers[0].get({ name: "bible-conversation" });
console.log("skill:", skill.name, "| chars:", skill.content.length, "| desc:", skill.description.slice(0, 40));
const list = await providers[0].list();
console.log("skill list:", JSON.stringify(list).slice(0, 300));
