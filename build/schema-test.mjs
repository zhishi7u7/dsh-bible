/**
 * Output-schema conformance.
 *
 * The host validates every tool result against its declared output schema with
 * additionalProperties: false. Calling execute() directly — which the other
 * tests do — bypasses that check, so an undeclared field only shows up at
 * runtime. This test walks the real schema instead.
 */
import path from "node:path";
import os from "node:os";

// 宿主插件装在 profile 的 node_modules 里；改完源码先跑 node build/sync.mjs。
const PROFILE_DIR = process.env.DSH_PROFILE_DIR ?? path.join(os.homedir(), ".dsh", "profiles", "desktop");
const { apply } = await import(path.join(PROFILE_DIR, "node_modules", "dsh-bible", "lib", "index.js"));

const registered = [];
const sctx = {
  tools: { register: (def) => { registered.push(def); return () => {}; } },
  skills: { registerProvider: () => () => {} },
  effect: (fn) => { const d = fn(); return typeof d === "function" ? d : () => {}; },
  get: (name) => {
    if (name === "webServer") return { register: () => () => {} };
    if (name === "webStartup") return { trustedHosts: [], publicUrl: "" };
    return undefined;
  },
  inject: (deps, fn) => fn(sctx),
};
apply({ inject: (deps, fn) => fn(sctx) });

let pass = 0;
const fails = [];
const check = (label, cond, got) => { if (cond) pass++; else fails.push(label + " -> " + JSON.stringify(got)); };

/** Validate a value against a subset of JSON Schema, the way the host does. */
function validate(schema, value, path, problems) {
  if (!schema || value === undefined || value === null) return;
  if (schema.type === "object") {
    if (typeof value !== "object" || Array.isArray(value)) {
      problems.push(path + ": expected object, got " + typeof value);
      return;
    }
    const props = schema.properties || {};
    for (const key of Object.keys(value)) {
      if (!(key in props)) {
        if (schema.additionalProperties === false) problems.push(path + "." + key + " is not declared");
        continue;
      }
      validate(props[key], value[key], path + "." + key, problems);
    }
    return;
  }
  if (schema.type === "array") {
    if (!Array.isArray(value)) {
      problems.push(path + ": expected array, got " + typeof value);
      return;
    }
    value.forEach((item, i) => validate(schema.items, item, path + "[" + i + "]", problems));
    return;
  }
  if (schema.type === "number" && typeof value !== "number") problems.push(path + ": expected number, got " + typeof value);
  if (schema.type === "boolean" && typeof value !== "boolean") problems.push(path + ": expected boolean, got " + typeof value);
  if (schema.type === "string" && typeof value !== "string") problems.push(path + ": expected string, got " + typeof value);
}

const cases = [
  ["bible_lookup", { references: ["约3:16,17", "创1:1-2:3", "诗23", "太99:1"] }],
  ["bible_context", { reference: "约3:16" }],
  ["bible_context", { reference: "约3:16", mode: "window", before: 2, after: 2 }],
  ["bible_context", { reference: "太99:1" }],
  ["bible_search", { query: "惧怕", limit: 2 }],
  ["bible_search", { query: "爱", limit: 2 }],
  ["bible_search", { query: "惧怕", book: "不存在的书" }],
  ["bible_crossref", { reference: "约3:16", limit: 3 }],
  ["bible_crossref", { reference: "太99:1" }],
  ["bible_daily", { date: "2026-12-04" }],
  ["bible_daily", { date: "2026-12-04", plan: "nt" }],
  ["bible_corpus_stats", {}],
  ["bible_exegesis", { reference: "腓2:5-11" }],
  ["bible_exegesis", { reference: "太5:3-12", limit: 3 }],
  ["bible_exegesis", { reference: "太99:1" }],
  ["bible_person", { name: "大卫", limit: 3 }],
  ["bible_person", { name: "不存在的人" }],
  ["bible_person", {}],
  ["bible_echo", { reference: "约3:16", limit: 3 }],
  ["bible_echo", { reference: "太99:1" }],
  ["bible_study", { topic: "惧怕", limit: 3 }],
  ["bible_study", { topic: "腓2:5-11" }],
  ["bible_study", { topic: "这个词不存在啦" }],
  ["bible_resources", { all: true }],
  ["bible_resources", { book: "Rev" }],
  ["bible_resources", { book: "不存在的书" }],
];

for (const [name, args] of cases) {
  const tool = registered.find((t) => t.name === name);
  if (!tool) { fails.push(name + " not registered"); continue; }
  const schema = tool.output && tool.output.schema;
  if (!schema) { fails.push(name + " has no output schema"); continue; }
  let value;
  try { value = await tool.execute(args); }
  catch (error) { fails.push(name + " execute threw -> " + String(error && error.message)); continue; }
  const problems = [];
  validate(schema, value, name, problems);
  check(name + " " + JSON.stringify(args).slice(0, 44) + " conforms", problems.length === 0, problems);
  // render() must also survive the same value.
  try { tool.output.render(args, value); pass++; }
  catch (error) { fails.push(name + " render threw -> " + String(error && error.message)); }
}

console.log(fails.length === 0 ? "ALL PASS (" + pass + ")" : "FAIL " + fails.length + " / pass " + pass);
for (const f of fails) console.log("  " + f);
