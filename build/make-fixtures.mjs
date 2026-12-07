import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, search, dailyReading, context, crossref, bookIndex, themeIndex, exegesis, echo, personIndex, person, resources } from "../dsh-bible/lib/corpus.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const day = dailyReading(new Date(2026, 11, 4), 365);
const data = {
  lookup: { ok: true, result: lookup("约3:16") },
  search: { ok: true, result: search("妻子", { limit: 20, offset: 0 }) },
  context: { ok: true, result: context("约3:16", { mode: "chapter" }) },
  window: { ok: true, result: context("约3:16", { mode: "window", before: 3, after: 3 }) },
  // 创世记 24 章缺第 30 节（与 29 合并印刷），整章视图里应画成标记。
  gapLookup: { ok: true, result: lookup("创24") },
  gap: { ok: true, result: context("创24", { mode: "chapter" }) },
  daily: { ok: true, result: day },
  nt: { ok: true, result: dailyReading(new Date(2026, 11, 4), "nt") },
  psalms: { ok: true, result: dailyReading(new Date(2026, 11, 4), "psalms") },
  crossref: { ok: true, result: crossref("约3:16", { limit: 8 }) },
  books: { ok: true, result: { books: bookIndex() } },
  themes: { ok: true, result: themeIndex() },
  exegesis: { ok: true, result: exegesis("约3:16") },
  echo: { ok: true, result: echo("约3:16", { limit: 6 }) },
  persons: { ok: true, result: personIndex() },
  person: { ok: true, result: person("大卫", { limit: 8 }) },
  resources: { ok: true, result: resources({ all: true }) },
  resourcesBook: { ok: true, result: resources({ book: "Rev" }) },
};
fs.writeFileSync(path.join(here, "preview-data.json"), JSON.stringify(data));
console.log("fixtures:", Object.keys(data).join(","), "| lookup has bookId:", !!data.lookup.result.bookId);
