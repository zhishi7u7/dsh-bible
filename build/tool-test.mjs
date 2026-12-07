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
  effect: (fn) => { const d = fn(); return typeof d === "function" ? d : () => {}; },
  get: (name) => {
    if (name === "webServer") return { register: (route) => { routes.push(route); return () => {}; } };
    if (name === "webStartup") return { trustedHosts: [], publicUrl: "" };
    return undefined;
  },
  inject: (deps, fn) => fn(sctx),
};
apply({ inject: (deps, fn) => fn(sctx) });

let pass = 0;
const fails = [];
const check = (label, cond, got) => { if (cond) pass++; else fails.push(label + " -> " + JSON.stringify(got)); };
const tool = (name) => registered.find((t) => t.name === name);

check("eleven tools", registered.length === 11, registered.map((t) => t.name));
check("bible_resources registered", !!tool("bible_resources"), registered.map((t) => t.name));
check("bible_study registered", !!tool("bible_study"), registered.map((t) => t.name));
check("bible_echo registered", !!tool("bible_echo"), registered.map((t) => t.name));
check("bible_exegesis registered", !!tool("bible_exegesis"), registered.map((t) => t.name));
check("bible_person registered", !!tool("bible_person"), registered.map((t) => t.name));
check("bible_crossref registered", !!tool("bible_crossref"), registered.map((t) => t.name));
check("bible_context registered", !!tool("bible_context"), registered.map((t) => t.name));
check("context route registered", routes.some((r) => r.path === "/api/dsh-bible/context"), routes.map((r) => r.path));

const lookupTool = tool("bible_lookup");
const r1 = await lookupTool.execute({ references: ["约3:16,17", "创1:1-2:3", "太99:1"] });
check("lookup multi results", r1.results.length === 3, r1.results.map((r) => r.ref));
check("lookup first has 2 verses", r1.results[0].ok && r1.results[0].passages.length === 2, r1.results[0].passages && r1.results[0].passages.length);
check("lookup cross has 2 chapters", r1.results[1].ok && r1.results[1].passages.length === 2, r1.results[1].passages && r1.results[1].passages.length);
check("lookup bad ref fails", r1.results[2].ok === false, r1.results[2]);
const rendered = lookupTool.output.render({}, r1);
check("lookup renders without crash", rendered[0].text.indexOf("和合本经文") === 0, rendered[0].text.slice(0, 40));

const ctxTool = tool("bible_context");
const c1 = await ctxTool.execute({ reference: "约3:16" });
check("context default is chapter", c1.ok && c1.verses.length === 36, c1.verses && c1.verses.length);
check("context has next chapter", c1.hasNextChapter === true, c1.hasNextChapter);
const c2 = await ctxTool.execute({ reference: "约3:16", mode: "window", before: 2, after: 2 });
check("context window 5 verses", c2.ok && c2.verses.length === 5, c2.verses && c2.verses.length);
const c3 = await ctxTool.execute({ reference: "太99:1" });
check("context bad ref reports reason", c3.ok === false && c3.reason.length > 0, c3);
const cr = ctxTool.output.render({}, c1);
check("context renders head", cr[0].text.indexOf("约翰福音3 章") === 0, cr[0].text.slice(0, 30));

const searchTool = tool("bible_search");
const s1 = await searchTool.execute({ query: "惧怕", limit: 5 });
const s2 = await searchTool.execute({ query: "惧怕", limit: 5, offset: 5 });
check("search exposes hitCount", s1.hitCount > 5, s1.hitCount);
check("search offset works", s2.offset === 5 && s2.hits[0].reference !== s1.hits[0].reference, [s2.offset, s1.hits[0].reference, s2.hits[0].reference]);
const sr = searchTool.output.render({}, s1);
check("search render shows page", sr[0].text.indexOf("共 " + s1.hitCount + " 处命中") > 0, sr[0].text.slice(0, 60));

const statsTool = tool("bible_corpus_stats");
const st = await statsTool.execute({});
check("stats intact", st.verses === 31021 && st.books === 66, st);

