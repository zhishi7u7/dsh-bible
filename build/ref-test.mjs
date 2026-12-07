import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseReference, parseReferenceList, lookup, lookupList, context,
  verifyCitations, dailyReading, search, loadCorpus, bookIndex, themeIndex,
  crossref, loadCrossref, exegesis, genreOf, repeatedTerms, loadOmissions,
  person, personIndex, loadPersons, echo,
} from "../dsh-bible/lib/corpus.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DATA = path.join(here, "..", "dsh-bible", "data");

let pass = 0;
const fails = [];
function check(label, cond, got) {
  if (cond) { pass++; return; }
  fails.push(label + " -> " + JSON.stringify(got));
}

// --- 1. reference parsing: the forms people actually type -------------
const single = [
  ["约3:16", "约翰福音3:16"],
  ["诗23", "诗篇23:1-6"],                  // whole chapter resolves to its real span
  ["诗23:1-6", "诗篇23:1-6"],
  ["John 3:16", "约翰福音3:16"],
  ["约３：１６", "约翰福音3:16"],           // full-width digits + colon
  ["创1:1-2:3", "创世记1:1-2:3"],          // cross-chapter
  ["诗119:1-176", "诗篇119:1-176"],
  ["约壹4:18", "约翰一书4:18"],
];
for (const [input, expect] of single) {
  const hit = lookup(input);
  check("lookup " + input, hit.ok && hit.reference === expect, { ok: hit.ok, ref: hit.reference, err: hit.error });
}

const multi = [
  ["约3:16,17", 2],
  ["约3:16，17", 2],                       // full-width comma
  ["约3:16; 罗5:8", 2],
  ["诗23:1-3、6", 2],
  ["约3:16,17; 罗5:8", 3],
];
for (const [input, count] of multi) {
  const res = lookupList([input]);
  // One input reference is one result; the parts stay as separate passages.
  check("lookupList " + input + " one result", res.results.length === 1, res.results.map((r) => r.ref));
  check("lookupList " + input + " passage count", res.results[0].passages.length === count, res.results[0].passages.map((p) => p.book + p.chapter));
  check("lookupList " + input + " allOk", res.results.every((r) => r.ok), res.results);
}

// --- 2. cross-chapter lookup actually spans chapters ------------------
const cross = lookup("创1:1-2:3");
check("cross-chapter verse count", cross.ok && cross.verses.length === 34, cross.verses && cross.verses.length);
check("cross-chapter passages", cross.ok && cross.passages.length === 2, cross.passages && cross.passages.length);
check("cross-chapter endChapter", cross.ok && cross.endChapter === 2, cross.endChapter);

// --- 3. context: whole chapter / window -------------------------------
const whole = context("约3:16", { mode: "chapter" });
check("chapter mode has 36 verses", whole.ok && whole.verses.length === 36, whole.verses && whole.verses.length);
check("chapter mode anchor", whole.ok && whole.anchor === 16, whole.anchor);
check("chapter mode next", whole.ok && whole.hasNextChapter === true, whole.hasNextChapter);

const win = context("约3:16", { before: 2, after: 2 });
check("window has 5 verses", win.ok && win.verses.length === 5, win.verses && win.verses.length);
check("window starts at 14", win.ok && win.verses[0].verse === 14, win.verses && win.verses[0].verse);

const first = context("诗1:1", { before: 3, after: 1 });
check("window clamps at chapter start", first.ok && first.verses[0].verse === 1, first.verses && first.verses[0].verse);
check("first chapter has no prev", first.ok && first.hasPrevChapter === false, first.hasPrevChapter);

// --- 4. leap year: day 366 must stay on the last slice ----------------
const leap = dailyReading(new Date(2028, 11, 31), 365);
check("leap day is day 365", leap.day === 365, leap.day);
check("leap day is Revelation", leap.span.indexOf("启示录") === 0, leap.span);
const normal = dailyReading(new Date(2026, 11, 31), 365);
check("normal year last day", normal.day === 365, normal.day);
const jan1 = dailyReading(new Date(2028, 0, 1), 365);
check("jan 1 is day 1", jan1.day === 1, jan1.day);
const mid = dailyReading(new Date(2026, 11, 4), 365);
check("2026-12-04 still day 338", mid.day === 338, mid.day);

