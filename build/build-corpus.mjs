import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, "..");
const RAW = path.join(ROOT, "bible-corpus/raw");
const OUT = path.join(ROOT, "bible-corpus/data");
fs.mkdirSync(OUT, { recursive: true });

const BOOKS = [
  ["Gen","创世记","OT"],["Exod","出埃及记","OT"],["Lev","利未记","OT"],["Num","民数记","OT"],
  ["Deut","申命记","OT"],["Josh","约书亚记","OT"],["Judg","士师记","OT"],["Ruth","路得记","OT"],
  ["1Sam","撒母耳记上","OT"],["2Sam","撒母耳记下","OT"],["1Kgs","列王纪上","OT"],["2Kgs","列王纪下","OT"],
  ["1Chr","历代志上","OT"],["2Chr","历代志下","OT"],["Ezra","以斯拉记","OT"],["Neh","尼希米记","OT"],
  ["Esth","以斯帖记","OT"],["Job","约伯记","OT"],["Ps","诗篇","OT"],["Prov","箴言","OT"],
  ["Eccl","传道书","OT"],["Song","雅歌","OT"],["Isa","以赛亚书","OT"],["Jer","耶利米书","OT"],
  ["Lam","耶利米哀歌","OT"],["Ezek","以西结书","OT"],["Dan","但以理书","OT"],["Hos","何西阿书","OT"],
  ["Joel","约珥书","OT"],["Amos","阿摩司书","OT"],["Obad","俄巴底亚书","OT"],["Jonah","约拿书","OT"],
  ["Mic","弥迦书","OT"],["Nah","那鸿书","OT"],["Hab","哈巴谷书","OT"],["Zeph","西番雅书","OT"],
  ["Hag","哈该书","OT"],["Zech","撒迦利亚书","OT"],["Mal","玛拉基书","OT"],
  ["Matt","马太福音","NT"],["Mark","马可福音","NT"],["Luke","路加福音","NT"],["John","约翰福音","NT"],
  ["Acts","使徒行传","NT"],["Rom","罗马书","NT"],["1Cor","哥林多前书","NT"],["2Cor","哥林多后书","NT"],
  ["Gal","加拉太书","NT"],["Eph","以弗所书","NT"],["Phil","腓立比书","NT"],["Col","歌罗西书","NT"],
  ["1Thess","帖撒罗尼迦前书","NT"],["2Thess","帖撒罗尼迦后书","NT"],["1Tim","提摩太前书","NT"],["2Tim","提摩太后书","NT"],
  ["Titus","提多书","NT"],["Phlm","腓利门书","NT"],["Heb","希伯来书","NT"],["Jas","雅各书","NT"],
  ["1Pet","彼得前书","NT"],["2Pet","彼得后书","NT"],["1John","约翰一书","NT"],["2John","约翰二书","NT"],
  ["3John","约翰三书","NT"],["Jude","犹大书","NT"],["Rev","启示录","NT"],
];

const verses = [];
const bookMeta = [];
for (let i = 0; i < BOOKS.length; i++) {
  const [file, zh, testament] = BOOKS[i];
  const p = path.join(RAW, file + ".json");
  if (!fs.existsSync(p)) { console.error("MISSING", file); continue; }
  const data = JSON.parse(fs.readFileSync(p, "utf8"));
  let count = 0;
  const chapters = [];
  for (const ch of data.chapters || []) {
    let n = 0;
    for (const v of ch.verses || []) {
      verses.push([i + 1, zh, ch.chapter, v.number, v.text]);
      n++;
      count++;
    }
    chapters.push(n);
  }
  bookMeta.push({ order: i + 1, id: file, zh, en: data.englishName || file, testament, chapters: chapters.length, verses: count });
}

// 节级索引：id = 书序:章:节
const versesJson = JSON.stringify(verses);
fs.writeFileSync(path.join(OUT, "verses.json"), versesJson, "utf8");
fs.writeFileSync(path.join(OUT, "books.json"), JSON.stringify({ translation: "cuvs", name: "和合本（简体）", year: 1919, license: "public-domain", books: bookMeta }), "utf8");

const total = verses.reduce((a, v) => a + v[4].length, 0);
console.log(JSON.stringify({ books: bookMeta.length, verses: verses.length, chars: total }));