const dailyTool = tool("bible_daily");
const d = await dailyTool.execute({ date: "2028-12-31" });
check("daily leap day fixed", d.day === 365, d.day);

// --- new bridge routes ---
check("books route", routes.some((r) => r.path === "/api/dsh-bible/books"), routes.map((r) => r.path));
check("plans route", routes.some((r) => r.path === "/api/dsh-bible/plans"), routes.map((r) => r.path));
check("themes route", routes.some((r) => r.path === "/api/dsh-bible/themes"), routes.map((r) => r.path));

// --- search tool: single char, Chinese filters, error passthrough ---
const sChar = await searchTool.execute({ query: "爱", limit: 3 });
check("tool single char hits", sChar.hitCount === 823, sChar.hitCount);
const sCnBook = await searchTool.execute({ query: "惧怕", book: "诗篇", limit: 2 });
check("tool book filter 诗篇", sCnBook.hitCount === 34, sCnBook.hitCount);
const sCnT = await searchTool.execute({ query: "惧怕", testament: "新约", limit: 2 });
check("tool testament filter 新约", sCnT.hitCount === 71, sCnT.hitCount);
const sBad = await searchTool.execute({ query: "惧怕", book: "不存在的书" });
check("tool bad filter errors", sBad.error.length > 0, sBad.error);
const sBadRender = searchTool.output.render({}, sBad);
check("tool bad filter renders error", sBadRender[0].text.indexOf("找不到书卷") >= 0, sBadRender[0].text.slice(0, 40));

// --- daily tool: plan parameter ---
const dCanon = await dailyTool.execute({ date: "2026-12-04" });
check("daily default is canon", dCanon.plan === "全本一年", dCanon.plan);
check("daily default split", dCanon.span.indexOf("以弗所书") === 0, dCanon.span);
const dNt = await dailyTool.execute({ date: "2026-12-04", plan: "nt" });
check("daily nt plan", dNt.totalDays === 90, dNt.totalDays);
const dPs = await dailyTool.execute({ date: "2026-12-04", plan: "psalms" });
check("daily psalms plan", dPs.totalDays === 30 && dPs.span.indexOf("诗篇") === 0, [dPs.totalDays, dPs.span]);
const dRender = dailyTool.output.render({}, dNt);
check("daily render shows plan", dRender[0].text.indexOf("/90 天") > 0, dRender[0].text.slice(0, 50));

// --- bridge route handlers actually pass the new params ---
function fakeReq(payload) {
  const chunks = [Buffer.from(JSON.stringify(payload))];
  return {
    method: "POST",
    headers: { host: "127.0.0.1:50000" },
    socket: { remoteAddress: "127.0.0.1", localAddress: "127.0.0.1" },
    on(event, fn) {
      if (event === "data") for (const c of chunks) fn(c);
      if (event === "end") fn();
      return this;
    },
    destroy() {},
  };
}
function fakeRes() {
  return {
    code: 0, body: "",
    writeHead(c) { this.code = c; },
    end(b) { this.body = b; },
  };
}
const searchRoute = routes.find((r) => r.path === "/api/dsh-bible/search");
const res1 = fakeRes();
await searchRoute.handler(fakeReq({ query: "惧怕", book: "诗篇", limit: 3 }), res1);
const body1 = JSON.parse(res1.body);
check("bridge forwards book", body1.result.hitCount === 34, body1.result.hitCount);

const res2 = fakeRes();
await searchRoute.handler(fakeReq({ query: "惧怕", testament: "新约" }), res2);
check("bridge forwards testament", JSON.parse(res2.body).result.hitCount === 71, JSON.parse(res2.body).result.hitCount);

const booksRoute = routes.find((r) => r.path === "/api/dsh-bible/books");
const res3 = fakeRes();
await booksRoute.handler(fakeReq({}), res3);
const booksBody = JSON.parse(res3.body);
check("bridge books payload", booksBody.result.books.length === 66, booksBody.result.books.length);

