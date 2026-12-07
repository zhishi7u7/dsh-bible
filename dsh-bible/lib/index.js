/**
 * dsh-bible host half.
 *
 * Publishes four model-facing tools over the local corpus, one bundled skill
 * provider, and an HTTP bridge the client panel reads. The bridge follows the
 * loopback/same-origin fence: exact route matches, POST only, loopback peer or
 * a trusted host required.
 */
import { defineTool } from "@deepseek-ai/dsh-tools";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { corpusStats, context, crossref, dailyReading, echo, exegesis, lookup, person, personIndex, resources, search, studyPack, verifyCitations, PLANS, THEMES, bookIndex, themeIndex } from "./corpus.js";

const BRIDGE_PREFIX = "/api/dsh-bible";
const MAX_JSON_BODY_BYTES = 64 * 1024;

function parseAuthority(authority) {
  try { return new URL("http://" + authority); } catch { return null; }
}

function isLoopbackAddress(address) {
  const value = String(address === undefined || address === null ? "" : address);
  return value === "127.0.0.1" || value === "::1" || value === "::ffff:127.0.0.1" || /^127\./.test(value);
}

function isLoopbackHostname(hostname) {
  if (hostname === "localhost" || hostname === "[::1]" || hostname === "::1") return true;
  const parts = hostname.split(".");
  return parts.length === 4 && parts[0] === "127" && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

function matchesTrustedAuthority(hostUrl, entry) {
  const entryUrl = parseAuthority(entry);
  if (entryUrl === null) return false;
  return entryUrl.port === "" ? entryUrl.hostname === hostUrl.hostname : entryUrl.host === hostUrl.host;
}

function makeRequestGuard(trust) {
  return function isRequestAllowed(request) {
    const host = request.headers.host;
    if (typeof host !== "string") return false;
    const hostUrl = parseAuthority(host);
    if (hostUrl === null) return false;
    if (request.headers["sec-fetch-site"] === "cross-site") return false;
    const origin = request.headers.origin;
    if (origin !== undefined) {
      try {
        if (new URL(origin).host !== hostUrl.host) return false;
      } catch { return false; }
    }
    if (isLoopbackHostname(hostUrl.hostname)) return isLoopbackAddress(request.socket && request.socket.remoteAddress);
    if (trust.hosts.some((entry) => matchesTrustedAuthority(hostUrl, entry))) return true;
    if (trust.publicHost && matchesTrustedAuthority(hostUrl, trust.publicHost)) return true;
    const localAddress = request.socket && request.socket.localAddress;
    if (typeof localAddress === "string" && localAddress !== "0.0.0.0" && localAddress !== "::") {
      const local = parseAuthority(localAddress.indexOf(":") >= 0 ? "[" + localAddress + "]" : localAddress);
      if (local !== null && local.hostname === hostUrl.hostname) return true;
    }
    return false;
  };
}

/**
 * Exact plugin routes run before the host's /api admission check, so the bridge
 * asks the connection service for the same decision. Without a connection
 * service it fails closed instead of exposing the bridge unauthenticated.
 */
function bridgeAuthRejection(request, connection) {
  // No connection service means this profile runs without host authentication
  // (e.g. a plain `dsh web` on loopback). The Host/origin fence below is then
  // the whole guard; fail open to it rather than making the panel unusable.
  if (connection === undefined || connection === null) return undefined;
  const admit = connection.admit;
  if (typeof admit === "function") {
    try {
      const admission = admit.call(connection, request);
      if (admission && typeof admission === "object" && "rejection" in admission) return admission.rejection;
      if (admission && typeof admission === "object" && "peer" in admission) return undefined;
      return undefined;
    } catch (error) { void error; return undefined; }
  }
  const reject = connection.requestRejection;
  if (typeof reject !== "function") return undefined;
  try { return reject.call(connection, request) ?? undefined; } catch (error) { void error; return undefined; }
}

function writeJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "referrer-policy": "no-referrer" });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_JSON_BODY_BYTES) { resolve(undefined); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { resolve(undefined); }
    });
    req.on("error", () => resolve(undefined));
  });
}

function renderDay(day) {
  return day.passages.map((p) => {
    const body = p.verses.map((v) => v.verse + " " + v.text).join("");
    return p.book + p.chapter + ": " + body;
  }).join("\n");
}