// --- 5. verifyCitations handles the new forms -------------------------
const vc = verifyCitations(["约3:16,17", "太99:1", "创1:1-2:3"]);
check("verifyCitations size", vc.length === 3, vc.map((v) => v.ref));
check("verifyCitations bad ref reported", vc.some((v) => !v.ok && v.reason.indexOf("不存在") >= 0), vc.filter((v) => !v.ok));
check("verifyCitations cross ok", vc.some((v) => v.ok && v.ref === "创世记1:1-2:3"), vc.map((v) => v.ref));
check("verifyCitations pair merged", vc.some((v) => v.ok && v.passages.length === 2), vc.map((v) => v.passages && v.passages.length));

// --- 5b. 缺节的节号：不是不存在，是合并印刷或进了脚注 ------------------
const omitMerged = lookup("申13:13");
check("merged verse explains itself", omitMerged.ok === false && /合并印刷/.test(omitMerged.error), omitMerged.error);
check("merged verse points at its host", omitMerged.omission && omitMerged.omission.kind === "merged" && omitMerged.omission.into === 12, omitMerged.omission);
const omitNote = lookup("太18:11");
check("footnote verse quotes the note", omitNote.ok === false && /有古卷加/.test(omitNote.error) && /人子来/.test(omitNote.error), omitNote.error);
const omitRange = lookup("太18:10-12");
check("range across a footnote still resolves", omitRange.ok === true && omitRange.verses.length === 2, omitRange.verses && omitRange.verses.length);
const omitTypo = lookup("太99:1");
check("genuine typo keeps plain error", omitTypo.ok === false && /不存在/.test(omitTypo.error), omitTypo.error);
const omitChapter = context("创24", { mode: "chapter" });
check("chapter lists its gaps", omitChapter.ok && omitChapter.omissions.some((o) => o.verse === 30 && o.into === 29), omitChapter.omissions);
const omitClean = context("约3", { mode: "chapter" });
check("chapter without gaps lists none", omitClean.ok && omitClean.omissions.length === 0, omitClean.omissions);
const omitTable = loadOmissions();
check("omission table covers all 80", omitTable.available && Object.keys(omitTable.entries).length === 80, Object.keys(omitTable.entries).length);

// --- 6. search offset (used by the model tool) ------------------------
const p1 = search("惧怕", { limit: 5, offset: 0 });
const p2 = search("惧怕", { limit: 5, offset: 5 });
check("search hitCount stable", p1.hitCount === p2.hitCount, [p1.hitCount, p2.hitCount]);
check("search offset differs", p1.hits[0].reference !== p2.hits[0].reference, [p1.hits[0].reference, p2.hits[0].reference]);

// --- 7. single-character queries must scan, not rely on the bigram index ---
const singleChar = [
  ["爱", 823], ["罪", 1241], ["信", 760], ["神", 3994],
];
for (const [ch, min] of singleChar) {
  const r = search(ch, { limit: 1 });
  check("single char " + ch + " mode", r.mode === "scan", r.mode);
  check("single char " + ch + " hits >= " + min, r.hitCount === min, r.hitCount);
}
check("multi-char uses index", search("惧怕", { limit: 1 }).mode === "index", search("惧怕", { limit: 1 }).mode);

// --- 8. filters accept Chinese as well as ids ---
const byBook = [
  ["诗篇", 34], ["诗", 34], ["Ps", 34],
];
for (const [book, expect] of byBook) {
  const r = search("惧怕", { book, limit: 1 });
  check("book filter " + book, r.ok && r.hitCount === expect, { ok: r.ok, n: r.hitCount, err: r.error });
}
const byTestament = [["新约", 71], ["NT", 71], ["新", 71], ["旧约", 286], ["OT", 286]];
for (const [t, expect] of byTestament) {
  const r = search("惧怕", { testament: t, limit: 1 });
  check("testament filter " + t, r.ok && r.hitCount === expect, { ok: r.ok, n: r.hitCount });
}
const badBook = search("惧怕", { book: "不存在的书" });
check("bad book reports error", badBook.ok === false && /找不到书卷/.test(badBook.error), badBook);
const badTestament = search("惧怕", { testament: "新約" });
check("bad testament reports error", badTestament.ok === false, badTestament);