const themesRoute = routes.find((r) => r.path === "/api/dsh-bible/themes");
const res4 = fakeRes();
await themesRoute.handler(fakeReq({}), res4);
const themesBody = JSON.parse(res4.body);
check("bridge themes payload", themesBody.result.length === 30 && themesBody.result[0].count > 0, themesBody.result.length);

const dailyRoute = routes.find((r) => r.path === "/api/dsh-bible/daily");
const res5 = fakeRes();
await dailyRoute.handler(fakeReq({ date: "2026-12-04", plan: "psalms" }), res5);
check("bridge forwards plan", JSON.parse(res5.body).result.totalDays === 30, JSON.parse(res5.body).result.totalDays);

// --- crossref tool ---
const crossTool = tool("bible_crossref");
const cr1 = await crossTool.execute({ reference: "约3:16", limit: 4 });
check("crossref ok", cr1.ok === true, cr1.error);
check("crossref has entries", cr1.entries.length === 4, cr1.entries.length);
check("crossref resolves text", cr1.entries.every((e) => e.text.length > 0), cr1.entries.map((e) => e.reference));
check("crossref knows Rom 5:8", cr1.entries.some((e) => e.reference === "罗马书5:8"), cr1.entries.map((e) => e.reference));
check("crossref attribution", /OpenBible/.test(cr1.attribution), cr1.attribution);
const cRender = crossTool.output.render({}, cr1);
check("crossref renders", cRender[0].text.indexOf("相关经文") > 0, cRender[0].text.slice(0, 40));
const crBad = await crossTool.execute({ reference: "太99:1" });
check("crossref bad ref", crBad.ok === false && crBad.error.length > 0, crBad);
const cBadRender = crossTool.output.render({}, crBad);
check("crossref bad renders error", cBadRender[0].text.length > 0, cBadRender[0].text.slice(0, 30));

const crossRoute = routes.find((r) => r.path === "/api/dsh-bible/crossref");
check("crossref route", !!crossRoute, routes.map((r) => r.path));
const resX = fakeRes();
await crossRoute.handler(fakeReq({ ref: "诗23:1", limit: 3 }), resX);
const bodyX = JSON.parse(resX.body);
check("bridge crossref payload", bodyX.result.ok && bodyX.result.entries.length === 3, bodyX.result.entries && bodyX.result.entries.length);

// --- exegesis tool ---
const exTool = tool("bible_exegesis");
const ex1 = await exTool.execute({ reference: "腓2:5-11" });
check("exegesis ok", ex1.ok === true, ex1.error);
check("exegesis genre epistle", ex1.genre === "书信", ex1.genre);
check("exegesis position", ex1.position.indexOf("第 5–11 节") === 0, ex1.position);
check("exegesis verse count", ex1.verseCount === 7, ex1.verseCount);
check("exegesis repeats are real words", ex1.repeated.length > 0 && ex1.repeated.every((r) => r.term.length >= 1), ex1.repeated);
const ex2 = await exTool.execute({ reference: "利16:1-10" });
check("exegesis genre law", ex2.genre === "律法", ex2.genre);
check("exegesis finds 赎罪", ex2.repeated.some((r) => r.term === "赎罪"), ex2.repeated.map((r) => r.term));
const ex3 = await exTool.execute({ reference: "太5:3-12" });
check("exegesis reports genre mix", ex3.genreMixed.length > 0, ex3.genreMixed);
const ex4 = await exTool.execute({ reference: "太99:1" });
check("exegesis bad ref", ex4.ok === false && ex4.error.length > 0, ex4.error);
const exRender = exTool.output.render({}, ex1);
check("exegesis renders genre", exRender[0].text.indexOf("书信") > 0, exRender[0].text.slice(0, 60));
const exRoute = routes.find((r) => r.path === "/api/dsh-bible/exegesis");
check("exegesis route", !!exRoute, routes.map((r) => r.path));
const resEx = fakeRes();
await exRoute.handler(fakeReq({ ref: "诗23" }), resEx);
check("bridge exegesis payload", JSON.parse(resEx.body).result.genre === "诗歌与智慧", JSON.parse(resEx.body).result.genre);

