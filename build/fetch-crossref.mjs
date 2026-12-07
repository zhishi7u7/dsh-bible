/**
 * Build data/crossref.json from the OpenBible cross-reference dataset.
 *
 * Source: https://a.openbible.info/data/cross-references.zip
 * License: CC-BY (attribution required — see README).
 *
 * The raw file has 344,799 rows: "From Verse, To Verse, Votes". Two things
 * matter for coverage:
 *
 *   1. The data is asymmetric. Gen.1.1 lists John.1.1, but John.1.1 does not
 *      list Gen.1.1. Indexing only the "From" side — the obvious reading —
 *      leaves 68% of verses covered and the other 32% silently empty, which
 *      reads to a user as "this verse has no cross references" when the data
 *      simply pointed the other way. So every row is indexed in BOTH
 *      directions and the votes are summed.
 *   2. Verses with few votes still carry a real reference. Dropping them at
 *      votes >= 5 costs another 19 points of coverage, so the cutoff is off
 *      and ranking is left to the vote-sorted cap.
 *
 * Result: ~99.8% of the corpus has at least one cross reference.
 *
 * Run: node build/fetch-crossref.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, "..");
const DATA = path.join(ROOT, "dsh-bible", "data");
const OUT = path.join(DATA, "crossref.json");
const CACHE = path.join(ROOT, "bible-corpus", "raw", "cross_references.txt");
const ZIP = path.join(ROOT, "bible-corpus", "raw", "cross-references.zip");
const URL = "https://a.openbible.info/data/cross-references.zip";

const MIN_VOTES = 0;
const CAP = 8;

function ensureSource() {
  if (fs.existsSync(CACHE)) {
    console.log("using cached", CACHE);
    return;
  }
  fs.mkdirSync(path.dirname(ZIP), { recursive: true });
  console.log("downloading", URL);
  execFileSync("curl", ["-sSfL", "-o", ZIP, URL], { stdio: "inherit" });
  execFileSync("unzip", ["-o", "-q", ZIP, "-d", path.dirname(CACHE)], { stdio: "inherit" });
  if (!fs.existsSync(CACHE)) throw new Error("cross_references.txt not found after unzip");
}

ensureSource();

// Which verses exist, and how long each chapter is: a "To" range such as
// Ps.148.4-Ps.148.5 has to expand into real verse keys, and a reference to a
// verse this corpus does not carry has to be dropped.
const books = JSON.parse(fs.readFileSync(path.join(DATA, "books.json"), "utf8")).books;
const verses = JSON.parse(fs.readFileSync(path.join(DATA, "verses.json"), "utf8"));
const bookOrder = new Map(books.map((b) => [b.id, b.order]));
const canon = new Set();
const chapterLast = new Map();
for (const [order, , chapter, verse] of verses) {
  const book = books[order - 1].id;
  canon.add(book + "." + chapter + "." + verse);
  const key = book + "." + chapter;
  chapterLast.set(key, Math.max(chapterLast.get(key) || 0, verse));
}

/** Expand "Ps.148.4-Ps.148.5" into every verse key it spans. */
function expand(ref) {
  const parts = String(ref).split("-");
  const parse = (text) => {
    const [book, chapter, verse] = text.split(".");
    return { book, chapter: Number(chapter), verse: Number(verse) };
  };
  const start = parse(parts[0]);
  if (parts.length === 1) return canon.has(parts[0]) ? [parts[0]] : [];
  const end = parse(parts[1]);
  if (!bookOrder.has(start.book) || !bookOrder.has(end.book)) return [];
  const out = [];
  if (start.book === end.book && start.chapter === end.chapter) {
    for (let v = start.verse; v <= end.verse; v++) out.push(start.book + "." + start.chapter + "." + v);
  } else if (start.book === end.book) {
    for (let c = start.chapter; c <= end.chapter; c++) {
      const last = chapterLast.get(start.book + "." + c);
      if (!last) continue;
      const from = c === start.chapter ? start.verse : 1;
      const to = c === end.chapter ? Math.min(end.verse, last) : last;
      for (let v = from; v <= to; v++) out.push(start.book + "." + c + "." + v);
    }
  } else {
    // A range that crosses books cannot be expanded without guessing; keep the
    // opening verse only.
    if (canon.has(parts[0])) out.push(parts[0]);
  }
  return out.filter((key) => canon.has(key));
}

const lines = fs.readFileSync(CACHE, "utf8").split("\n").slice(1).filter(Boolean);
const votes = new Map(); // verse key -> Map(target -> summed votes), both directions
const cites = new Map(); // verse key -> targets, the direction the data was written in
const bump = (from, to, weight) => {
  if (from === to) return;
  if (!votes.has(from)) votes.set(from, new Map());
  const row = votes.get(from);
  row.set(to, (row.get(to) || 0) + weight);
};

let rows = 0;
for (const line of lines) {
  const [from, to, raw] = line.split("\t");
  if (!from || !to) continue;
  const weight = Number(raw) || 0;
  if (weight < MIN_VOTES) continue;
  if (!canon.has(from)) continue;
  for (const target of expand(to)) {
    // Both directions: the community votes for a pairing, not for an arrow.
    bump(from, target, weight);
    bump(target, from, weight);
    if (!cites.has(from)) cites.set(from, []);
    cites.get(from).push(target);
  }
  rows += 1;
}

const rank = (row) => [...row.entries()].sort((a, b) => b[1] - a[1]).slice(0, CAP).map(([target]) => target);
const map = {};
for (const [from, row] of votes) {
  const ranked = rank(row);
  if (ranked.length > 0) map[from] = ranked;
}

// The directed view is what bible_echo needs: "both cite the same verse" is a
// statement about who points at whom, and flattening it loses exactly the
// asymmetry the echo score is built on.
const directed = {};
for (const [from, targets] of cites) {
  const row = new Map();
  for (const target of targets) row.set(target, (row.get(target) || 0) + 1);
  const ranked = rank(row);
  if (ranked.length > 0) directed[from] = ranked;
}

// Verse keys are ~10 bytes each and repeat several times per row; a single
// shared index turns every occurrence into a small integer. This is the
// difference between 5.8MB and 2.3MB for identical content.
const keys = [...new Set([...Object.keys(map), ...Object.keys(directed)])].sort();
const keyIndex = new Map(keys.map((key, i) => [key, i]));
const encode = (table) => {
  const out = {};
  for (const [from, targets] of Object.entries(table)) {
    out[keyIndex.get(from)] = targets.map((target) => keyIndex.get(target));
  }
  return out;
};

const payload = {
  source: "OpenBible.info cross-references",
  url: "https://www.openbible.info/labs/cross-references/",
  license: "CC-BY",
  attribution: "Cross-reference data from OpenBible.info (CC-BY)",
  minVotes: MIN_VOTES,
  capPerVerse: CAP,
  symmetric: true,
  keys,
  verses: encode(map),
  cites: encode(directed),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload));
const covered = Object.keys(map).length;
console.log(
  "wrote", path.relative(ROOT, OUT),
  "| rows read:", rows,
  "| verses covered:", covered + "/" + canon.size, (covered / canon.size * 100).toFixed(1) + "%",
  "| citing verses:", Object.keys(directed).length,
  "| size:", (fs.statSync(OUT).size / 1024 / 1024).toFixed(2) + "MB"
);