// --- 9. daily reading splits on chapter boundaries ---
const canon = dailyReading(new Date(2026, 11, 4), "canon");
check("canon split by chapter", canon.splitBy === "chapter", canon.splitBy);
check("canon day 338", canon.day === 338, canon.day);
check("canon starts at verse 1", canon.passages[0].verses[0].verse === 1, canon.passages[0].verses[0].verse);
check("canon whole chapters", canon.passages.length === 4, canon.passages.length);

const maxVerse = new Map();
for (const v of loadCorpus().verses) {
  const k = v.book + ":" + v.chapter;
  if (!maxVerse.has(k) || v.verse > maxVerse.get(k)) maxVerse.set(k, v.verse);
}
let midStart = 0, midEnd = 0;
const covered = new Set();
for (let i = 0; i < 365; i++) {
  const r = dailyReading(new Date(2026, 0, 1 + i), "canon");
  for (const p of r.passages) covered.add(p.book + ":" + p.chapter);
  if (r.passages[0].verses[0].verse !== 1) midStart++;
  const lb = r.passages[r.passages.length - 1];
  if (lb.verses[lb.verses.length - 1].verse !== maxVerse.get(lb.book + ":" + lb.chapter)) midEnd++;
}
check("365 days cover every chapter", covered.size === 1189, covered.size);
check("no day starts mid-chapter", midStart === 0, midStart);
check("no day ends mid-chapter", midEnd === 0, midEnd);

const ntPlan = dailyReading(new Date(2026, 11, 4), "nt");
check("nt plan length", ntPlan.totalDays === 90, ntPlan.totalDays);
check("nt plan is NT only", ntPlan.passages.every((p) => p.book !== "创世记"), ntPlan.passages[0].book);
const psalmPlan = dailyReading(new Date(2026, 11, 4), "psalms");
check("psalms plan is Psalms", psalmPlan.passages.every((p) => p.book === "诗篇"), psalmPlan.passages[0].book);
const leapPlan = dailyReading(new Date(2028, 11, 31), "canon");
check("leap day still day 365", leapPlan.day === 365, leapPlan.day);

// --- 10. book and theme indexes ---
const books = bookIndex();
check("bookIndex has 66 books", books.length === 66, books.length);
check("bookIndex chapter counts", books.find((b) => b.id === "Ps").chapterVerseCounts.length === 150, books.find((b) => b.id === "Ps").chapterVerseCounts.length);
check("bookIndex sums to 1189", books.reduce((a, b) => a + b.chapters, 0) === 1189, books.reduce((a, b) => a + b.chapters, 0));
const themes = themeIndex();
check("themeIndex has 30 themes", themes.length === 30, themes.length);
check("themeIndex sorted by count", themes[0].count >= themes[themes.length - 1].count, [themes[0].count, themes[themes.length - 1].count]);
check("themeIndex has samples", themes[0].sample.length > 0, themes[0].sample.length);