// --- person tool ---
const personTool = tool("bible_person");
const pe1 = await personTool.execute({ name: "大卫", limit: 3 });
check("person ok", pe1.ok === true, pe1.error);
check("person count", pe1.count === 934, pe1.count);
check("person first appearance", pe1.first === "路得记4:17", pe1.first);
check("person books", pe1.bookCount === 28, pe1.bookCount);
check("person verses limited", pe1.verses.length === 3, pe1.verses.length);
const pe2 = await personTool.execute({ name: "亚伯" });
check("person disambiguates Abel", pe2.count === 28, pe2.count);
const pe3 = await personTool.execute({ name: "利亚" });
check("person disambiguates Leah", pe3.first === "创世记29:16", pe3.first);
const pe4 = await personTool.execute({ name: "马利亚" });
check("person reports caveat", pe4.caveat.length > 0, pe4.caveat);
const pe5 = await personTool.execute({ name: "不存在的人" });
check("person unknown name", pe5.ok === false, pe5.error);
const pe6 = await personTool.execute({});
check("person index", pe6.ok === true && pe6.people.length > 50, pe6.people && pe6.people.length);
const peRender = personTool.output.render({}, pe1);
check("person renders", peRender[0].text.indexOf("大卫") === 0, peRender[0].text.slice(0, 40));

const personsRoute = routes.find((r) => r.path === "/api/dsh-bible/persons");
const personRoute = routes.find((r) => r.path === "/api/dsh-bible/person");
check("persons route", !!personsRoute, routes.map((r) => r.path));
check("person route", !!personRoute, routes.map((r) => r.path));
const resP = fakeRes();
await personRoute.handler(fakeReq({ name: "彼得", limit: 2 }), resP);
check("bridge person payload", JSON.parse(resP.body).result.count === 184, JSON.parse(resP.body).result.count);

// --- echo tool ---
const echoTool = tool("bible_echo");
// 串珠补全后热门经节的竞争者变多，5:24 落到第 6 位；用工具默认的 8 条来看。
const ec1 = await echoTool.execute({ reference: "约3:16", limit: 8 });
check("echo ok", ec1.ok === true, ec1.error);
check("echo returns entries", ec1.entries.length === 8, ec1.entries.length);
check("echo finds John 5:24", ec1.entries.some((e) => e.reference === "约翰福音5:24"), ec1.entries.map((e) => e.reference));
check("echo entries have text", ec1.entries.every((e) => e.text.length > 0), ec1.entries.map((e) => e.reference));
check("echo entries scored", ec1.entries.every((e) => e.score > 0), ec1.entries.map((e) => e.score));
const ec2 = await echoTool.execute({ reference: "诗23:1", limit: 5 });
check("echo Ps23 finds Ezekiel", ec2.entries.some((e) => /以西结书34/.test(e.reference)), ec2.entries.map((e) => e.reference));
const ec3 = await echoTool.execute({ reference: "太99:1" });
check("echo bad ref", ec3.ok === false, ec3.error);
const ecRender = echoTool.output.render({}, ec1);
check("echo renders", ecRender[0].text.indexOf("经文回响") > 0, ecRender[0].text.slice(0, 40));

const echoRoute = routes.find((r) => r.path === "/api/dsh-bible/echo");
check("echo route", !!echoRoute, routes.map((r) => r.path));
const resE = fakeRes();
await echoRoute.handler(fakeReq({ ref: "创1:1", limit: 2 }), resE);
check("bridge echo payload", JSON.parse(resE.body).result.entries.length === 2, JSON.parse(resE.body).result.entries.length);

