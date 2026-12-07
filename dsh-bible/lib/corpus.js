/**
 * dsh-bible corpus layer: verse loading, reference parsing, hybrid search, daily reading.
 *
 * Text: Chinese Union Version (Simplified), 1919, public domain.
 * Retrieval: BM25 over CJK bigrams plus a curated theme-concept score.
 * There is no neural embedding model here; "semantic" means an explicit,
 * inspectable concept lexicon, not a neural vector index.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA = path.join(here, "..", "data");

const ALIAS = {
  创: "Gen", 创世: "Gen", 出: "Exod", 出埃及: "Exod", 利: "Lev", 利未: "Lev",
  民: "Num", 民数: "Num", 申: "Deut", 申命: "Deut", 书: "Josh", 约书亚: "Josh",
  士: "Judg", 士师: "Judg", 得: "Ruth", 路得: "Ruth",
  撒上: "1Sam", 撒下: "2Sam", 王上: "1Kgs", 王下: "2Kgs",
  代上: "1Chr", 代下: "2Chr", 拉: "Ezra", 以斯拉: "Ezra", 尼: "Neh", 尼希米: "Neh",
  斯: "Esth", 以斯帖: "Esth", 伯: "Job", 约伯: "Job", 诗: "Ps", 诗篇: "Ps",
  箴: "Prov", 箴言: "Prov", 传: "Eccl", 传道: "Eccl", 歌: "Song", 雅歌: "Song",
  赛: "Isa", 以赛亚: "Isa", 耶: "Jer", 耶利米: "Jer", 哀: "Lam", 哀歌: "Lam",
  结: "Ezek", 以西结: "Ezek", 但: "Dan", 但以理: "Dan", 何: "Hos", 何西阿: "Hos",
  珥: "Joel", 约珥: "Joel", 摩: "Amos", 阿摩司: "Amos", 俄: "Obad", 俄巴底亚: "Obad",
  拿: "Jonah", 约拿: "Jonah", 弥: "Mic", 弥迦: "Mic", 鸿: "Nah", 那鸿: "Nah",
  哈: "Hab", 哈巴谷: "Hab", 番: "Zeph", 西番雅: "Zeph", 该: "Hag", 哈该: "Hag",
  亚: "Zech", 撒迦利亚: "Zech", 玛: "Mal", 玛拉基: "Mal",
  太: "Matt", 马太: "Matt", 可: "Mark", 马可: "Mark", 路: "Luke", 路加: "Luke",
  约: "John", 约翰: "John", 徒: "Acts", 使徒: "Acts", 罗: "Rom", 罗马: "Rom",
  林前: "1Cor", 林后: "2Cor", 加: "Gal", 加拉太: "Gal", 弗: "Eph", 以弗所: "Eph",
  腓: "Phil", 腓立比: "Phil", 西: "Col", 歌罗西: "Col",
  帖前: "1Thess", 帖后: "2Thess", 提前: "1Tim", 提后: "2Tim", 多: "Titus",
  门: "Phlm", 腓利门: "Phlm", 来: "Heb", 希伯来: "Heb", 雅: "Jas", 雅各: "Jas",
  彼前: "1Pet", 彼后: "2Pet", 约壹: "1John", 约一: "1John", 约贰: "2John",
  约二: "2John", 约叁: "3John", 约三: "3John", 犹: "Jude", 犹大: "Jude",
  启: "Rev", 启示: "Rev", 启示录: "Rev",
};

export const THEMES = {
  创造: ["创造", "造", "起初", "造物"],
  堕落: ["犯罪", "罪恶", "过犯", "堕落", "不义"],
  救赎: ["救赎", "救恩", "拯救", "得救"],
  立约: ["立约", "盟约", "永约"],
  律法: ["律法", "诫命", "典章", "条例"],
  献祭: ["燔祭", "献祭", "祭物", "赎罪祭"],
  圣洁: ["圣洁", "分别为圣", "洁净", "成圣"],
  审判: ["审判", "定罪", "刑罚", "报应", "震怒"],
  恩典: ["恩典", "恩惠", "怜悯", "慈爱"],
  信心: ["信心", "相信", "信实", "倚靠"],
  盼望: ["盼望", "指望", "等候", "应许"],
  爱: ["慈爱", "爱心", "相爱"],
  祷告: ["祷告", "祈求", "祈祷", "呼求"],
  智慧: ["智慧", "聪明", "知识", "悟性", "训诲"],
  苦难: ["苦难", "患难", "困苦", "受苦", "熬炼"],
  安慰: ["安慰", "安息", "平安"],
  贫穷与富足: ["贫穷", "穷乏", "富足", "财物", "玛门"],
  公义: ["公义", "公平", "正直"],
  谦卑: ["谦卑", "自卑", "温柔", "虚己"],
  悔改: ["悔改", "回转", "认罪"],
  复活: ["复活", "从死里复活"],
  末世: ["末世", "末后的日子", "再来", "主的日子"],
  外邦人: ["外邦", "列国", "万民", "异邦"],
  牧养: ["牧者", "牧人", "牧养", "群羊"],
  家庭: ["妻子", "丈夫", "儿女", "父母", "婚姻"],
  劳动: ["做工", "劳碌", "殷勤", "耕种"],
  时间: ["日子", "时候", "日期", "永远", "世代"],
  言语: ["舌头", "言语", "嘴唇"],
  权柄: ["权柄", "能力", "掌权", "国度"],
  恐惧: ["惧怕", "恐惧", "惊惶", "害怕"],
};

const PUNCT = /[\s\u3000，。、；：！？「」『』（）()《》〈〉“”‘’·,.;:!?'"-]+/;

function tokenize(text) {
  const out = [];
  const clean = String(text || "").toLowerCase();
  for (const word of clean.split(PUNCT)) {
    if (!word) continue;
    if (/^[a-z0-9]+$/.test(word)) { out.push(word); continue; }
    if (word.length === 1) { out.push(word); continue; }
    for (let i = 0; i < word.length - 1; i++) out.push(word.slice(i, i + 2));
  }
  return out;
}

let cache = null;
let omissionCache = null;

/**
 * Explain a verse number the printed text skips.
 *
 * Returns null when the reference is not one of the known gaps, so the caller
 * keeps its plain "不存在" error for genuine typos and out-of-range chapters.
 */
function omittedVerse(book, parsed, corpus) {
  const start = parsed.verseStart;
  if (start === null || start === undefined) return null;
  const end = parsed.verseEnd === null || parsed.verseEnd === undefined ? start : parsed.verseEnd;
  for (let verse = start; verse <= end; verse++) {
    const record = omissionOf(book.id, parsed.chapter, verse, corpus.dataDir);
    if (!record) continue;
    const label = book.zh + parsed.chapter + ":" + verse;
    if (record.kind === "merged") {
      const into = book.zh + parsed.chapter + ":" + record.into;
      return {
        record,
        message: label + " 与 " + into + " 合并印刷（" + into + "-" + verse + "），"
          + "和合本没有单列这一节的节号，经文见 " + into + "。",
      };
    }
    if (record.kind === "variant") {
      return {
        record,
        message: label + " 在和合本里是脚注：" + (record.note || "有古卷加") + record.text,
      };
    }
    return { record, message: label + " 不在和合本正文里（上游语料未收这一节）。" };
  }
  return null;
}

/**
 * The verse numbers the 和合本 does not print, built by build/fetch-omissions.mjs.
 *
 * 80 numbers are missing from the printed text: 69 are verses printed together
 * with their neighbour (\v 12-13), 11 are readings moved into a footnote
 * ("有古卷加："). Neither loses text, so a lookup that says "不存在" is simply
 * wrong — the verse exists, the numbering skips it. This table lets the corpus
 * explain the gap instead of denying it, and lets the panel draw a marker where
 * the number would be.
 *
 * Optional: when the file is absent every lookup behaves as it did before.
 */
export function loadOmissions(dataDir = DEFAULT_DATA) {
  if (omissionCache && omissionCache.dataDir === dataDir) return omissionCache;
  const file = path.join(dataDir, "omissions.json");
  omissionCache = { dataDir, available: false, entries: {} };
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    omissionCache = { dataDir, available: true, entries: parsed.entries || {}, meta: parsed };
  } catch (error) {
    void error;
  }
  return omissionCache;
}

/** The omission record for one verse, or null when the verse is a normal row. */
export function omissionOf(bookId, chapter, verse, dataDir = DEFAULT_DATA) {
  const table = loadOmissions(dataDir);
  return table.entries[bookId + "." + chapter + "." + verse] || null;
}