/** Model-facing tools. */
function registerTools(ctx) {
  ctx.inject(["tools"], (sctx) => {
    const disposers = [];
    const own = (definition) => { disposers.push(sctx.tools.register(definition)); };

    own(defineTool({
      name: "bible_lookup",
      description: "按引用查和合本经文。引用写法：约3:16、诗23:1-6、创1:1-2:3（跨章）、约3:16,17（并列节）、约3:16; 罗5:8（多段）、约翰福音3:16、John 3:16。要引用圣经时必须先用本工具核实原文，不要凭记忆写出书卷章:节。",
      parameters: {
        references: {
          type: "array",
          description: "一组引用，例如 [\"约3:16\", \"诗23:1-6\", \"约3:16,17\"]",
          items: { type: "string" },
        },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            results: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  ref: { type: "string" },
                  ok: { type: "boolean" },
                  text: { type: "string" },
                  reason: { type: "string" },
                  passages: {
                    type: "array",
                    items: {
                      type: "object",
                      additionalProperties: false,
                      properties: {
                        book: { type: "string" },
                        chapter: { type: "number" },
                        verses: {
                          type: "array",
                          items: {
                            type: "object",
                            additionalProperties: false,
                            properties: {
                              verse: { type: "number" },
                              text: { type: "string" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        render(args, value) {
          const blocks = value.results.map((r) => {
            if (!r.ok) return "- " + r.ref + " （未找到：" + (r.reason || "") + "）";
            const passages = r.passages || [];
            if (passages.length > 1) {
              return passages.map((p) =>
                p.book + p.chapter + ": " + p.verses.map((v) => v.verse + " " + v.text).join("")
              ).join("\n");
            }
            return "- " + r.ref + "：" + r.text;
          });
          return [{ type: "text", text: "和合本经文：\n" + blocks.join("\n") }];
        },
      },
      execute(args) {
        const refs = Array.isArray(args.references) ? args.references : [];
        return {
          results: verifyCitations(refs).map((r) => ({
            ref: r.ref,
            ok: r.ok,
            text: r.text || "",
            reason: r.reason || "",
            passages: r.passages || [],
          })),
        };
      },
    }));

    own(defineTool({
      name: "bible_context",
      description: "取某一节的上下文：整章，或前后各若干节。查经、解释一段经文、需要看前后文时使用。返回章节边界信息，可继续按上一章/下一章取。",
      parameters: {
        reference: { type: "string", description: "定位引用，例如 约3:16" },
        mode: { type: "string", description: "chapter（整章，默认）或 window（前后文）" },
        before: { type: "number", description: "window 模式：向前取几节，默认 3" },
        after: { type: "number", description: "window 模式：向后取几节，默认 3" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            reference: { type: "string" },
            book: { type: "string" },
            bookId: { type: "string" },
            chapter: { type: "number" },
            anchor: { type: "number" },
            chapterVerseCount: { type: "number" },
            hasPrevChapter: { type: "boolean" },
            hasNextChapter: { type: "boolean" },
            omissions: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  verse: { type: "number" },
                  kind: { type: "string" },
                  into: { type: "number" },
                  note: { type: "string" },
                  text: { type: "string" },
                },
              },
            },
            verses: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  verse: { type: "number" },
                  text: { type: "string" },
                },
              },
            },
            reason: { type: "string" },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.reason || "取上下文失败" }];
          const head = value.book + value.chapter + " 章（共 " + value.chapterVerseCount + " 节）" +
            (value.hasPrevChapter ? " · 有上一章" : "") + (value.hasNextChapter ? " · 有下一章" : "");
          const body = value.verses.map((v) => v.verse + " " + v.text).join("");
          return [{ type: "text", text: head + "\n" + body }];
        },
      },
      execute(args) {
        const mode = args.mode === "window" ? "window" : "chapter";
        const result = context(args.reference, {
          mode,
          before: mode === "window" ? (Number(args.before) || 3) : 0,
          after: mode === "window" ? (Number(args.after) || 3) : 0,
        });
        if (!result.ok) {
          return { ok: false, reason: result.error, reference: "", book: "", bookId: "", chapter: 0, anchor: 0, chapterVerseCount: 0, hasPrevChapter: false, hasNextChapter: false, omissions: [], verses: [] };
        }
        return {
          ok: true,
          reference: result.reference,
          book: result.book,
          bookId: result.bookId,
          chapter: result.chapter,
          anchor: result.anchor,
          chapterVerseCount: result.chapterVerseCount,
          hasPrevChapter: result.hasPrevChapter,
          hasNextChapter: result.hasNextChapter,
          omissions: result.omissions || [],
          verses: result.verses,
          reason: "",
        };
      },
    }));

    own(defineTool({
      name: "bible_search",
      description: "按关键词或主题检索和合本经文（BM25 词法 + 主题概念混合排序）。用于找经文依据、找同一主题的多处经文。",
      parameters: {
        query: { type: "string", description: "关键词或主题，例如 惧怕、知足、牧养" },
        limit: { type: "number", description: "返回条数，默认 12" },
        book: { type: "string", description: "限定书卷，中文或英文 id 都行：诗篇、诗、Ps、John" },
        testament: { type: "string", description: "限定约：新约/旧约 或 NT/OT" },
        offset: { type: "number", description: "跳过前 N 条，用于翻页；配合 hitCount 判断还有没有下一页" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            query: { type: "string" },
            hitCount: { type: "number" },
            offset: { type: "number" },
            error: { type: "string" },
            themes: { type: "array", items: { type: "string" } },
            hits: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  reference: { type: "string" },
                  text: { type: "string" },
                  score: { type: "number" },
                },
              },
            },
          },
        },
        render(args, value) {
          if (value.error) return [{ type: "text", text: value.error }];
          const lines = value.hits.map((h) => "- " + h.reference + "（" + h.score + "）：" + h.text);
          const head = (value.themes.length > 0 ? "命中主题：" + value.themes.join("、") + "\n" : "") +
            "共 " + value.hitCount + " 处命中，本页第 " + (value.offset + 1) + "–" + (value.offset + value.hits.length) + " 处\n";
          return [{ type: "text", text: head + (lines.join("\n") || "没有匹配的经文") }];
        },
      },
      execute(args) {
        const result = search(args.query, {
          limit: Math.min(Math.max(Number(args.limit) || 12, 1), 50),
          offset: Math.max(0, Math.floor(Number(args.offset) || 0)),
          book: args.book || null,
          testament: args.testament || null,
        });
        return {
          query: result.query,
          hitCount: result.hitCount || 0,
          offset: result.offset || 0,
          error: result.error || "",
          themes: result.themes || [],
          hits: (result.hits || []).map((h) => ({ reference: h.reference, text: h.text, score: h.score })),
        };
      },
    }));

    own(defineTool({
      name: "bible_daily",
      description: "取指定日期（默认今天）的每日读经段落。默认按章切分全本，也可选新约、诗篇计划。",
      parameters: {
        date: { type: "string", description: "YYYY-MM-DD，省略为今天" },
        plan: { type: "string", description: "canon（全本一年，默认）/ nt（新约 90 天）/ psalms（诗篇 30 天）/ verses（按节切分）" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            date: { type: "string" },
            day: { type: "number" },
            totalDays: { type: "number" },
            plan: { type: "string" },
            span: { type: "string" },
            body: { type: "string" },
          },
        },
        render(args, value) {
          return [{ type: "text", text: value.date + "（" + value.plan + " 第 " + value.day + "/" + value.totalDays + " 天）" + value.span + "\n" + value.body }];
        },
      },
      execute(args) {
        const date = args.date ? new Date(args.date + "T00:00:00") : new Date();
        const day = dailyReading(date, args.plan || "canon");
        return {
          date: day.date,
          day: day.day,
          totalDays: day.totalDays,
          plan: day.planLabel,
          span: day.span,
          body: renderDay(day),
        };
      },
    }));

    own(defineTool({
      name: "bible_crossref",
      description: "查某一节的串珠（交叉引用）：与它相关的经文。查经时想找「还有哪处讲同一件事」用这个，数据来自 OpenBible（CC-BY）。",
      parameters: {
        reference: { type: "string", description: "定位引用，例如 约3:16、诗23:1" },
        limit: { type: "number", description: "返回条数，默认 12，最多 30" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            reference: { type: "string" },
            error: { type: "string" },
            attribution: { type: "string" },
            entries: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  reference: { type: "string" },
                  text: { type: "string" },
                },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "取串珠失败" }];
          if (value.entries.length === 0) return [{ type: "text", text: value.reference + " 没有串珠条目。" }];
          const lines = value.entries.map((e) => "- " + e.reference + "：" + e.text);
          return [{ type: "text", text: value.reference + " 的相关经文：\n" + lines.join("\n") }];
        },
      },
      execute(args) {
        const result = crossref(args.reference, { limit: Math.min(Math.max(Number(args.limit) || 12, 1), 30) });
        if (!result.ok) {
          return { ok: false, reference: result.reference || "", error: result.error || "", attribution: "", entries: [] };
        }
        return {
          ok: true,
          reference: result.reference,
          error: "",
          attribution: result.attribution || "",
          entries: result.entries.map((e) => ({ reference: e.reference, text: e.text })),
        };
      },
    }));

    own(defineTool({
      name: "bible_exegesis",
      description: "解经辅助：给一段经文，返回它的体裁（叙事/律法/诗歌/先知/书信/启示）、它在全章中的位置、字数与朗读时长，以及段内反复出现的关键词。解释经文前先调这个，按体裁选读法。它只做观察，不做解释。",
      parameters: {
        reference: { type: "string", description: "一段引用，例如 腓2:5-11、太5:3-12、诗23" },
        limit: { type: "number", description: "重复词返回条数，默认 8" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            error: { type: "string" },
            reference: { type: "string" },
            book: { type: "string" },
            genre: { type: "string" },
            genreNote: { type: "string" },
            genreMixed: { type: "string" },
            position: { type: "string" },
            chapterVerseCount: { type: "number" },
            chars: { type: "number" },
            minutes: { type: "number" },
            verseCount: { type: "number" },
            repeated: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  term: { type: "string" },
                  count: { type: "number" },
                },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "取解经信息失败" }];
          const lines = [
            value.reference + "（" + value.book + "）· " + value.genre + " · " + value.verseCount + " 节",
            "位置：" + value.position,
            "体裁提示：" + value.genreNote,
          ];
          if (value.genreMixed) lines.push("体裁混合：" + value.genreMixed);
          lines.push("篇幅：" + value.chars + " 字，约 " + value.minutes + " 分钟读完");
          lines.push(value.repeated.length > 0
            ? "段内反复出现：" + value.repeated.map((r) => r.term + "×" + r.count).join("、")
            : "段内没有明显重复的关键词");
          return [{ type: "text", text: lines.join("\n") }];
        },
      },
      execute(args) {
        const result = exegesis(args.reference, { limit: Number(args.limit) || 8 });
        if (!result.ok) {
          return { ok: false, error: result.error || "", reference: "", book: "", genre: "", genreNote: "", genreMixed: "", position: "", chapterVerseCount: 0, chars: 0, minutes: 0, verseCount: 0, repeated: [] };
        }
        return {
          ok: true,
          error: "",
          reference: result.reference,
          book: result.book,
          genre: result.genre,
          genreNote: result.genreNote,
          genreMixed: result.genreMixed || "",
          position: result.position,
          chapterVerseCount: result.chapterVerseCount,
          chars: result.chars,
          minutes: result.minutes,
          verseCount: result.verseCount,
          repeated: result.repeated,
        };
      },
    }));

    own(defineTool({
      name: "bible_person",
      description: "查圣经人物：他在哪些章节出现、首次出现在哪、跨多少卷。人名表是人工整理的，含别名与消歧说明。不传 name 时返回全部人物索引。",
      parameters: {
        name: { type: "string", description: "人名，例如 大卫、保罗、彼得；省略则返回人物索引" },
        limit: { type: "number", description: "返回经节条数，默认 30，最多 100" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            error: { type: "string" },
            name: { type: "string" },
            note: { type: "string" },
            caveat: { type: "string" },
            count: { type: "number" },
            first: { type: "string" },
            bookCount: { type: "number" },
            books: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  book: { type: "string" },
                  count: { type: "number" },
                  first: { type: "string" },
                },
              },
            },
            verses: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  reference: { type: "string" },
                  text: { type: "string" },
                },
              },
            },
            people: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  name: { type: "string" },
                  count: { type: "number" },
                  first: { type: "string" },
                },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "查人物失败" }];
          if (!value.name) {
            const lines = value.people.map((p) => "- " + p.name + "：" + p.count + " 节，首现 " + p.first);
            return [{ type: "text", text: "人物索引（" + value.people.length + " 人）：\n" + lines.join("\n") }];
          }
          const head = value.name + " · " + value.count + " 节 · 跨 " + value.bookCount + " 卷 · 首现 " + value.first;
          const parts = [head];
          if (value.note) parts.push("简介：" + value.note);
          if (value.caveat) parts.push("注意：" + value.caveat);
          if (value.books.length > 0) {
            parts.push("分布：" + value.books.slice(0, 8).map((b) => b.book + " " + b.count).join("、"));
          }
          const verses = value.verses.map((v) => "- " + v.reference + "：" + v.text);
          return [{ type: "text", text: parts.join("\n") + (verses.length > 0 ? "\n\n" + verses.join("\n") : "") }];
        },
      },
      execute(args) {
        const wanted = typeof args.name === "string" ? args.name.trim() : "";
        if (!wanted) {
          const index = personIndex();
          if (!index.ok) return { ok: false, error: index.error, name: "", note: "", caveat: "", count: 0, first: "", bookCount: 0, books: [], verses: [], people: [] };
          return {
            ok: true, error: "", name: "", note: "", caveat: "", count: 0, first: "", bookCount: 0,
            books: [], verses: [],
            people: index.people.map((p) => ({ name: p.name, count: p.count, first: p.first })),
          };
        }
        const result = person(wanted, { limit: Math.min(Math.max(Number(args.limit) || 30, 1), 100) });
        if (!result.ok) {
          return { ok: false, error: result.error, name: result.name || wanted, note: "", caveat: "", count: 0, first: "", bookCount: 0, books: [], verses: [], people: [] };
        }
        return {
          ok: true, error: "",
          name: result.name,
          note: result.note,
          caveat: result.caveat || "",
          count: result.count,
          first: result.first,
          bookCount: result.bookCount,
          books: result.books,
          verses: result.verses.map((v) => ({ reference: v.reference, text: v.text })),
          people: [],
        };
      },
    }));

    own(defineTool({
      name: "bible_echo",
      description: "经文回响：找出与这一节最接近的其它经文。不是直接引用（那是串珠），而是共享同一条引用链的「隐性呼应」。讲道找平行经文、比较两处经文的主题时用。",
      parameters: {
        reference: { type: "string", description: "定位引用，例如 约3:16、诗23:1" },
        limit: { type: "number", description: "返回条数，默认 8，最多 20" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            error: { type: "string" },
            reference: { type: "string" },
            entries: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  reference: { type: "string" },
                  text: { type: "string" },
                  score: { type: "number" },
                },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "计算回响失败" }];
          if (value.entries.length === 0) return [{ type: "text", text: value.reference + " 没有找到回响。" }];
          const lines = value.entries.map((e) => "- " + e.reference + "（" + e.score + "）：" + e.text);
          return [{ type: "text", text: value.reference + " 的经文回响：\n" + lines.join("\n") }];
        },
      },
      execute(args) {
        const result = echo(args.reference, { limit: Math.min(Math.max(Number(args.limit) || 8, 1), 20) });
        if (!result.ok) {
          return { ok: false, error: result.error || "", reference: result.reference || "", entries: [] };
        }
        return {
          ok: true,
          error: "",
          reference: result.reference,
          entries: result.entries.map((e) => ({ reference: e.reference, text: e.text, score: e.score })),
        };
      },
    }));

    own(defineTool({
      name: "bible_study",
      description: "组装讲章/灵修素材包：给一个主题或一段经文，一次拿齐分布、代表经文、共现主题、相关人物（经文包还含解经、串珠、回响）。它只提供素材，不写讲章——写的时候配 sermon-outline 技能。",
      parameters: {
        topic: { type: "string", description: "主题词（惧怕、盼望、牧养）或一段经文（腓2:5-11）" },
        limit: { type: "number", description: "代表经文条数，默认 6，最多 12" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            error: { type: "string" },
            kind: { type: "string" },
            topic: { type: "string" },
            reference: { type: "string" },
            genre: { type: "string" },
            genreNote: { type: "string" },
            genreMixed: { type: "string" },
            position: { type: "string" },
            minutes: { type: "number" },
            repeated: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { term: { type: "string" }, count: { type: "number" } },
              },
            },
            themeStats: {
              type: "object",
              additionalProperties: false,
              properties: {
                hitCount: { type: "number" },
                oldTestament: { type: "number" },
                newTestament: { type: "number" },
                bookSpread: { type: "number" },
                themes: { type: "array", items: { type: "string" } },
              },
            },
            representatives: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  reference: { type: "string" },
                  text: { type: "string" },
                  book: { type: "string" },
                  bookCount: { type: "number" },
                  genre: { type: "string" },
                },
              },
            },
            coThemes: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { name: { type: "string" }, count: { type: "number" } },
              },
            },
            relatedPeople: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { name: { type: "string" }, overlap: { type: "number" }, share: { type: "number" } },
              },
            },
            crossref: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { reference: { type: "string" }, text: { type: "string" } },
              },
            },
            echo: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { reference: { type: "string" }, text: { type: "string" }, score: { type: "number" } },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "组装素材包失败" }];
          const out = [];
          if (value.kind === "theme") {
            const st = value.themeStats;
            out.push("主题素材包：" + value.topic);
            out.push("分布：" + st.hitCount + " 处 · 旧约 " + st.oldTestament + " · 新约 " + st.newTestament + " · 跨 " + st.bookSpread + " 卷");
            if (value.coThemes.length > 0) out.push("共现主题：" + value.coThemes.map((t) => t.name).join("、"));
            if (value.relatedPeople.length > 0) out.push("相关人物：" + value.relatedPeople.map((p) => p.name + "(" + p.share + "%)").join("、"));
            out.push("代表经文（按书卷去重）：");
            for (const r of value.representatives) {
              out.push("- " + r.reference + "（" + r.genre + "）：" + r.text);
            }
          } else {
            out.push("经文素材包：" + value.reference + " · " + value.genre + " · " + value.position);
            if (value.genreMixed) out.push("体裁提示：" + value.genreMixed);
            if (value.repeated.length > 0) out.push("重复词：" + value.repeated.map((r) => r.term + "×" + r.count).join("、"));
            if (value.crossref.length > 0) out.push("串珠：" + value.crossref.map((e) => e.reference).join("、"));
            if (value.echo.length > 0) out.push("回响：" + value.echo.map((e) => e.reference).join("、"));
          }
          out.push("");
          out.push("素材到此为止。写讲章时配 sermon-outline 技能。");
          return [{ type: "text", text: out.join("\n") }];
        },
      },
      execute(args) {
        const result = studyPack(args.topic, { limit: Math.min(Math.max(Number(args.limit) || 6, 1), 12) });
        if (!result.ok) {
          return {
            ok: false, error: result.error || "", kind: "", topic: result.topic || "",
            reference: "", genre: "", genreNote: "", genreMixed: "", position: "", minutes: 0,
            repeated: [], themeStats: null, representatives: [], coThemes: [], relatedPeople: [],
            crossref: [], echo: [],
          };
        }
        return {
          ok: true, error: "",
          kind: result.kind,
          topic: result.topic,
          reference: result.reference,
          genre: result.genre,
          genreNote: result.genreNote,
          genreMixed: result.genreMixed || "",
          position: result.position,
          minutes: result.minutes,
          repeated: result.repeated,
          themeStats: result.themeStats,
          representatives: (result.representatives || []).map((r) => ({
            reference: r.reference, text: r.text, book: r.book, bookCount: r.bookCount, genre: r.genre,
          })),
          coThemes: result.coThemes || [],
          relatedPeople: result.relatedPeople || [],
          crossref: (result.crossref || []).map((e) => ({ reference: e.reference, text: e.text })),
          echo: (result.echo || []).map((e) => ({ reference: e.reference, text: e.text, score: e.score })),
        };
      },
    }));

    own(defineTool({
      name: "bible_resources",
      description: "推荐外部学习资源：入门导读（49 天非循序读经计划）、视觉图表（圣经架构与时间轴、启示录结构、约伯记彩色标注等）。用户问「从哪开始读」「有没有整体结构图」时用。内容来自 Basics of the Bible（CC BY-NC-SA 4.0），只给链接不复制正文。",
      parameters: {
        book: { type: "string", description: "可选，书卷（启示录、Rev、约伯记），只返回与这一卷相关的资源" },
        all: { type: "boolean", description: "为 true 时返回全部资源，不按书卷筛选" },
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean" },
            error: { type: "string" },
            total: { type: "number" },
            forBook: { type: "string" },
            attribution: { type: "string" },
            groups: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  label: { type: "string" },
                  hint: { type: "string" },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      additionalProperties: false,
                      properties: {
                        title: { type: "string" },
                        url: { type: "string" },
                        desc: { type: "string" },
                        kind: { type: "string" },
                        lang: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        render(args, value) {
          if (!value.ok) return [{ type: "text", text: value.error || "取推荐资源失败" }];
          const out = [];
          for (const group of value.groups) {
            out.push("## " + group.label);
            if (group.hint) out.push(group.hint);
            for (const item of group.items) {
              out.push("- " + item.title + "（" + (item.lang === "zh-Hans" ? "简体中文" : "英文") + "）：" + item.desc);
              out.push("  " + item.url);
            }
            out.push("");
          }
          out.push("以上资源来自 " + value.attribution + "，只引用链接，正文归原作者。");
          return [{ type: "text", text: out.join("\n") }];
        },
      },
      execute(args) {
        const result = resources({ book: args.book || null, all: args.all === true });
        if (!result.ok) {
          return { ok: false, error: result.error || "", total: 0, forBook: "", attribution: "", groups: [] };
        }
        const src = result.source || {};
        return {
          ok: true,
          error: "",
          total: result.total,
          forBook: result.forBook,
          attribution: (src.site || "") + "（" + (src.author || "") + "，" + (src.license || "") + "）",
          groups: result.groups.map((g) => ({
            label: g.label,
            hint: g.hint,
            items: g.items.map((i) => ({
              title: i.title,
              url: i.url,
              desc: i.desc || "",
              kind: i.kind || "web",
              lang: i.lang || "en",
            })),
          })),
        };
      },
    }));

    own(defineTool({
      name: "bible_corpus_stats",
      description: "报告经文语料的译本、卷数、节数、主题词表规模。回答涉及语料边界时使用。",
      parameters: {},
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            translation: { type: "string" },
            license: { type: "string" },
            books: { type: "number" },
            verses: { type: "number" },
            themes: { type: "number" },
          },
        },
        render(args, value) {
          return [{ type: "text", text: value.translation + "（" + value.license + "）：" + value.books + " 卷，" + value.verses + " 节，" + value.themes + " 个主题。" }];
        },
      },
      execute() {
        const stats = corpusStats();
        return { translation: stats.translation, license: stats.license, books: stats.books, verses: stats.verses, themes: stats.themes };
      },
    }));

    sctx.effect(() => () => { for (const dispose of disposers.splice(0)) dispose(); }, "bible: tools");
  });
}