// --- study pack tool ---
const studyTool = tool("bible_study");
const st1 = await studyTool.execute({ topic: "惧怕", limit: 4 });
check("study theme ok", st1.ok === true, st1.error);
check("study theme kind", st1.kind === "theme", st1.kind);
check("study theme stats", st1.themeStats.hitCount === 357, st1.themeStats.hitCount);
check("study reps limited", st1.representatives.length === 4, st1.representatives.length);
check("study reps one per book", new Set(st1.representatives.map((r) => r.book)).size === st1.representatives.length, st1.representatives.map((r) => r.book));
check("study co-themes", st1.coThemes.length > 0, st1.coThemes);
check("study people share", st1.relatedPeople.every((p) => typeof p.share === "number"), st1.relatedPeople);
const st2 = await studyTool.execute({ topic: "腓2:5-11" });
check("study passage kind", st2.kind === "passage", st2.kind);
check("study passage genre", st2.genre === "书信", st2.genre);
check("study passage crossref", st2.crossref.length > 0, st2.crossref.length);
check("study passage echo", st2.echo.length > 0, st2.echo.length);
const st3 = await studyTool.execute({ topic: "这个词不存在啦" });
check("study rejects nonsense", st3.ok === false, st3.error);
const stRender = studyTool.output.render({}, st1);
check("study renders", stRender[0].text.indexOf("主题素材包") === 0, stRender[0].text.slice(0, 40));
const studyRoute = routes.find((r) => r.path === "/api/dsh-bible/study");
check("study route", !!studyRoute, routes.map((r) => r.path));
const resS = fakeRes();
await studyRoute.handler(fakeReq({ topic: "盼望", limit: 3 }), resS);
check("bridge study payload", JSON.parse(resS.body).result.representatives.length === 3, JSON.parse(resS.body).result.representatives.length);

// --- both skills must be registered ---
const skillProvider = providers[0];
const skillList = await skillProvider.list();
check("two skills", skillList.length === 2, skillList.map((s) => s.name));
check("sermon-outline skill", skillList.some((s) => s.name === "sermon-outline"), skillList.map((s) => s.name));
const sermonSkill = await skillProvider.get({ name: "sermon-outline" });
check("sermon skill has content", sermonSkill.content.length > 500, sermonSkill.content.length);
check("sermon skill names bible_study", sermonSkill.content.indexOf("bible_study") >= 0, "missing");

// --- resources tool ---
const resTool = tool("bible_resources");
const rs1 = await resTool.execute({ all: true });
check("resources ok", rs1.ok === true, rs1.error);
check("resources total", rs1.total === 16, rs1.total);
check("resources groups", rs1.groups.length === 3, rs1.groups.map((g) => g.label));
check("resources attribution", /CC BY-NC-SA/.test(rs1.attribution), rs1.attribution);
check("resources all have urls", rs1.groups.every((g) => g.items.every((i) => i.url.startsWith("https://"))), "bad url");
const rs2 = await resTool.execute({ book: "启示录" });
check("resources by chinese book", rs2.total === 10, rs2.total);
check("resources rev-specific present", rs2.groups.some((g) => g.items.some((i) => i.title.indexOf("启示录") >= 0)), "missing");
const rs3 = await resTool.execute({ book: "Ps" });
check("resources psalms", rs3.total === 9, rs3.total);
const rs4 = await resTool.execute({ book: "不存在的书" });
check("resources bad book", rs4.ok === false, rs4.error);
const rsRender = resTool.output.render({}, rs1);
check("resources renders", rsRender[0].text.indexOf("## 入门导读") === 0, rsRender[0].text.slice(0, 40));
const resRoute = routes.find((r) => r.path === "/api/dsh-bible/resources");
check("resources route", !!resRoute, routes.map((r) => r.path));
const resR = fakeRes();
await resRoute.handler(fakeReq({ all: true }), resR);
check("bridge resources payload", JSON.parse(resR.body).result.total === 16, JSON.parse(resR.body).result.total);

console.log(fails.length === 0 ? "ALL PASS (" + pass + ")" : "FAIL " + fails.length + " / pass " + pass);
for (const f of fails) console.log("  " + f);
