/**
 * Build data/omissions.json: the verse numbers the 和合本 leaves out.
 *
 * The printed 和合本 does not number every verse the same way the underlying
 * text does. Two things happen, and neither loses any text:
 *
 *   1. Two verses are printed as one and numbered "12-13" (\v 12-13).
 *      Verse 13 then has no row of its own — its words sit inside verse 12.
 *   2. A verse that only some manuscripts carry is moved into a footnote
 *      ("有古卷加：\+fv 11 \+fv* ..."). The number is gone, the reading is not.
 *
 * Without this table a lookup for such a verse just says "不存在", which is
 * wrong: the verse exists, the numbering skips it. The panel uses the table to
 * draw a marker in place of the missing number.
 *
 * Source: https://ebible.org/Scriptures/cmn-cu89s_usfm.zip (public domain),
 * the same text the shipped corpus comes from.
 *
 * Run: node build/fetch-omissions.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, "..");
const DATA = path.join(ROOT, "dsh-bible", "data");
const CACHE = path.join(ROOT, "bible-corpus", "raw-ebible", "usfm");
const ZIP = path.join(ROOT, "bible-corpus", "raw-ebible", "usfm.zip");
const URL = "https://ebible.org/Scriptures/cmn-cu89s_usfm.zip";

// USFM book codes in canonical order; the index+1 is the corpus book order.
const CODES = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA",
  "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
  "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO",
  "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL",
  "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH",
  "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS",
  "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
];
const ORDER_BY_CODE = new Map(CODES.map((code, i) => [code, i + 1]));

function ensureSource() {
  if (fs.existsSync(CACHE) && fs.readdirSync(CACHE).some((f) => f.endsWith(".usfm"))) {
    console.log("using cached", CACHE);
    return;
  }
  fs.mkdirSync(path.dirname(ZIP), { recursive: true });
  console.log("downloading", URL);
  execFileSync("curl", ["-sSfL", "-o", ZIP, URL], { stdio: "inherit" });
  fs.mkdirSync(CACHE, { recursive: true });
  execFileSync("unzip", ["-o", "-q", ZIP, "-d", CACHE], { stdio: "inherit" });
}

/** Strip USFM markers from a footnote body so it reads like the printed note. */
function plain(markup) {
  return markup
    .replace(/\\fr\s+[^\\]*/g, "")
    .replace(/\\ft\s*/g, "")
    .replace(/\\\+?[a-z]+\*?/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

ensureSource();

const books = JSON.parse(fs.readFileSync(path.join(DATA, "books.json"), "utf8")).books;
const verses = JSON.parse(fs.readFileSync(path.join(DATA, "verses.json"), "utf8"));

// What the shipped corpus actually contains, by book order / chapter / verse.
const present = new Set();
const maxVerse = new Map();
for (const [order, , chapter, verse] of verses) {
  present.add(order + "." + chapter + "." + verse);
  const key = order + "." + chapter;
  maxVerse.set(key, Math.max(maxVerse.get(key) || 0, verse));
}

// What the source says about the numbers the corpus does not carry.
const merged = new Map();   // "order.ch.v" -> start verse of the printed range
const variant = new Map();  // "order.ch.v" -> { note, text }
const files = fs.readdirSync(CACHE).filter((f) => f.endsWith(".usfm"));
for (const file of files) {
  const match = file.match(/^[0-9]+-([A-Z0-9]+)cmn/);
  if (!match) continue;
  const order = ORDER_BY_CODE.get(match[1]);
  if (!order) continue;
  const lines = fs.readFileSync(path.join(CACHE, file), "utf8").split(/\r?\n/);
  let chapter = 0;
  let current = null; // { number, body: [] }
  const flush = () => {
    if (!current) return;
    const body = current.body.join("\n");
    for (const note of body.match(/\\f\b[\s\S]*?\\f\*/g) || []) {
      const numberMatch = note.match(/\\\+?fv\s+([0-9]+)/);
      if (!numberMatch) continue;
      const text = plain(note.slice(note.indexOf(numberMatch[0]) + numberMatch[0].length));
      if (!text) continue;
      const label = (note.match(/\\ft\s*([^\\]*)/) || [])[1] || "";
      variant.set(order + "." + chapter + "." + numberMatch[1], {
        note: plain(label) || "有古卷加",
        text,
      });
    }
    current = null;
  };
  for (const line of lines) {
    const chapterMatch = line.match(/^\s*\\c\s+([0-9]+)/);
    if (chapterMatch) {
      flush();
      chapter = Number(chapterMatch[1]);
      continue;
    }
    const verseMatch = line.match(/^\s*\\v\s+([0-9]+)(?:-([0-9]+))?\s*(.*)$/);
    if (verseMatch) {
      flush();
      const start = Number(verseMatch[1]);
      const end = verseMatch[2] ? Number(verseMatch[2]) : start;
      for (let v = start + 1; v <= end; v++) merged.set(order + "." + chapter + "." + v, start);
      current = { body: [verseMatch[3] || ""] };
      continue;
    }
    if (current) current.body.push(line);
  }
  flush();
}

// Every number between 1 and the highest present verse that has no row.
const entries = {};
const counts = { merged: 0, variant: 0, absent: 0 };
for (const book of books) {
  for (let chapter = 1; chapter <= book.chapters; chapter++) {
    const top = maxVerse.get(book.order + "." + chapter);
    if (!top) continue;
    for (let verse = 1; verse <= top; verse++) {
      if (present.has(book.order + "." + chapter + "." + verse)) continue;
      const key = book.order + "." + chapter + "." + verse;
      const id = book.id + "." + chapter + "." + verse;
      const fromMerge = merged.get(key);
      const fromNote = variant.get(key);
      if (fromMerge !== undefined) {
        entries[id] = { kind: "merged", into: fromMerge };
        counts.merged += 1;
      } else if (fromNote) {
        entries[id] = { kind: "variant", note: fromNote.note, text: fromNote.text };
        counts.variant += 1;
      } else {
        entries[id] = { kind: "absent" };
        counts.absent += 1;
      }
    }
  }
}

const payload = {
  source: "eBible.org 新标点和合本（简体）USFM",
  url: "https://ebible.org/Scriptures/cmn-cu89s_usfm.zip",
  license: "public-domain",
  note: "merged = 与上一节合并印刷；variant = 移入脚注（有古卷加）；absent = 上游未收",
  counts,
  entries,
};
fs.mkdirSync(DATA, { recursive: true });
fs.writeFileSync(path.join(DATA, "omissions.json"), JSON.stringify(payload), "utf8");
console.log(
  "wrote dsh-bible/data/omissions.json",
  "| merged:", counts.merged,
  "| variant:", counts.variant,
  "| absent:", counts.absent,
  "| size:", (fs.statSync(path.join(DATA, "omissions.json")).size / 1024).toFixed(1) + "KB"
);