/** Load the corpus, cached per data directory. */
export function loadCorpus(dataDir = DEFAULT_DATA) {
  if (cache && cache.dataDir === dataDir) return cache;
  const meta = JSON.parse(fs.readFileSync(path.join(dataDir, "books.json"), "utf8"));
  const raw = JSON.parse(fs.readFileSync(path.join(dataDir, "verses.json"), "utf8"));
  const books = meta.books;
  const verses = raw.map((row) => ({
    order: row[0], book: row[1], chapter: row[2], verse: row[3], text: row[4],
  }));
  const byBook = new Map();
  for (const v of verses) {
    if (!byBook.has(v.order)) byBook.set(v.order, []);
    byBook.get(v.order).push(v);
  }
  const bookByOrder = new Map(books.map((b) => [b.order, b]));
  const aliasIndex = new Map();
  for (const b of books) {
    aliasIndex.set(b.zh, b.id);
    aliasIndex.set(b.id.toLowerCase(), b.id);
    aliasIndex.set(String(b.en).toLowerCase(), b.id);
    aliasIndex.set(b.zh.replace(/[书记传篇]$/, ""), b.id);
  }
  for (const [alias, id] of Object.entries(ALIAS)) aliasIndex.set(alias, id);
  const omissions = loadOmissions(dataDir);
  cache = { dataDir, meta, books, verses, byBook, bookByOrder, aliasIndex, omissions };
  return cache;
}

/** Resolve a book name written by a user into a book id. */
export function resolveBook(name, corpus = loadCorpus()) {
  const key = String(name || "").trim().replace(/\s+/g, "");
  if (!key) return null;
  const direct = corpus.aliasIndex.get(key) || corpus.aliasIndex.get(key.toLowerCase());
  if (direct) return direct;
  for (const b of corpus.books) {
    if (key.indexOf(b.zh) >= 0 || b.zh.indexOf(key) >= 0) return b.id;
  }
  return null;
}

const REF_SEPARATORS = /[;；,，、]+/;
/** Normalize punctuation and digits so 约３：１６ behaves like 约3:16. */
function normalizeReferenceText(text) {
  return String(text || "")
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .replace(/[：]/g, ":")
    .replace(/[－–—~～﹣−]/g, "-")
    .replace(/\s+/g, "");
}

/**
 * Parse one reference segment, e.g. 约3:16, 诗23:1-6, 约翰福音3:16, John 3:16, 诗23,
 * and the cross-chapter form 创1:1-2:3 or 诗119:1-176.
 */
const REF_NUMBERS = /^(\d{1,3})(?::(\d{1,3})(?:-(\d{1,3})(?::(\d{1,3}))?)?)?$/;

let tokenCache = null;

/**
 * Every way a book can be named, longest first.
 *
 * Matching book names by splitting "where the digits start" does not work:
 * 17 ids begin with a digit (1Cor, 2Sam, 3John …). Matching them through
 * resolveBook's fuzzy fallback does not work either — it happily accepts a
 * prefix like 约翰福音3:1 and turns 约翰福音3:16 into chapter 6. Exact
 * prefix matching against known names, longest first, has neither problem.
 */
function bookTokens(corpus) {
  if (tokenCache && tokenCache.corpus === corpus) return tokenCache.list;
  const map = new Map();
  const add = (name, id) => {
    const key = String(name || "").trim().toLowerCase();
    if (key && !map.has(key)) map.set(key, id);
  };
  for (const b of corpus.books) {
    add(b.zh, b.id);
    add(b.id, b.id);
    add(b.en, b.id);
    add(b.zh.replace(/[书记传篇]$/, ""), b.id);
  }
  for (const [alias, id] of Object.entries(ALIAS)) add(alias, id);
  const list = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
  tokenCache = { corpus, list };
  return list;
}

export function parseReference(text, corpus = loadCorpus()) {
  const src = normalizeReferenceText(text);
  if (!src) return null;
  const lower = src.toLowerCase();
  let bookId = null;
  let m = null;
  for (const [token, id] of bookTokens(corpus)) {
    if (!lower.startsWith(token)) continue;
    const tail = REF_NUMBERS.exec(src.slice(token.length));
    if (tail === null) continue;
    bookId = id;
    m = tail;
    break;
  }
  if (bookId === null || m === null) return null;
  const chapter = Number(m[1]);
  const verseStart = m[2] === undefined ? null : Number(m[2]);
  const rangeEnd = m[3] === undefined ? null : Number(m[3]);
  const rangeEndVerse = m[4] === undefined ? null : Number(m[4]);
  let verseEnd = verseStart;
  let endChapter = chapter;
  if (rangeEnd !== null) {
    if (rangeEndVerse !== null) { endChapter = rangeEnd; verseEnd = rangeEndVerse; }
    else { verseEnd = rangeEnd; }
  }
  return { bookId, chapter, verseStart, verseEnd, endChapter };
}

/**
 * Parse a whole reference expression: one segment, a comma-joined list
 * (约3:16,17 — verses of the same chapter), or a semicolon-joined list
 * (约3:16; 罗5:8 — separate passages).
 */
export function parseReferenceList(text, corpus = loadCorpus()) {
  const raw = String(text || "").trim();
  if (!raw) return { passages: [], error: "" };
  const parts = raw.split(REF_SEPARATORS).map((s) => s.trim()).filter(Boolean);
  const passages = [];
  let lastBook = null;
  for (const part of parts) {
    const parsed = parseReference(part, corpus);
    if (parsed) {
      passages.push(parsed);
      lastBook = parsed.bookId;
      continue;
    }
    // 约3:16,17 — a segment carrying only numbers belongs to the previous book.
    const tail = normalizeReferenceText(part);
    const isBareNumbers = /^\d{1,3}(?::\d{1,3}(?:-\d{1,3})?)?$/.test(tail);
    if (isBareNumbers && lastBook !== null && passages.length > 0) {
      const prev = passages[passages.length - 1];
      const chapterScoped = parseReference(prev.bookId + prev.chapter + ":" + tail, corpus);
      if (chapterScoped) {
        passages.push(chapterScoped);
        continue;
      }
    }
    return { passages: [], error: "无法解析的引用片段：" + part };
  }
  if (passages.length === 0) return { passages: [], error: "引用格式无法解析" };
  return { passages, error: "" };
}

function describeRef(book, parsed) {
  const endChapter = parsed.endChapter === undefined || parsed.endChapter === null ? parsed.chapter : parsed.endChapter;
  let tail = "";
  if (parsed.verseStart !== null && parsed.verseStart !== undefined) {
    tail = ":" + parsed.verseStart;
    if (endChapter !== parsed.chapter) tail = ":" + parsed.verseStart + "-" + endChapter + ":" + parsed.verseEnd;
    else if (parsed.verseEnd && parsed.verseEnd !== parsed.verseStart) tail = ":" + parsed.verseStart + "-" + parsed.verseEnd;
  } else if (endChapter !== parsed.chapter) {
    tail = "-" + endChapter;
  }
  return book.zh + parsed.chapter + tail;
}

/** Omission records for the verse numbers this chapter does not carry. */
function chapterOmissions(book, chapter, corpus, rows) {
  if (!corpus.omissions || !corpus.omissions.available) return [];
  const shown = new Set(rows.map((v) => v.verse));
  const out = [];
  for (const [key, record] of Object.entries(corpus.omissions.entries)) {
    const [bookId, recordChapter, recordVerse] = key.split(".");
    if (bookId !== book.id || Number(recordChapter) !== chapter) continue;
    if (shown.has(Number(recordVerse))) continue;
    out.push({
      verse: Number(recordVerse),
      kind: record.kind,
      into: record.into || 0,
      note: record.note || "",
      text: record.text || "",
    });
  }
  out.sort((a, b) => a.verse - b.verse);
  return out;
}

/** Turn one parsed passage into concrete verse rows, spanning chapters when asked. */
function selectRows(book, parsed, corpus) {
  const endChapter = parsed.endChapter === undefined || parsed.endChapter === null ? parsed.chapter : parsed.endChapter;
  const from = Math.min(parsed.chapter, endChapter);
  const to = Math.max(parsed.chapter, endChapter);
  const openStart = parsed.verseStart === null || parsed.verseStart === undefined;
  const openEnd = parsed.verseEnd === null || parsed.verseEnd === undefined;
  return (corpus.byBook.get(book.order) || []).filter((v) => {
    if (v.chapter < from || v.chapter > to) return false;
    if (openStart) return true;
    if (from === to) return v.verse >= parsed.verseStart && v.verse <= parsed.verseEnd;
    if (v.chapter === from) return v.verse >= parsed.verseStart;
    if (v.chapter === to) return openEnd ? true : v.verse <= parsed.verseEnd;
    return true;
  });
}

/** Split rows into per-chapter passages. */
function groupPassages(book, rows) {
  const passages = [];
  let current = null;
  for (const v of rows) {
    if (!current || current.chapter !== v.chapter) {
      current = { book: book.zh, chapter: v.chapter, verses: [] };
      passages.push(current);
    }
    current.verses.push({ verse: v.verse, text: v.text });
  }
  return passages;
}