// --- 11. cross references ---
const table = loadCrossref();
check("crossref data installed", table.available === true, table.meta);
check("crossref license is CC-BY", table.meta && table.meta.license === "CC-BY", table.meta && table.meta.license);
const cr = crossref("约3:16", { limit: 5 });
check("crossref ok", cr.ok === true, cr.error);
check("crossref returns entries", cr.entries.length === 5, cr.entries.length);
check("crossref resolves real text", cr.entries.every((e) => e.text.length > 0), cr.entries.map((e) => e.reference));
check("crossref links Rom 5:8", cr.entries.some((e) => e.reference === "罗马书5:8"), cr.entries.map((e) => e.reference));
check("crossref attribution present", /OpenBible/.test(cr.attribution), cr.attribution);
const crPs = crossref("诗23:1", { limit: 6 });
check("crossref Ps23 links the shepherd", crPs.entries.some((e) => /约翰福音10/.test(e.reference)), crPs.entries.map((e) => e.reference));
const crBad = crossref("太99:1");
check("crossref rejects missing chapter", crBad.ok === false && /没有第 99 章/.test(crBad.error), crBad.error);
const crBadRef = crossref("这不是引用");
check("crossref rejects unparsable ref", crBadRef.ok === false, crBadRef.error);
const crRange = crossref("诗23:1-3", { limit: 12 });
check("crossref accepts a range", crRange.ok === true && crRange.entries.length > 0, crRange.entries.length);

// --- 12. crossref degrades cleanly when the optional file is missing ---
const tempData = fs.mkdtempSync(path.join(os.tmpdir(), "dshb-nocrossref-"));
fs.copyFileSync(
  path.join(ROOT_DATA, "books.json"),
  path.join(tempData, "books.json")
);
fs.copyFileSync(
  path.join(ROOT_DATA, "verses.json"),
  path.join(tempData, "verses.json")
);
const bareCorpus = loadCorpus(tempData);
check("no crossref file detected", loadCrossref(tempData).available === false, loadCrossref(tempData).available);
const bareCrossRef = crossref("约3:16", {}, bareCorpus);
check("crossref reports missing data", bareCrossRef.ok === false && /未安装串珠数据/.test(bareCrossRef.error), bareCrossRef.error);
check("search still works without crossref", search("惧怕", { limit: 1 }).hitCount === 357, search("惧怕", { limit: 1 }).hitCount);

// --- 13. every book resolves by id, by Chinese name, and by chapter ---
const allBooks = loadCorpus().books;
check("corpus has 66 books", allBooks.length === 66, allBooks.length);
let bookFailures = [];
for (const b of allBooks) {
  for (let c = 1; c <= Math.min(b.chapters, 3); c++) {
    for (const ref of [b.id + c, b.zh + c]) {
      const hit = lookup(ref);
      if (!hit.ok) bookFailures.push(ref);
    }
  }
}
check("every book resolves by id and name", bookFailures.length === 0, bookFailures.slice(0, 8));

// --- 14. digit-leading ids must not be cut at position 0 ---
const digitBooks = ["1Sam", "2Sam", "1Kgs", "2Kgs", "1Chr", "2Chr", "1Cor", "2Cor",
  "1Thess", "2Thess", "1Tim", "2Tim", "1Pet", "2Pet", "1John", "2John", "3John"];
check("17 digit-leading ids", digitBooks.length === 17, digitBooks.length);
for (const id of digitBooks) {
  const hit = lookup(id + "1");
  check("digit id " + id, hit.ok, hit.error);
}

// --- 15. longest book name wins; no digit-prefix bleed ---
const ambiguous = [
  ["约翰福音3:16", "约翰福音3:16"],   // must not become chapter 6
  ["约翰一书4:18", "约翰一书4:18"],   // must not become chapter 8
  ["约壹4:18", "约翰一书4:18"],
  ["约一4:18", "约翰一书4:18"],
  ["1John4:18", "约翰一书4:18"],
  ["约3:16", "约翰福音3:16"],
  ["林前7", "哥林多前书7:1-40"],
  ["撒下5", "撒母耳记下5:1-25"],
  ["约叁1", "约翰三书1:1-15"],
  ["约翰福音3", "约翰福音3:1-36"],
];
for (const [input, expect] of ambiguous) {
  const hit = lookup(input);
  check("exact match " + input, hit.ok && hit.reference === expect, { ok: hit.ok, ref: hit.reference });
}