/** HTTP bridge for the client panel. */
function registerBridge(ctx) {
  const trust = { hosts: [], publicHost: "" };
  const allow = makeRequestGuard(trust);
  // Resolve the connection service per request: it may be provided after this fiber starts.
  const connectionContext = { get: () => undefined };

  ctx.inject(["webStartup"], (sctx) => {
    sctx.effect(() => {
      const startup = sctx.get("webStartup");
      if (!startup) return;
      if (Array.isArray(startup.trustedHosts)) trust.hosts = startup.trustedHosts.slice();
      if (typeof startup.publicUrl === "string" && startup.publicUrl) {
        try { trust.publicHost = new URL(startup.publicUrl).host; } catch (error) { void error; }
      }
    }, "bible: bridge trust");
  });

  ctx.inject(["webServer"], (sctx) => {
    const injectAuth = typeof sctx.inject === "function" ? sctx.inject.bind(sctx) : ctx.inject.bind(ctx);
    injectAuth(["connection.authentication"], (actx) => {
      actx.effect(() => {
        const previous = connectionContext.get;
        connectionContext.get = () => {
          try { return actx.get("connection"); } catch (error) { void error; return undefined; }
        };
        return () => { connectionContext.get = previous; };
      }, "bible: bridge auth");
    });
    const guard = (req, res) => {
      const rejection = bridgeAuthRejection(req, connectionContext.get());
      if (rejection !== undefined) {
        const authError = rejection === 401 || rejection === 403;
        writeJson(res, rejection, { error: authError ? "host authentication required" : "bridge admission unavailable" });
        return false;
      }
      if (!allow(req)) {
        writeJson(res, 403, { error: "requests must come from the local host or a configured trusted host" });
        return false;
      }
      if (req.method !== "POST") {
        writeJson(res, 405, { error: "method not allowed: " + String(req.method) });
        return false;
      }
      return true;
    };

    const routes = [
      { kind: "exact", path: BRIDGE_PREFIX + "/stats", handler: async (req, res) => { if (!guard(req, res)) return; writeJson(res, 200, { ok: true, stats: corpusStats() }); } },
      { kind: "exact", path: BRIDGE_PREFIX + "/lookup", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const ref = body && typeof body.ref === "string" ? body.ref : "";
        writeJson(res, 200, { ok: true, result: lookup(ref) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/context", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const ref = body && typeof body.ref === "string" ? body.ref : "";
        const mode = body && body.mode === "window" ? "window" : "chapter";
        const before = body && Number.isFinite(body.before) ? Math.max(0, Math.floor(Number(body.before))) : 3;
        const after = body && Number.isFinite(body.after) ? Math.max(0, Math.floor(Number(body.after))) : 3;
        writeJson(res, 200, { ok: true, result: context(ref, { mode, before, after }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/search", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const query = body && typeof body.query === "string" ? body.query : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 50) : 15;
        const offset = body && Number.isFinite(body.offset) ? Math.max(0, Math.floor(Number(body.offset))) : 0;
        const book = body && typeof body.book === "string" ? body.book : null;
        const testament = body && typeof body.testament === "string" ? body.testament : null;
        writeJson(res, 200, { ok: true, result: search(query, { limit, offset, book, testament }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/daily", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const date = body && typeof body.date === "string" ? new Date(body.date + "T00:00:00") : new Date();
        const plan = body && typeof body.plan === "string" ? body.plan : "canon";
        writeJson(res, 200, { ok: true, result: dailyReading(Number.isNaN(date.getTime()) ? new Date() : date, plan) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/themes", handler: async (req, res) => {
        if (!guard(req, res)) return;
        writeJson(res, 200, { ok: true, result: themeIndex() });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/exegesis", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const ref = body && typeof body.ref === "string" ? body.ref : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 20) : 8;
        writeJson(res, 200, { ok: true, result: exegesis(ref, { limit }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/crossref", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const ref = body && typeof body.ref === "string" ? body.ref : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 30) : 12;
        writeJson(res, 200, { ok: true, result: crossref(ref, { limit }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/resources", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const book = body && typeof body.book === "string" ? body.book : null;
        const all = body && body.all === true;
        writeJson(res, 200, { ok: true, result: resources({ book, all }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/study", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const topic = body && typeof body.topic === "string" ? body.topic : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 12) : 6;
        writeJson(res, 200, { ok: true, result: studyPack(topic, { limit }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/echo", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const ref = body && typeof body.ref === "string" ? body.ref : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 20) : 8;
        writeJson(res, 200, { ok: true, result: echo(ref, { limit }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/persons", handler: async (req, res) => {
        if (!guard(req, res)) return;
        writeJson(res, 200, { ok: true, result: personIndex() });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/person", handler: async (req, res) => {
        if (!guard(req, res)) return;
        const body = await readJsonBody(req);
        const name = body && typeof body.name === "string" ? body.name : "";
        const limit = body && Number.isFinite(body.limit) ? Math.min(Math.max(Number(body.limit), 1), 100) : 30;
        writeJson(res, 200, { ok: true, result: person(name, { limit }) });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/books", handler: async (req, res) => {
        if (!guard(req, res)) return;
        writeJson(res, 200, { ok: true, result: { books: bookIndex() } });
      } },
      { kind: "exact", path: BRIDGE_PREFIX + "/plans", handler: async (req, res) => {
        if (!guard(req, res)) return;
        writeJson(res, 200, { ok: true, plans: Object.keys(PLANS).map((key) => ({ key, label: PLANS[key].label, days: PLANS[key].days })) });
      } },
    ];

    sctx.effect(() => {
      const disposers = routes.map((route) => sctx.get("webServer").register(route));
      return () => { for (const dispose of disposers) dispose(); };
    }, "bible: bridge routes");
  });
}

/** Bundled skill provider: both skills ship inside this package. */
const SKILL_PROVIDER = "dsh-bible";
const SKILL_RANK = 600;
const SKILLS = [
  { name: "bible-conversation", rank: SKILL_RANK },
  { name: "sermon-outline", rank: SKILL_RANK - 1 },
];
const skillDirOf = (name) => fileURLToPath(new URL("../skills/" + name + "/", import.meta.url));

function parseFrontmatter(raw) {
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const LF = String.fromCharCode(10);
  if (!text.startsWith("---")) return { data: {}, body: text.trim() };
  const end = text.indexOf(LF + "---", 3);
  if (end === -1) return { data: {}, body: text.trim() };
  const head = text.slice(3, end);
  const body = text.slice(end + 4).trim();
  const data = {};
  for (const line of head.split(LF)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    if (!key || key.indexOf(" ") >= 0) continue;
    data[key] = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
  }
  return { data, body };
}

async function readSkill(name) {
  const entry = SKILLS.find((s) => s.name === name);
  if (!entry) return null;
  const raw = await readFile(new URL("../skills/" + name + "/SKILL.md", import.meta.url), "utf8");
  const parsed = parseFrontmatter(raw);
  return {
    name: parsed.data.name || name,
    description: parsed.data.description || "",
    content: parsed.body,
    rank: entry.rank,
  };
}

const provider = {
  name: SKILL_PROVIDER,
  async list() {
    const out = [];
    for (const entry of SKILLS) {
      let skill = null;
      try { skill = await readSkill(entry.name); } catch (error) { void error; continue; }
      if (!skill) continue;
      out.push({
        name: skill.name,
        description: skill.description,
        invocation: { modelInvocable: true, userInvocable: true },
        provider: SKILL_PROVIDER,
        source: "bundled",
        resourceBase: { kind: "directory", path: skillDirOf(entry.name) },
        rank: skill.rank,
        locator: skill.name,
      });
    }
    return out;
  },
  async get(args) {
    const wanted = args && typeof args.name === "string" ? args.name : "";
    const name = SKILLS.some((s) => s.name === wanted) ? wanted : SKILLS[0].name;
    const skill = await readSkill(name);
    return {
      name: skill.name,
      description: skill.description,
      invocation: { modelInvocable: true, userInvocable: true },
      provider: SKILL_PROVIDER,
      source: "bundled",
      resourceBase: { kind: "directory", path: skillDirOf(name) },
      content: skill.content,
    };
  },
};

function registerSkills(ctx) {
  ctx.inject(["skills"], (sctx) => {
    const dispose = sctx.skills.registerProvider(() => provider);
    sctx.effect(() => () => { if (typeof dispose === "function") dispose(); }, "bible: skill provider");
  });
}

export function apply(ctx) {
  registerTools(ctx);
  registerBridge(ctx);
  registerSkills(ctx);
}