/** Look up verses by reference. Accepts one reference or a multi-part expression. */
export function lookup(ref, corpus = loadCorpus()) {
  if (Array.isArray(ref)) return lookupList(ref, corpus);
  if (typeof ref === "string" && REF_SEPARATORS.test(ref)) return lookupList([ref], corpus).results[0];
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  if (!parsed) return { ok: false, error: "无法解析引用，示例：约3:16、诗23:1-6、创1:1-2:3、约3:16,17、John 3:16" };
  const book = corpus.books.find((b) => b.id === parsed.bookId);
  if (!book) return { ok: false, error: "找不到书卷 " + parsed.bookId };
  const rows = selectRows(book, parsed, corpus);
  if (rows.length === 0) {
    const reference = describeRef(book, parsed);
    // A verse the 和合本 does not number is not a typo: explain which it is.
    const omitted = omittedVerse(book, parsed, corpus);
    if (omitted) {
      return {
        ok: false,
        error: omitted.message,
        reference,
        omission: omitted.record,
      };
    }
    return { ok: false, error: "该章该节不存在：" + reference };
  }
  const lastRow = rows[rows.length - 1];
  const effective = Object.assign({}, parsed, {
    chapter: rows[0].chapter,
    verseStart: rows[0].verse,
    endChapter: lastRow.chapter,
    verseEnd: lastRow.verse,
  });
  return {
    ok: true,
    reference: describeRef(book, effective),
    book: book.zh,
    bookId: book.id,
    chapter: rows[0].chapter,
    endChapter: lastRow.chapter,
    verses: rows.map((v) => ({ verse: v.verse, text: v.text })),
    passages: groupPassages(book, rows),
    text: rows.map((v) => v.text).join(""),
  };
}

/**
 * Look up several references at once. One input reference yields one result:
 * 约3:16,17 keeps both verses in that single result rather than splitting it.
 */
export function lookupList(refs, corpus = loadCorpus()) {
  const results = [];
  for (const ref of refs) {
    const list = parseReferenceList(ref, corpus);
    if (list.error) {
      results.push({ ref: String(ref), ok: false, reason: list.error, text: "", verses: [], passages: [] });
      continue;
    }
    const passages = [];
    const verses = [];
    let failure = "";
    for (const parsed of list.passages) {
      const hit = lookup(parsed, corpus);
      if (!hit.ok) { failure = hit.error; break; }
      for (const p of hit.passages) passages.push(p);
      for (const v of hit.verses) verses.push(v);
    }
    if (failure) {
      results.push({ ref: String(ref), ok: false, reason: failure, text: "", verses: [], passages: [] });
      continue;
    }
    // Label each requested part with its own book and verse range, so
    // 约3:16,17 reads as 约翰福音3:16、约翰福音3:17 instead of a bare chapter.
    const label = list.passages.map((parsed) => {
      const book = corpus.books.find((b) => b.id === parsed.bookId);
      return book ? describeRef(book, parsed) : String(parsed.bookId);
    }).join("、");
    results.push({
      ref: label,
      ok: true,
      text: verses.map((v) => v.text).join(""),
      verses,
      passages,
    });
  }
  return { ok: true, results };
}

/**
 * Context around a verse: the whole chapter, or a window of verses around it.
 * Used by the panel's "读整章" / "前后文" actions.
 */
export function context(ref, options = {}, corpus = loadCorpus()) {
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  if (!parsed) return { ok: false, error: "无法解析引用：" + String(ref) };
  const book = corpus.books.find((b) => b.id === parsed.bookId);
  if (!book) return { ok: false, error: "找不到书卷 " + parsed.bookId };
  const chapter = parsed.chapter;
  const all = (corpus.byBook.get(book.order) || []).filter((v) => v.chapter === chapter);
  if (all.length === 0) return { ok: false, error: book.zh + " 没有第 " + chapter + " 章" };
  const anchor = parsed.verseStart === null || parsed.verseStart === undefined ? 1 : parsed.verseStart;
  const mode = options.mode === "chapter" ? "chapter" : "window";
  let rows = all;
  if (mode === "window") {
    const before = Math.max(0, Math.floor(Number(options.before) || 0));
    const after = Math.max(0, Math.floor(Number(options.after) || 0));
    rows = all.filter((v) => v.verse >= anchor - before && v.verse <= anchor + after);
  }
  const firstVerse = all[0].verse;
  const lastVerse = all[all.length - 1].verse;
  return {
    ok: true,
    mode,
    reference: book.zh + chapter + ":" + rows[0].verse + (rows.length > 1 ? "-" + rows[rows.length - 1].verse : ""),
    book: book.zh,
    bookId: book.id,
    chapter,
    anchor,
    chapterVerseCount: all.length,
    hasPrevChapter: chapter > 1,
    hasNextChapter: chapter < book.chapters,
    // Numbers the printed text skips, so a chapter view can mark the gap
    // instead of appearing to jump (24:29 -> 24:31) for no reason.
    omissions: chapterOmissions(book, chapter, corpus, rows),
    verses: rows.map((v) => ({ verse: v.verse, text: v.text })),
    text: rows.map((v) => v.text).join(""),
  };
}

let indexCache = null;

function buildIndex(corpus) {
  if (indexCache && indexCache.source === corpus.verses) return indexCache;
  const docs = corpus.verses;
  const postings = new Map();
  const length = new Float64Array(docs.length);
  for (let i = 0; i < docs.length; i++) {
    const tokens = tokenize(docs[i].text);
    length[i] = tokens.length;
    for (const t of tokens) {
      let list = postings.get(t);
      if (!list) { list = []; postings.set(t, list); }
      list.push(i);
    }
  }
  const avgdl = length.reduce((a, b) => a + b, 0) / Math.max(1, docs.length);
  const themeHits = new Map();
  for (const [name, words] of Object.entries(THEMES)) {
    const hits = new Set();
    for (const w of words) {
      const probes = w.length >= 2 ? [w.slice(0, 2), w.slice(-2)] : [w];
      for (const probe of probes) {
        for (const idx of postings.get(probe) || []) {
          if (docs[idx].text.indexOf(w) >= 0) hits.add(idx);
        }
      }
    }
    themeHits.set(name, hits);
  }
  indexCache = { source: corpus.verses, postings, length, avgdl, themeHits, n: docs.length };
  return indexCache;
}

function bm25(index, queryTokens) {
  const k1 = 1.4;
  const b = 0.75;
  const scores = new Map();
  for (const t of queryTokens) {
    const list = index.postings.get(t);
    if (!list) continue;
    const idf = Math.log(1 + (index.n - list.length + 0.5) / (list.length + 0.5));
    for (const idx of list) {
      const denom = 1 + k1 * (1 - b + b * (index.length[idx] / index.avgdl));
      scores.set(idx, (scores.get(idx) || 0) + idf * ((k1 + 1) / denom));
    }
  }
  return scores;
}

/** Normalize a testament written by a user: 新约/新/NT → NT, 旧约/旧/OT → OT. */
export function resolveTestament(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return null;
  if (key === "nt" || key === "new" || key === "新约" || key === "新") return "NT";
  if (key === "ot" || key === "old" || key === "旧约" || key === "旧") return "OT";
  return null;
}

/**
 * Scan every verse for a literal substring.
 *
 * The BM25 index is built on CJK bigrams, so a single character never becomes
 * an index term of its own: 爱 only matches where 爱 happens to stand alone
 * between punctuation. A literal scan is the correct fallback for those
 * queries, and 31k verses scan in about a millisecond.
 */
function scanVerses(corpus, needle) {
  const out = new Map();
  const text = String(needle || "");
  if (!text) return out;
  for (let i = 0; i < corpus.verses.length; i++) {
    const body = corpus.verses[i].text;
    const first = body.indexOf(text);
    if (first < 0) continue;
    let count = 0;
    let at = first;
    while (at >= 0) { count += 1; at = body.indexOf(text, at + text.length); }
    out.set(i, count);
  }
  return out;
}

/** Strip punctuation and whitespace, so "爱" and " 爱 " both count as one character. */
function compactQuery(text) {
  return String(text || "").split(PUNCT).join("");
}

/** Hybrid search: lexical BM25 (0.75) plus theme-concept match (0.25). */
export function search(query, options = {}) {
  const limit = options.limit || 12;
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const corpus = loadCorpus();
  const index = buildIndex(corpus);
  const q = String(query || "").trim();
  if (!q) return { ok: true, query: q, hits: [], hitCount: 0, offset, themes: [] };

  // Filters accept what a reader would type: 诗篇 or Ps, 新约 or NT.
  let bookId = null;
  if (options.book) {
    bookId = resolveBook(options.book, corpus);
    if (!bookId) {
      return { ok: false, query: q, error: "找不到书卷：" + options.book, hits: [], hitCount: 0, offset, themes: [] };
    }
  }
  let testament = null;
  if (options.testament) {
    testament = resolveTestament(options.testament);
    if (!testament) {
      return { ok: false, query: q, error: "约别只能写 新约/旧约 或 NT/OT：" + options.testament, hits: [], hitCount: 0, offset, themes: [] };
    }
  }

  const lexical = bm25(index, tokenize(q));
  // A single character has no bigram, so always scan literally; for longer
  // queries an empty result also means the index missed it, so scan then too.
  const singleChar = Array.from(compactQuery(q)).length === 1;
  if (singleChar || lexical.size === 0) {
    const scanned = scanVerses(corpus, q);
    if (scanned.size > 0) {
      lexical.clear();
      for (const [idx, count] of scanned) lexical.set(idx, count);
    }
  }

  const queryThemes = Object.keys(THEMES).filter((name) =>
    name === q || THEMES[name].some((w) => q.indexOf(w) >= 0)
  );
  const themeScore = new Map();
  if (queryThemes.length > 0) {
    const weight = 1 / queryThemes.length;
    for (const name of queryThemes) {
      for (const idx of index.themeHits.get(name) || []) {
        themeScore.set(idx, (themeScore.get(idx) || 0) + weight);
      }
    }
  }
  let maxLex = 1e-9;
  for (const s of lexical.values()) if (s > maxLex) maxLex = s;
  const merged = new Map();
  for (const [idx, s] of lexical) merged.set(idx, (s / maxLex) * 0.75);
  for (const [idx, s] of themeScore) merged.set(idx, (merged.get(idx) || 0) + s * 0.25);
  const hits = [];
  for (const [idx, score] of merged) {
    const v = corpus.verses[idx];
    const book = corpus.bookByOrder.get(v.order);
    if (bookId && (!book || book.id !== bookId)) continue;
    if (testament && (!book || book.testament !== testament)) continue;
    hits.push({ book: book ? book.zh : v.book, bookId: book ? book.id : null, chapter: v.chapter, verse: v.verse, text: v.text, score });
  }
  hits.sort((a, b) => b.score - a.score);
  return {
    ok: true,
    query: q,
    themes: queryThemes,
    hitCount: hits.length,
    offset,
    mode: singleChar ? "scan" : "index",
    hits: hits.slice(offset, offset + limit).map((h) => Object.assign({}, h, {
      score: Number(h.score.toFixed(4)),
      reference: h.book + h.chapter + ":" + h.verse,
    })),
  };
}