// --- 16. exegesis ---
const allGenres = loadCorpus().books.filter((b) => !genreOf(b.id).label);
check("every book has a genre", allGenres.length === 0, allGenres.map((b) => b.id));
const ex1 = exegesis("腓2:5-11");
check("exegesis epistle", ex1.genre === "书信", ex1.genre);
check("exegesis single verse label", exegesis("约3:16").position === "第 16 节，全章 36 节", exegesis("约3:16").position);
check("exegesis range label", ex1.position === "第 5–11 节，全章 30 节", ex1.position);
check("exegesis minutes", ex1.minutes >= 1, ex1.minutes);
check("exegesis law", exegesis("利16:1-10").genre === "律法", exegesis("利16:1-10").genre);
check("exegesis apocalypse", exegesis("启1:1").genre === "启示文学", exegesis("启1:1").genre);
check("exegesis reports mix", exegesis("太5:3-12").genreMixed.length > 0, exegesis("太5:3-12").genreMixed);
check("exegesis bad ref", exegesis("太99:1").ok === false, exegesis("太99:1").error);

// repeated terms must be real words, never substring fragments
const frag = ["只公", "稣的", "的形", "欢欢", "喜喜", "耶和", "和华"];
const badFragments = [];
for (const ref of ["利16:1-10", "腓2:5-11", "罗5:1-5", "耶31:31-34", "诗51:1-5", "太5:3-12"]) {
  for (const t of exegesis(ref).repeated) {
    if (frag.indexOf(t.term) >= 0) badFragments.push(ref + ":" + t.term);
  }
}
check("no substring fragments in repeats", badFragments.length === 0, badFragments);
check("finds 赎罪 in Lev 16", exegesis("利16:1-10").repeated.some((t) => t.term === "赎罪"), exegesis("利16:1-10").repeated.map((t) => t.term));
check("finds 罪 in Ps 51", exegesis("诗51:1-5").repeated.some((t) => t.term === "罪"), exegesis("诗51:1-5").repeated.map((t) => t.term));
check("repeats drop longer-covered short terms", repeatedTerms("耶和华耶和华耶和华", {}).every((t) => t.term !== "耶和"), repeatedTerms("耶和华耶和华耶和华", {}));

// --- 17. people ---
const ptable = loadPersons();
check("persons data installed", ptable.available === true, ptable.people.length);
const pindex = personIndex();
check("person index ok", pindex.ok === true, pindex.error);
check("person index size", pindex.people.length >= 80, pindex.people.length);
check("person index sorted", pindex.people[0].count >= pindex.people[pindex.people.length - 1].count, pindex.people[0].count);
const abel = person("亚伯");
check("Abel disambiguated from Abraham", abel.count === 28, abel.count);
check("Abel first is Gen 4:2", abel.first === "创世记4:2", abel.first);
const leah = person("利亚");
check("Leah disambiguated from Elijah", leah.first === "创世记29:16", leah.first);
const mary = person("马利亚");
check("Mary disambiguated from Samaria", mary.first === "马太福音1:16", mary.first);
check("Mary carries a caveat", mary.caveat.length > 0, mary.caveat);
const david = person("大卫");
check("David count", david.count === 934, david.count);
check("David books", david.bookCount === 28, david.bookCount);
check("person unknown", person("不存在的人").ok === false, person("不存在的人").error);
check("person alias resolves", person("亚伯兰").name === "亚伯拉罕", person("亚伯兰").name);

// --- 18. echo ---
const ec1 = echo("约3:16", { limit: 20 });
check("echo ok", ec1.ok === true, ec1.error);
// 约3:16 的共引经文很多，5:24 现在排第 10；用 20 条的上限来看它还在不在。
check("echo finds John 5:24", ec1.entries.some((e) => e.reference === "约翰福音5:24"), ec1.entries.map((e) => e.reference));
check("echo scored descending", ec1.entries.every((e, i, arr) => i === 0 || arr[i - 1].score >= e.score), ec1.entries.map((e) => e.score));
check("echo rejects missing chapter", echo("太99:1").ok === false, echo("太99:1").error);
check("echo rejects bad ref", echo("这不是引用").ok === false, echo("这不是引用").error);

console.log(fails.length === 0 ? "ALL PASS (" + pass + ")" : "FAIL " + fails.length + " / pass " + pass);
for (const f of fails) console.log("  " + f);
