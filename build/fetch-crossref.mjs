/**
 * Build data/crossref.json from the OpenBible cross-reference dataset.
 *
 * Source: https://a.openbible.info/data/cross-references.zip
 * License: CC-BY (attribution required — see README).
 *
 * The raw file has 344,799 rows across 29,364 verses. We keep rows with at
 * least MIN_VOTES community votes and the top CAP targets per verse, which
 * lands around 20k verses / 1.4MB — small enough to ship in the package.
 *
 * Run: node build/fetch-crossref.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, "..");
const OUT = path.join(ROOT, "dsh-bible", "data", "crossref.json");
const CACHE = path.join(ROOT, "bible-corpus", "raw", "cross_references.txt");
const ZIP = path.join(ROOT, "bible-corpus", "raw", "cross-references.zip");
const URL = "https://a.openbible.info/data/cross-references.zip";

const MIN_VOTES = 5;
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

const lines = fs.readFileSync(CACHE, "utf8").split("\n").slice(1).filter(Boolean);
const map = {};
let kept = 0;
for (const line of lines) {
  const [from, to, votes] = line.split("\t");
  if (!from || !to) continue;
  if (Number(votes) < MIN_VOTES) continue;
  (map[from] = map[from] || []).push([to, Number(votes)]);
  kept += 1;
}
for (const key of Object.keys(map)) {
  map[key].sort((a, b) => b[1] - a[1]);
  map[key] = map[key].slice(0, CAP).map((entry) => entry[0]);
}

const payload = {
  source: "OpenBible.info cross-references",
  url: "https://www.openbible.info/labs/cross-references/",
  license: "CC-BY",
  attribution: "Cross-reference data from OpenBible.info (CC-BY)",
  minVotes: MIN_VOTES,
  capPerVerse: CAP,
  verses: map,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload));
const bytes = fs.statSync(OUT).size;
console.log(
  "wrote", path.relative(ROOT, OUT),
  "| verses:", Object.keys(map).length,
  "| rows kept:", kept,
  "| size:", (bytes / 1024).toFixed(0) + "KB"
);