/**
 * Assemble a study pack: everything a sermon or devotional needs, gathered in
 * one call and ordered so the writer can work through it.
 *
 * The pack is evidence, not prose. It reports where a theme occurs, which
 * verses represent it across genres, what it co-occurs with, who is involved,
 * and how the passage sits in its chapter — the model writes the sermon.
 *
 * Accepts either a theme (惧怕) or a passage (腓2:5-11); a passage pack also
 * carries the exegesis and echo material for that text.
 */
export function studyPack(topic, options = {}, corpus = loadCorpus()) {
  const wanted = String(topic || "").trim();
  if (!wanted) return { ok: false, error: "请给一个主题或一段经文。", topic: "" };
  const limit = Math.min(Math.max(Number(options.limit) || 6, 1), 12);
  const parsed = parseReference(wanted, corpus);
  const bookByOrder = new Map(corpus.books.map((b) => [b.id, b]));

  // A reference-shaped input gets the passage treatment; anything else is a theme.
  if (parsed) {
    const ex = exegesis(wanted, { limit: 8 }, corpus);
    if (!ex.ok) return { ok: false, error: ex.error, topic: wanted };
    const cr = crossref(wanted, { limit: 8 }, corpus);
    const ec = echo(wanted, { limit: 6 }, corpus);
    return {
      ok: true,
      error: "",
      kind: "passage",
      topic: wanted,
      reference: ex.reference,
      book: ex.book,
      genre: ex.genre,
      genreNote: ex.genreNote,
      genreMixed: ex.genreMixed || "",
      position: ex.position,
      chars: ex.chars,
      minutes: ex.minutes,
      repeated: ex.repeated,
      verses: ex.verses,
      crossref: cr.ok ? cr.entries : [],
      echo: ec.ok ? ec.entries : [],
      themeStats: null,
      relatedPeople: [],
      coThemes: [],
    };
  }

  const found = search(wanted, { limit: 400 }, corpus);
  if (found.hitCount === 0) {
    return { ok: false, error: "没有找到与「" + wanted + "」相关的经文。", topic: wanted };
  }
  // BM25 matches fragments, so an arbitrary phrase still returns hits. A pack
  // is only useful when the query is either a curated theme or a phrase that
  // actually appears in the text.
  const isTheme = Object.prototype.hasOwnProperty.call(THEMES, wanted);
  const literalHits = corpus.verses.filter((v) => v.text.indexOf(wanted) >= 0).length;
  if (!isTheme && literalHits === 0 && (found.themes || []).length === 0) {
    return {
      ok: false,
      error: "「" + wanted + "」既不是主题词，也没有在经文里出现过。换个说法，或用现成的 30 个主题之一。",
      topic: wanted,
    };
  }
  // One representative verse per book, best-scoring first, so a pack never
  // leans on a single book just because it happens to repeat the word.
  const byBook = new Map();
  for (const hit of found.hits) {
    if (!byBook.has(hit.book)) byBook.set(hit.book, []);
    byBook.get(hit.book).push(hit);
  }
  const perBook = [...byBook.entries()].map(([book, hits]) => ({
    book,
    count: hits.length,
    top: hits[0],
  }));
  perBook.sort((a, b) => b.top.score - a.top.score);
  const representatives = perBook.slice(0, limit).map((entry) => {
    const ex = exegesis(entry.top.reference, {}, corpus);
    return {
      reference: entry.top.reference,
      text: entry.top.text,
      book: entry.book,
      bookCount: entry.count,
      genre: ex.ok ? ex.genre : "",
      position: ex.ok ? ex.position : "",
    };
  });

  let ot = 0;
  for (const hit of found.hits) {
    const book = bookByOrder.get(hit.bookId);
    if (book && book.testament === "OT") ot += 1;
  }

  // Which of our curated themes keep showing up alongside this one.
  const coCounts = new Map();
  for (const hit of found.hits.slice(0, 80)) {
    const probe = search(hit.text.slice(0, 6), { limit: 1 }, corpus);
    for (const name of probe.themes || []) {
      if (name === wanted) continue;
      coCounts.set(name, (coCounts.get(name) || 0) + 1);
    }
  }
  const coThemes = [...coCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // People whose verses overlap this theme.
  const refs = new Set(found.hits.map((h) => h.reference));
  const relatedPeople = [];
  const table = loadPersons(corpus.dataDir);
  if (table.available) {
    for (const entry of table.people) {
      const hits = countPersonVerses(corpus, entry);
      let overlap = 0;
      for (const v of hits) {
        if (refs.has(v.book + v.chapter + ":" + v.verse)) overlap += 1;
      }
      // Require a meaningful share, not just any overlap: a theme touching
      // 357 verses will graze every major figure at least twice.
      if (overlap >= 2 && hits.length > 0) {
        relatedPeople.push({
          name: entry.name,
          overlap,
          share: Number(((overlap / hits.length) * 100).toFixed(0)),
        });
      }
    }
    relatedPeople.sort((a, b) => b.share - a.share || b.overlap - a.overlap);
  }

  return {
    ok: true,
    error: "",
    kind: "theme",
    topic: wanted,
    reference: "",
    book: "",
    genre: "",
    genreNote: "",
    genreMixed: "",
    position: "",
    chars: 0,
    minutes: 0,
    repeated: [],
    verses: [],
    crossref: [],
    echo: [],
    themeStats: {
      hitCount: found.hitCount,
      oldTestament: ot,
      newTestament: found.hits.length - ot,
      bookSpread: perBook.length,
      themes: found.themes || [],
    },
    representatives,
    relatedPeople: relatedPeople.slice(0, 6),
    coThemes,
  };
}

let echoCache = null;

/**
 * Reverse cross-reference index: target verse → verses that point at it.
 * Built once per data directory, alongside a two-hop map so a verse can find
 * others that share a neighbour even when they do not cite each other.
 */
function buildEchoIndex(corpus) {
  const table = loadCrossref(corpus.dataDir);
  if (!table.available) return { available: false, scores: new Map() };
  if (echoCache && echoCache.dataDir === corpus.dataDir) return echoCache;
  // Echo is about who points at whom, so it reads the directed table when the
  // build provides one; older tables only have the symmetric view, which still
  // works but merges the two directions.
  const directed = table.cites && Object.keys(table.cites).length > 0 ? table.cites : table.verses;
  const reverse = new Map();
  for (const [from, targets] of Object.entries(directed)) {
    for (const t of targets) {
      if (!reverse.has(t)) reverse.set(t, []);
      reverse.get(t).push(from);
    }
  }
  echoCache = { dataDir: corpus.dataDir, available: true, reverse, verses: directed };
  return echoCache;
}

/** "Gen.1.1" → 创世记1:1, using the corpus for book names. */
function verseKeyToReference(key, corpus) {
  const [bookId, chapter, verse] = String(key).split(".");
  const book = corpus.books.find((b) => b.id === bookId);
  if (!book) return null;
  return { reference: book.zh + Number(chapter) + ":" + Number(verse), bookId, chapter: Number(chapter), verse: Number(verse) };
}

/** "创世记1:1" → "Gen.1.1" */
function referenceToVerseKey(ref, corpus) {
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  if (!parsed) return null;
  const verse = parsed.verseStart === null || parsed.verseStart === undefined ? 1 : parsed.verseStart;
  return parsed.bookId + "." + parsed.chapter + "." + verse;
}

/**
 * Verses that echo this one.
 *
 * Two verses echo when they cite the same verses (weight 2) or when they are
 * both cited by the same verse (weight 1). Direct citation is already covered
 * by bible_crossref, so the score ignores it and reports the less obvious
 * connections — the ones a reader would not find by following a single link.
 */
export function echo(ref, options = {}, corpus = loadCorpus()) {
  const index = buildEchoIndex(corpus);
  if (!index.available) {
    return { ok: false, error: "未安装串珠数据（data/crossref.json），无法计算回响。", reference: String(ref), entries: [] };
  }
  const key = referenceToVerseKey(ref, corpus);
  if (!key) return { ok: false, error: "无法解析引用：" + String(ref), reference: String(ref), entries: [] };
  // A reference can parse yet name a chapter the book does not have.
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  const book = parsed ? corpus.books.find((b) => b.id === parsed.bookId) : null;
  if (book) {
    const chapterRows = (corpus.byBook.get(book.order) || []).filter((v) => v.chapter === parsed.chapter);
    if (chapterRows.length === 0) {
      return { ok: false, error: book.zh + " 没有第 " + parsed.chapter + " 章", reference: String(ref), entries: [] };
    }
  }
  const own = new Set(index.verses[crossrefKey(key.split(".")[0], Number(key.split(".")[1]), Number(key.split(".")[2]), corpus)] || []);
  const limit = Math.min(Math.max(Number(options.limit) || 8, 1), 20);

  const scores = new Map();
  // Shared citations: both verses point at the same target.
  for (const target of own) {
    for (const other of index.reverse.get(target) || []) {
      if (other === key) continue;
      scores.set(other, (scores.get(other) || 0) + 2);
    }
  }
  // Shared neighbours: both are cited by the same verse, or both cite a verse
  // that itself cites something in common.
  for (const target of own) {
    for (const mid of index.reverse.get(target) || []) {
      if (mid === key) continue;
      for (const second of index.verses[mid] || []) {
        if (second === key || own.has(second)) continue;
        scores.set(second, (scores.get(second) || 0) + 1);
      }
    }
  }

  const entries = [];
  for (const [other, score] of [...scores.entries()].sort((a, b) => b[1] - a[1])) {
    const meta = verseKeyToReference(other, corpus);
    if (!meta) continue;
    const book = corpus.books.find((b) => b.id === meta.bookId);
    if (!book) continue;
    const rows = (corpus.byBook.get(book.order) || []).filter(
      (v) => v.chapter === meta.chapter && v.verse === meta.verse
    );
    if (rows.length === 0) continue;
    entries.push({ reference: meta.reference, text: rows[0].text, score });
    if (entries.length >= limit) break;
  }
  return {
    ok: true,
    error: "",
    reference: verseKeyToReference(key, corpus) ? verseKeyToReference(key, corpus).reference : String(ref),
    entries,
    available: true,
  };
}

let resourceCache = null;

/**
 * Curated third-party resources (Basics of the Bible, CC BY-NC-SA).
 *
 * These are links, not content: the plugin shows the title, what it is good
 * for, and where to open it, and never copies the source material. The site's
 * licence requires attribution, so its author and licence travel with the data.
 */
export function loadResources(dataDir = DEFAULT_DATA) {
  if (resourceCache && resourceCache.dataDir === dataDir) return resourceCache;
  const file = path.join(dataDir, "resources.json");
  if (!fs.existsSync(file)) {
    resourceCache = { dataDir, available: false, groups: [], source: null };
    return resourceCache;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    resourceCache = {
      dataDir,
      available: true,
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      source: parsed.source || null,
    };
  } catch (error) {
    void error;
    resourceCache = { dataDir, available: false, groups: [], source: null };
  }
  return resourceCache;
}

/**
 * Resources, optionally narrowed to those that fit a book.
 *
 * A resource with an empty books list applies everywhere (a whole-Bible
 * overview); otherwise it only shows when the reader is in one of its books.
 */
export function resources(options = {}, corpus = loadCorpus()) {
  const table = loadResources(corpus.dataDir);
  if (!table.available) {
    return { ok: false, error: "未安装推荐资源（data/resources.json）。", groups: [], source: null, forBook: "", total: 0 };
  }
  let bookId = null;
  if (options.book) {
    bookId = resolveBook(options.book, corpus);
    if (!bookId) return { ok: false, error: "找不到书卷：" + options.book, groups: [], source: null, forBook: "", total: 0 };
  }
  // all: true is the browsing view — every resource, book-specific or not.
  const showAll = options.all === true;
  const keep = (item) => {
    if (showAll) return true;
    const books = item.books || [];
    if (books.length === 0) return true;
    if (!bookId) return false;
    return books.indexOf(bookId) >= 0;
  };
  const groups = table.groups
    .map((group) => ({
      id: group.id,
      label: group.label,
      hint: group.hint || "",
      items: (group.items || []).filter(keep),
    }))
    .filter((group) => group.items.length > 0);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return {
    ok: true,
    error: "",
    forBook: bookId || "",
    source: table.source,
    groups,
    total,
  };
}

let personCache = null;

/**
 * Load the hand-curated people table, if it is installed. Like the cross
 * references, this file is optional: without it the person tools say so and
 * everything else keeps working.
 */
export function loadPersons(dataDir = DEFAULT_DATA) {
  if (personCache && personCache.dataDir === dataDir) return personCache;
  const file = path.join(dataDir, "persons.json");
  if (!fs.existsSync(file)) {
    personCache = { dataDir, available: false, people: [] };
    return personCache;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    personCache = { dataDir, available: true, people: parsed.people || [] };
  } catch (error) {
    void error;
    personCache = { dataDir, available: false, people: [] };
  }
  return personCache;
}

/**
 * Count how often a person's names appear, excluding occurrences that belong
 * to another person whose name merely contains this one. 亚伯 inside 亚伯拉罕
 * is Abraham, not Abel; 利亚 inside 以利亚 is Elijah, not Leah.
 */
/**
 * Verses belonging to one person.
 *
 * Matching is deliberately conservative: an occurrence counts unless it sits
 * inside one of the entry's declared guards. Chinese name matching cannot be
 * solved automatically — 撒马利亚 is a place containing 马利亚, 西门 can mean
 * "the west gate", 以斯拉人 is a clan — so the guards are curated by hand and
 * whatever ambiguity remains is reported as a caveat rather than papered over.
 */
function countPersonVerses(corpus, person) {
  const names = person.names || [person.name];
  const guards = (person.guard || []).slice().sort((a, b) => b.length - a.length);
  const hits = [];
  for (const verse of corpus.verses) {
    const text = verse.text;
    let matched = false;
    for (const n of names) {
      let at = text.indexOf(n);
      while (at >= 0) {
        let guarded = false;
        for (const g of guards) {
          if (g.length <= n.length) continue;
          const from = Math.max(0, at - g.length + 1);
          const pos = text.indexOf(g, from);
          if (pos >= 0 && pos <= at) { guarded = true; break; }
        }
        if (!guarded) { matched = true; break; }
        at = text.indexOf(n, at + 1);
      }
      if (matched) break;
    }
    if (matched) hits.push(verse);
  }
  return hits;
}

/** All people, with verse counts, for the panel's index. */
export function personIndex(corpus = loadCorpus()) {
  const table = loadPersons(corpus.dataDir);
  if (!table.available) {
    return { ok: false, error: "未安装人名表（data/persons.json）。跑 node build/build-persons.mjs 生成。", people: [] };
  }
  const people = table.people.map((person) => {
    const hits = countPersonVerses(corpus, person);
    return {
      name: person.name,
      tags: person.tags || [],
      note: person.note || "",
      count: hits.length,
      first: hits.length > 0 ? hits[0].book + hits[0].chapter + ":" + hits[0].verse : "",
    };
  }).filter((p) => p.count > 0);
  people.sort((a, b) => b.count - a.count);
  return { ok: true, error: "", people };
}

/** One person: their verses, grouped by book, with the first appearance. */
export function person(name, options = {}, corpus = loadCorpus()) {
  const table = loadPersons(corpus.dataDir);
  if (!table.available) {
    return { ok: false, error: "未安装人名表（data/persons.json）。跑 node build/build-persons.mjs 生成。", name: String(name), verses: [], books: [] };
  }
  const wanted = String(name || "").trim();
  const person = table.people.find((p) =>
    p.name === wanted || (p.names || []).indexOf(wanted) >= 0
  );
  if (!person) {
    return { ok: false, error: "人名表里没有：" + wanted, name: wanted, verses: [], books: [] };
  }
  const hits = countPersonVerses(corpus, person);
  const limit = Math.min(Math.max(Number(options.limit) || 30, 1), 100);
  const byBook = new Map();
  for (const v of hits) {
    const key = v.book;
    if (!byBook.has(key)) byBook.set(key, []);
    byBook.get(key).push(v);
  }
  const books = [...byBook.entries()].map(([book, rows]) => ({
    book,
    count: rows.length,
    first: book + rows[0].chapter + ":" + rows[0].verse,
  })).sort((a, b) => b.count - a.count);
  return {
    ok: true,
    error: "",
    name: person.name,
    aliases: person.names || [person.name],
    note: person.note || "",
    caveat: person.caveat || "",
    tags: person.tags || [],
    count: hits.length,
    first: hits.length > 0 ? hits[0].book + hits[0].chapter + ":" + hits[0].verse : "",
    bookCount: books.length,
    books,
    verses: hits.slice(0, limit).map((v) => ({
      reference: v.book + v.chapter + ":" + v.verse,
      book: v.book,
      chapter: v.chapter,
      verse: v.verse,
      text: v.text,
    })),
  };
}

/**
 * Genre per book, following the reading rules in
 * skills/bible-conversation/references/解经框架.md. Every one of the 66 books
 * is covered; the note is what the reader should keep in mind for that genre.
 */
export const GENRES = {
  narrative: {
    label: "叙事",
    note: "先看场景与人物，再看重复与对比。叙事讲的是神在历史中的作为，别把每个细节都读成道德寓言。",
    books: ["Gen", "Exod", "Num", "Josh", "Judg", "Ruth", "1Sam", "2Sam", "1Kgs", "2Kgs",
      "1Chr", "2Chr", "Ezra", "Neh", "Esth", "Matt", "Mark", "Luke", "John", "Acts"],
  },
  law: {
    label: "律法",
    note: "放在约的框架里读：这是立约双方的权利义务。道德律、礼仪律、民事律在基督教传统里地位不同，要说清是哪一类。",
    books: ["Lev", "Deut"],
  },
  poetry: {
    label: "诗歌与智慧",
    note: "诗篇是祷告的范本，不是教义手册；箴言是观察性的概括，不是绝对应许；约伯记要整体读，三个朋友的话大部分被神否定。",
    books: ["Job", "Ps", "Prov", "Eccl", "Song"],
  },
  prophet: {
    label: "先知",
    note: "先分清审判与盼望，各自的对象是谁。先知的话有具体历史处境；末世性语言常是双焦点，既指当时也指最终。",
    books: ["Isa", "Jer", "Lam", "Ezek", "Dan", "Hos", "Joel", "Amos", "Obad", "Jonah",
      "Mic", "Nah", "Hab", "Zeph", "Hag", "Zech", "Mal"],
  },
  epistle: {
    label: "书信",
    note: "先找写作缘由：为什么写、收信人出了什么问题。命令要看它的论证前提，别把结论从论证里切出来。",
    books: ["Rom", "1Cor", "2Cor", "Gal", "Eph", "Phil", "Col", "1Thess", "2Thess",
      "1Tim", "2Tim", "Titus", "Phlm", "Heb", "Jas", "1Pet", "2Pet",
      "1John", "2John", "3John", "Jude"],
  },
  apocalypse: {
    label: "启示文学",
    note: "象征优先用旧约内部的意象解释，别对接当代新闻。分清异象的描述与天使的解释——解释部分通常是钥匙。这类文本解读分歧最大。",
    books: ["Rev"],
  },
};

const GENRE_BY_BOOK = new Map();
for (const [key, genre] of Object.entries(GENRES)) {
  for (const id of genre.books) GENRE_BY_BOOK.set(id, key);
}

/**
 * Books that carry more than one genre. Matthew, for instance, is narrative
 * overall but five long discourses sit inside it, so the Sermon on the Mount
 * should not be read with the plain narrative rules.
 */
const GENRE_MIXES = {
  Matt: "马太福音整体是叙事，但里面有五段长篇讲论（5–7 章登山宝训、10 章差遣、13 章比喻、18 章群体、24–25 章末世）。落在讲论里时按教导来读，别套叙事的规矩。",
  John: "约翰福音是叙事，但 13–17 章的临别讲论、以及多处长篇对话（3、4、6 章）接近教导体裁。",
  Gen: "创世记前半是叙事，但包含家谱（5、10、11、36 章）与诗歌（49 章雅各的祝福）。",
  Exod: "出埃及记前半叙事，20–40 章是律法与会幕条例。",
  Num: "民数记叙事与律法交替。",
  Deut: "申命记是摩西的讲论，形式上是训诲（律法），不是纯叙事。",
  Dan: "但以理书 1–6 章是叙事，7–12 章是启示文学，两者读法不同。",
  Isa: "以赛亚书 1–39 章以审判为主，40–66 章以安慰与盼望为主。",
  Rev: "启示录 1 章是书信体序言，2–3 章是七封书信，4 章起才是异象。",
};

export function genreOf(bookId) {
  const key = GENRE_BY_BOOK.get(bookId);
  if (!key) return { key: "", label: "", note: "", mixed: "" };
  return { key, label: GENRES[key].label, note: GENRES[key].note, mixed: GENRE_MIXES[bookId] || "" };
}

/**
 * Words that recur inside a passage. Narrative in particular signals its
 * emphasis by repetition, so surfacing repeated terms is a cheap, honest
 * reading aid — it reports counts, it does not interpret.
 */
/**
 * A closed vocabulary of biblical terms. Repetition is reported only for words
 * in this list.
 *
 * Chinese has no word boundaries, so mining repeats by counting substrings
 * produces garbage: 只公牛 yields 只公, 耶稣的名 yields 稣的, 欢欢喜喜 yields
 * 欢欢. PMI and IDF filters both fail to separate those from real words
 * (欢欢 scores 7.26, 赎罪 8.11). Matching a known lexicon is the honest fix —
 * every reported term is a word, at the cost of missing ones we did not list.
 */
const KEY_TERMS = [
  "耶和华", "神", "主", "耶稣", "基督", "圣灵", "圣洁", "赎罪", "赎罪祭", "燔祭", "献祭",
  "立约", "约", "律法", "诫命", "应许", "救恩", "救赎", "拯救", "赦免", "称义", "成圣",
  "信心", "相信", "盼望", "爱心", "慈爱", "怜悯", "恩典", "恩惠", "平安", "喜乐", "欢喜",
  "荣耀", "颂赞", "赞美", "敬拜", "祷告", "祈求", "呼求", "感谢", "悔改", "回转", "认罪",
  "公义", "公平", "正直", "圣洁", "谦卑", "温柔", "忍耐", "节制", "顺服", "忠心",
  "审判", "刑罚", "定罪", "震怒", "报应", "咒诅", "祝福", "赐福", "保守", "看顾",
  "苦难", "患难", "困苦", "逼迫", "熬炼", "试炼", "安慰", "安息", "怜恤", "眷顾",
  "智慧", "聪明", "知识", "悟性", "训诲", "教导", "吩咐", "命令", "典章", "条例",
  "生命", "永生", "复活", "死亡", "阴间", "灭亡", "得救", "重生", "更新", "变化",
  "天国", "国度", "权柄", "能力", "掌权", "万民", "列国", "外邦", "以色列", "选民",
  "先知", "使徒", "门徒", "牧者", "牧人", "群羊", "羊", "仆人", "管家",
  "妻子", "丈夫", "儿女", "父母", "婚姻", "弟兄", "姊妹", "邻舍",
  "贫穷", "穷乏", "富足", "财物", "玛门", "做工", "劳碌", "殷勤", "耕种", "收割",
  "日子", "时候", "日期", "永远", "世代", "起初", "末后", "再来",
  "舌头", "言语", "嘴唇", "口", "声音", "话语", "道理", "真理", "福音",
  "惧怕", "恐惧", "惊惶", "害怕", "忧虑", "忧愁", "悲伤", "哀哭", "眼泪",
  "心", "灵魂", "肉体", "血气", "罪", "过犯", "不义", "污秽", "邪恶",
];

const KEY_TERM_SET = new Set(KEY_TERMS);

/**
 * Function words and fragment edges that carry no reading signal. A repeated
 * 耶和 (from 耶和华) or 稣的 (from 耶稣的名) is an artifact of counting
 * substrings, not a word the author is emphasising.
 */
const STOP_TERMS = new Set([
  "他们", "我们", "你们", "自己", "他的", "她的", "我的", "你的", "它的",
  "因为", "所以", "但是", "并且", "然而", "于是", "就是", "这样", "那样",
  "一个", "一切", "所有", "什么", "怎么", "这里", "那里", "这些", "那些",
  "可以", "不能", "没有", "已经", "还是", "或者", "如果", "虽然", "只是",
  "的话", "的人", "的事", "之物", "之上", "之下", "之中", "之间", "面前",
]);

/** Terms that only ever occur as a slice of a longer word. */
const FRAGMENT_EDGES = [
  "耶和", "和华", "稣的", "稣基", "督耶", "督的", "神的", "神的",
  "上的", "下的", "中的", "有的", "得的", "说的", "是的",
];

function looksLikeFragment(term) {
  if (STOP_TERMS.has(term)) return true;
  if (FRAGMENT_EDGES.indexOf(term) >= 0) return true;
  // A term ending in a possessive particle is usually a slice, not a unit.
  if (term.length <= 3 && /[的着了地得]$/.test(term)) return true;
  if (term.length <= 2 && /^[的了着地得]$/.test(term)) return true;
  return false;
}

export function repeatedTerms(text, options = {}) {
  const limit = Math.min(Math.max(Number(options.limit) || 8, 1), 20);
  const minCount = Math.max(2, Math.floor(Number(options.minCount) || 2));
  const clean = String(text || "");
  // Count only words we know, longest first, so 耶和华 is matched before 神.
  const ordered = KEY_TERMS.slice().sort((a, b) => b.length - a.length);
  const counts = new Map();
  for (const term of ordered) {
    let at = clean.indexOf(term);
    let n = 0;
    while (at >= 0) { n += 1; at = clean.indexOf(term, at + term.length); }
    if (n > 0) counts.set(term, n);
  }
  // Drop a shorter term when a longer one already accounts for every one of
  // its occurrences (神 inside 耶和华 is not a separate signal).
  for (const [term, n] of [...counts]) {
    for (const [other, m] of counts) {
      if (other === term || other.length <= term.length) continue;
      if (other.indexOf(term) < 0) continue;
      if (m >= n) { counts.delete(term); break; }
    }
  }
  const kept = [...counts.entries()]
    .filter(([term, n]) => n >= minCount)
    .map(([term, n]) => ({ term, count: n }));
  kept.sort((a, b) => b.count - a.count || b.term.length - a.term.length);
  return kept.slice(0, limit);
}

/** Legacy statistical extractor, kept for callers that want raw substrings. */
export function repeatedSubstrings(text, options = {}) {
  const minLength = Math.max(2, Math.floor(Number(options.minLength) || 2));
  const maxLength = Math.max(minLength, Math.floor(Number(options.maxLength) || 8));
  const limit = Math.min(Math.max(Number(options.limit) || 8, 1), 20);
  const clean = String(text || "");
  const counts = new Map();
  for (let size = minLength; size <= maxLength; size++) {
    for (let i = 0; i + size <= clean.length; i++) {
      const piece = clean.slice(i, i + size);
      if (!/^[\u4e00-\u9fa5]+$/.test(piece)) continue;
      counts.set(piece, (counts.get(piece) || 0) + 1);
    }
  }
  // Keep only maximal repeats: a term is dropped when extending it one
  // character left or right keeps the same count. Without this, 只公牛 leaves
  // the fragment 只公 behind and 人的样式 leaves 人的样 — neither is a word.
  const isHan = (ch) => /^[\u4e00-\u9fa5]$/.test(ch);
  const candidates = [];
  for (const [term, n] of counts) {
    if (n < 2 || term.length < minLength) continue;
    // Count occurrences that are NOT inside a longer repeat. A term that only
    // ever appears as part of a longer repeated phrase (只公 inside 只公牛) is
    // a fragment, not a word, and must not be reported.
    let standalone = 0;
    let at = clean.indexOf(term);
    while (at >= 0) {
      const before = at > 0 ? clean.charAt(at - 1) : "";
      const after = at + term.length < clean.length ? clean.charAt(at + term.length) : "";
      const extendable =
        (isHan(before) && (counts.get(before + term) || 0) > n) ||
        (isHan(after) && (counts.get(term + after) || 0) > n);
      if (!extendable) standalone += 1;
      at = clean.indexOf(term, at + 1);
    }
    if (standalone >= 2 && !looksLikeFragment(term)) candidates.push({ term, count: n, standalone });
  }
  candidates.sort((a, b) => b.standalone - a.standalone || b.term.length - a.term.length || b.count - a.count);
  return candidates.slice(0, limit).map((c) => ({ term: c.term, count: c.count }));
}

/**
 * Exegesis aid for one passage: its genre, where it sits in the book, the
 * verses around it, and the words that repeat inside it. Everything here is
 * observation, not interpretation — the notes say what to look for.
 */
export function exegesis(ref, options = {}, corpus = loadCorpus()) {
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  if (!parsed) return { ok: false, error: "无法解析引用：" + String(ref) };
  const book = corpus.books.find((b) => b.id === parsed.bookId);
  if (!book) return { ok: false, error: "找不到书卷 " + parsed.bookId };
  const chapter = parsed.chapter;
  const all = (corpus.byBook.get(book.order) || []).filter((v) => v.chapter === chapter);
  if (all.length === 0) return { ok: false, error: book.zh + " 没有第 " + chapter + " 章" };

  const from = parsed.verseStart === null || parsed.verseStart === undefined ? all[0].verse : parsed.verseStart;
  const to = parsed.verseEnd === null || parsed.verseEnd === undefined ? all[all.length - 1].verse : parsed.verseEnd;
  const rows = all.filter((v) => v.verse >= from && v.verse <= to);
  if (rows.length === 0) return { ok: false, error: "该章该节不存在：" + describeRef(book, parsed) };

  const genre = genreOf(book.id);
  const body = rows.map((v) => v.text).join("");
  const chars = body.length;
  // ~240 characters per minute is a normal reading pace for Chinese prose.
  const minutes = Math.max(1, Math.round(chars / 240));

  return {
    ok: true,
    reference: describeRef(book, Object.assign({}, parsed, {
      chapter: rows[0].chapter, verseStart: rows[0].verse,
      endChapter: rows[rows.length - 1].chapter, verseEnd: rows[rows.length - 1].verse,
    })),
    book: book.zh,
    bookId: book.id,
    bookEnglish: book.en,
    testament: book.testament,
    genre: genre.label,
    genreKey: genre.key,
    genreNote: genre.note,
    genreMixed: genre.mixed,
    chapter,
    chapterVerseCount: all.length,
    position: rows.length === 1
      ? "第 " + rows[0].verse + " 节，全章 " + all.length + " 节"
      : "第 " + rows[0].verse + "–" + rows[rows.length - 1].verse + " 节，全章 " + all.length + " 节",
    chapterRatio: Number(((rows.length / all.length) * 100).toFixed(0)),
    bookChapters: book.chapters,
    bookVerses: book.verses,
    chars,
    minutes,
    verseCount: rows.length,
    verses: rows.map((v) => ({ verse: v.verse, text: v.text })),
    repeated: repeatedTerms(body, { limit: Number(options.limit) || 8 }),
  };
}

/** Format a date in local time as YYYY-MM-DD (toISOString would shift across the UTC boundary). */
export function localDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

/** Day-of-year index (0-based) for a date, clamped into the plan length. */
function dayOfYearIndex(date, days) {
  const start = new Date(date.getFullYear(), 0, 1);
  const diff = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
  // A leap year has one more day than a 365-day plan: fold the extra day onto
  // the last slice instead of wrapping back to Genesis 1.
  const index = Math.max(0, diff);
  return Math.min(index, days - 1);
}

/**
 * Reading plans. Each plan lists the chapters it covers; a day takes a whole
 * number of consecutive chapters, so a reading never starts or stops mid-chapter.
 */
export const PLANS = {
  canon: { label: "全本一年", days: 365, testament: null },
  nt: { label: "新约 90 天", days: 90, testament: "NT" },
  psalms: { label: "诗篇 30 天", days: 30, bookId: "Ps" },
  verses: { label: "全本一年（按节）", days: 365, testament: null, byVerses: true },
};

export function resolvePlan(name) {
  const key = String(name || "").trim();
  return Object.prototype.hasOwnProperty.call(PLANS, key) ? key : "canon";
}

/** The chapter list a plan covers, in canon order. */
function planChapters(corpus, plan) {
  const chapters = [];
  for (const book of corpus.books) {
    if (plan.testament && book.testament !== plan.testament) continue;
    if (plan.bookId && book.id !== plan.bookId) continue;
    for (let chapter = 1; chapter <= book.chapters; chapter++) {
      chapters.push({ order: book.order, book: book.zh, bookId: book.id, chapter });
    }
  }
  return chapters;
}

/**
 * Split a list into the given number of contiguous, evenly sized slices.
 * Using floor(d*n/days) rather than a fixed size keeps the last day whole and
 * makes the slices cover the list exactly once.
 */
function sliceRange(index, total, days) {
  const from = Math.floor((index * total) / days);
  const to = Math.floor(((index + 1) * total) / days);
  return { from, to };
}

/**
 * Daily reading. By default the canon is split by chapter, so every day begins
 * and ends on a chapter boundary; the "verses" plan keeps the old verse split.
 */
export function dailyReading(date = new Date(), daysOrPlan = 365, planName = null) {
  const corpus = loadCorpus();
  let days = 365;
  let planKey = "canon";
  if (typeof daysOrPlan === "string") {
    planKey = resolvePlan(daysOrPlan);
    days = PLANS[planKey].days;
  } else {
    planKey = planName ? resolvePlan(planName) : "canon";
    days = PLANS[planKey].days;
  }
  const plan = PLANS[planKey];
  const dayIndex = dayOfYearIndex(date, days);
  let slice;
  if (plan.byVerses) {
    const total = corpus.verses.length;
    const { from, to } = sliceRange(dayIndex, total, days);
    slice = corpus.verses.slice(from, to);
  } else {
    const chapters = planChapters(corpus, plan);
    const { from, to } = sliceRange(dayIndex, chapters.length, days);
    const picked = chapters.slice(from, to);
    const wanted = new Set(picked.map((c) => c.order + ":" + c.chapter));
    slice = corpus.verses.filter((v) => wanted.has(v.order + ":" + v.chapter));
  }
  const passages = [];
  let current = null;
  for (const v of slice) {
    if (!current || current.book !== v.book || current.chapter !== v.chapter) {
      current = { book: v.book, chapter: v.chapter, verses: [] };
      passages.push(current);
    }
    current.verses.push({ verse: v.verse, text: v.text });
  }
  let span = "";
  if (passages.length > 0) {
    const first = passages[0];
    const last = passages[passages.length - 1];
    span = first.book + first.chapter + ":" + first.verses[0].verse + " — " +
      last.book + last.chapter + ":" + last.verses[last.verses.length - 1].verse;
  }
  return {
    ok: true,
    date: localDateString(date),
    day: dayIndex + 1,
    totalDays: days,
    plan: planKey,
    planLabel: plan.label,
    splitBy: plan.byVerses ? "verse" : "chapter",
    span,
    passages,
    verseCount: slice.length,
  };
}

let crossrefCache = null;

/**
 * Load the cross-reference table, if the optional data file is installed.
 * The file is built by build/fetch-crossref.mjs and ships with the package;
 * when it is absent every crossref call degrades to a clear "not installed".
 */
export function loadCrossref(dataDir = DEFAULT_DATA) {
  if (crossrefCache && crossrefCache.dataDir === dataDir) return crossrefCache;
  const file = path.join(dataDir, "crossref.json");
  if (!fs.existsSync(file)) {
    crossrefCache = { dataDir, available: false, verses: {}, cites: {}, meta: null };
    return crossrefCache;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    // The table stores integer indexes into one shared key list, not repeated
    // "Gen.1.1" strings — same content, about half the file.
    const keys = Array.isArray(parsed.keys) ? parsed.keys : null;
    const decode = (table) => {
      if (!keys || !table) return table || {};
      const out = {};
      for (const [from, targets] of Object.entries(table)) {
        const key = keys[Number(from)];
        if (key === undefined) continue;
        out[key] = targets.map((target) => keys[Number(target)]).filter((target) => target !== undefined);
      }
      return out;
    };
    crossrefCache = {
      dataDir,
      available: true,
      verses: decode(parsed.verses),
      cites: decode(parsed.cites),
      meta: {
        source: parsed.source,
        url: parsed.url,
        license: parsed.license,
        attribution: parsed.attribution,
        minVotes: parsed.minVotes,
        capPerVerse: parsed.capPerVerse,
      },
    };
  } catch (error) {
    void error;
    crossrefCache = { dataDir, available: false, verses: {}, cites: {}, meta: null };
  }
  return crossrefCache;
}

/** Where to look a verse up in the cross-reference table. */
function crossrefKey(bookId, chapter, verse, corpus) {
  const key = bookId + "." + chapter + "." + verse;
  const table = loadCrossref(corpus.dataDir);
  if (table.verses[key] && table.verses[key].length > 0) return key;
  const record = omissionOf(bookId, chapter, verse, corpus.dataDir);
  if (record && record.kind === "merged" && record.into) {
    const host = bookId + "." + chapter + "." + record.into;
    if (table.verses[host] && table.verses[host].length > 0) return host;
  }
  return key;
}

/** Turn "Gen.1.1" into the reference a reader recognises: 创世记1:1. */
function crossrefLabel(target, corpus) {
  const [bookId, chapter, verse] = String(target).split(".");
  const book = corpus.books.find((b) => b.id === bookId);
  if (!book) return target;
  return book.zh + Number(chapter) + ":" + Number(verse);
}

/**
 * Cross references for one verse: the related verses OpenBible's community
 * voted for, resolved to real text so the caller never has to look them up.
 */
export function crossref(ref, options = {}, corpus = loadCorpus()) {
  // Read the table from the same data directory the corpus came from, so a
  // corpus pointed at another install never borrows this one's cross references.
  const table = loadCrossref(corpus.dataDir);
  if (!table.available) {
    return {
      ok: false,
      error: "未安装串珠数据（data/crossref.json）。跑 node build/fetch-crossref.mjs 生成。",
      reference: String(ref),
      entries: [],
    };
  }
  const parsed = typeof ref === "string" ? parseReference(ref, corpus) : ref;
  if (!parsed) return { ok: false, error: "无法解析引用：" + String(ref), reference: String(ref), entries: [] };
  const book = corpus.books.find((b) => b.id === parsed.bookId);
  if (!book) return { ok: false, error: "找不到书卷 " + parsed.bookId, reference: String(ref), entries: [] };
  const chapter = parsed.chapter;
  // A reference can parse yet name a chapter the book does not have.
  const chapterRows = (corpus.byBook.get(book.order) || []).filter((v) => v.chapter === chapter);
  if (chapterRows.length === 0) {
    return { ok: false, error: book.zh + " 没有第 " + chapter + " 章", reference: describeRef(book, parsed), entries: [] };
  }
  const verses = parsed.verseStart === null || parsed.verseStart === undefined
    ? [1]
    : [];
  if (verses.length === 0) {
    const end = parsed.verseEnd === null || parsed.verseEnd === undefined ? parsed.verseStart : parsed.verseEnd;
    for (let v = parsed.verseStart; v <= end; v++) verses.push(v);
  }
  const limit = Math.min(Math.max(Number(options.limit) || 12, 1), 30);
  const entries = [];
  const seen = new Set();
  for (const verse of verses) {
    // A verse the 和合本 merges into its neighbour has no row of its own, so it
    // has no cross references of its own either; the neighbour's are the ones
    // the reader actually wants.
    const key = crossrefKey(book.id, chapter, verse, corpus);
    for (const target of table.verses[key] || []) {
      if (seen.has(target)) continue;
      seen.add(target);
      const [targetBook, targetChapter, targetVerse] = String(target).split(".");
      const targetMeta = corpus.books.find((b) => b.id === targetBook);
      if (!targetMeta) continue;
      const rows = (corpus.byBook.get(targetMeta.order) || []).filter(
        (v) => v.chapter === Number(targetChapter) && v.verse === Number(targetVerse)
      );
      if (rows.length === 0) continue;
      entries.push({
        reference: crossrefLabel(target, corpus),
        book: targetMeta.zh,
        bookId: targetMeta.id,
        chapter: Number(targetChapter),
        verse: Number(targetVerse),
        text: rows[0].text,
      });
      if (entries.length >= limit) break;
    }
    if (entries.length >= limit) break;
  }
  const sourceBook = corpus.books.find((b) => b.id === parsed.bookId);
  return {
    ok: true,
    reference: describeRef(sourceBook, parsed),
    entries,
    available: true,
    attribution: table.meta ? table.meta.attribution : "",
  };
}

/**
 * Book list for the panel's directory view: every book with its chapter count
 * and the verse count of each chapter, so the UI never has to guess.
 */
export function bookIndex() {
  const corpus = loadCorpus();
  const counts = new Map();
  for (const v of corpus.verses) {
    const key = v.order + ":" + v.chapter;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return corpus.books.map((book) => ({
    id: book.id,
    zh: book.zh,
    en: book.en,
    testament: book.testament,
    chapters: book.chapters,
    verses: book.verses,
    chapterVerseCounts: Array.from({ length: book.chapters }, (_, i) => counts.get(book.order + ":" + (i + 1)) || 0),
  }));
}

/**
 * The 30 theme concepts with their hit counts and a representative verse.
 * buildIndex already computes the hit set per theme; this exposes it instead
 * of only using it as a ranking weight.
 */
export function themeIndex() {
  const corpus = loadCorpus();
  const index = buildIndex(corpus);
  const out = [];
  for (const name of Object.keys(THEMES)) {
    const set = index.themeHits.get(name) || new Set();
    const sample = [];
    for (const idx of set) {
      sample.push({
        reference: corpus.verses[idx].book + corpus.verses[idx].chapter + ":" + corpus.verses[idx].verse,
        text: corpus.verses[idx].text,
      });
      if (sample.length >= 3) break;
    }
    out.push({ name, count: set.size, triggers: THEMES[name], sample });
  }
  out.sort((a, b) => b.count - a.count);
  return out;
}

/** Corpus summary. */
export function corpusStats() {
  const corpus = loadCorpus();
  return {
    translation: corpus.meta.name,
    translationId: corpus.meta.translation,
    license: corpus.meta.license,
    year: corpus.meta.year,
    books: corpus.books.length,
    verses: corpus.verses.length,
    themes: Object.keys(THEMES).length,
  };
}

/** Verify citations: every item resolves to real verse text or is reported as not found. */
export function verifyCitations(refs) {
  const corpus = loadCorpus();
  const out = [];
  for (const ref of refs) {
    const list = parseReferenceList(ref, corpus);
    if (list.error) {
      out.push({ ref, ok: false, reason: list.error });
      continue;
    }
    const passages = [];
    const verses = [];
    let failure = "";
    for (const parsed of list.passages) {
      const hit = lookup(parsed, corpus);
      if (!hit.ok) { failure = hit.error; break; }
      for (const p of hit.passages) passages.push(p);
      for (const v of hit.verses) verses.push(v);
    }
    if (failure) {
      out.push({ ref, ok: false, reason: failure });
      continue;
    }
    const named = passages.map((p) => p.book + p.chapter).filter((name, i, all) => all.indexOf(name) === i).join("、");
    const detail = list.passages.length === 1
      ? describeRef(corpus.books.find((b) => b.id === list.passages[0].bookId), list.passages[0])
      : "";
    out.push({
      ref: detail || (named + ":" + passages.map((p) => p.verses.map((v) => v.verse).join(",")).join("; ")),
      ok: true,
      text: verses.map((v) => v.text).join(""),
      verses,
      passages,
    });
  }
  return out;
}
