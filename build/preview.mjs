import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(here, "preview-data.json"), "utf8"));
fs.writeFileSync(path.join(here, "preview-data.js"), "window.__FIXTURES__ = " + JSON.stringify(data) + ";\n");

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>dsh-bible preview</title>
<style>html,body{margin:0;height:100%;background:#fff;color:#1d1d1f}#root{height:100%}</style>
</head>
<body>
<div id="root"></div>
<script src="/tmp/dshb-preview/node_modules/react/umd/react.development.js"></script>
<script src="/tmp/dshb-preview/node_modules/react-dom/umd/react-dom.development.js"></script>
<script>
  window.__ModuleLoader__ = { load(m) { window.__mod = m; } };
  const Q0 = new URLSearchParams(location.search);
  if (Q0.get("look")) {
    try { window.__DSH_BIBLE_APPEARANCE__ = JSON.parse(decodeURIComponent(Q0.get("look"))); } catch (e) {}
  }
  document.body.style.background = Q0.get("bg") || "#fff";
</script>
<script src="../dsh-bible/lib/client.js"></script>
<script src="preview-data.js"></script>
<script>
  const DATA = window.__FIXTURES__;
  window.fetch = async (url, opts) => {
    const body = opts && opts.body ? JSON.parse(opts.body) : {};
    let payload;
    if (/\\/lookup$/.test(url)) {
      const ref = String(body.ref);
      payload = ref === "约3:16" ? DATA.lookup
        : (ref === "创24" || ref === "Gen24") ? DATA.gapLookup
        : { ok: true, result: { ok: false, error: "无法解析引用，示例：约3:16、诗23:1-6、John 3:16" } };
    } else if (/\\/context$/.test(url)) {
      payload = body.mode === "window" ? DATA.window : (/^Gen24/.test(String(body.ref)) ? DATA.gap : DATA.context);
    } else if (/\\/search$/.test(url)) {
      const hits = DATA.search.result.hits;
      const off = Number(body.offset) || 0;
      const lim = Number(body.limit) || 20;
      payload = { ok: true, result: Object.assign({}, DATA.search.result, { offset: off, hits: hits.slice(off, off + lim) }) };
    } else if (/\\/daily$/.test(url)) {
      payload = body.plan === "nt" ? DATA.nt : body.plan === "psalms" ? DATA.psalms : DATA.daily;
    } else if (/\\/crossref$/.test(url)) {
      payload = DATA.crossref;
    } else if (/\\/books$/.test(url)) {
      payload = DATA.books;
    } else if (/\\/themes$/.test(url)) {
      payload = DATA.themes;
    } else if (/\\/exegesis$/.test(url)) {
      payload = DATA.exegesis;
    } else if (/\\/echo$/.test(url)) {
      payload = DATA.echo;
    } else if (/\\/persons$/.test(url)) {
      payload = DATA.persons;
    } else if (/\\/person$/.test(url)) {
      payload = DATA.person;
    } else if (/\\/resources$/.test(url)) {
      payload = body.all === true ? DATA.resources : DATA.resourcesBook;
    } else {
      payload = { ok: false };
    }
    return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
  };

  const Q = new URLSearchParams(location.search);
  const mode = Q.get("mode") || "search";
  const exp = window.__mod.factory((name) => { if (name === "react") return window.React; throw new Error("unexpected module " + name); });
  let Page = null;
  let Settings = null;
  exp.apply({ slots: {
    inject(name, fn) { try { fn(); } catch (e) { console.error(e); } },
    register(def, comp) {
      if (def.name === "main") Page = comp;
      if (def.name === "settings.section") Settings = comp;
      return () => {};
    },
  }});
  const Root = mode === "settings" ? Settings : Page;
  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Root));

  setTimeout(() => {
    const buttons = [...document.querySelectorAll("button")];
    const want = mode === "ref" ? "约3:16" : "妻子";
    if (mode === "daily" || mode === "plan") {
      const head = buttons.find((b) => (b.textContent || "").indexOf("今日读经") >= 0);
      if (head) head.click();
      if (mode === "plan") {
        setTimeout(() => {
          const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "新约 90 天");
          if (btn) btn.click();
        }, 500);
      }
      return;
    }
    if (mode === "ref") {
      const input = document.querySelector("input");
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, want);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const go = buttons.find((b) => b.textContent.trim() === "查询");
      if (go) go.click();
      return;
    }
    if (mode === "appearance") {
      const pill = buttons.find((b) => b.textContent.trim() === "外观");
      if (pill) pill.click();
      return;
    }
    if (mode === "search") {
      const chip = buttons.find((b) => b.textContent.trim() === want);
      if (chip) chip.click();
      return;
    }
    if (mode === "browse" || mode === "themes" || mode === "crossref" || mode === "people" || mode === "resources") {
      const label = mode === "browse" ? "目录" : mode === "themes" ? "主题" : mode === "people" ? "人物" : mode === "resources" ? "推荐" : null;
      if (label) {
        const tab = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === label);
        if (tab) tab.click();
        return;
      }
      const input = document.querySelector("input");
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, "约3:16");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const go = buttons.find((b) => b.textContent.trim() === "查询");
      if (!go) return;
      go.click();
      setTimeout(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").indexOf("相关经文") >= 0);
        if (btn) btn.click();
      }, 400);
      return;
    }
    if (mode === "context" || mode === "window" || mode === "gap") {
      const input = document.querySelector("input");
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(input, mode === "gap" ? "创24" : "约3:16");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const go = buttons.find((b) => b.textContent.trim() === "查询");
      if (!go) return;
      go.click();
      const label = mode === "window" ? "前后文" : "读整章";
      setTimeout(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === label);
        if (btn) btn.click();
      }, 400);
    }
  }, 300);
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(here, "preview.html"), html);

const themed = { theme: "auto", accent: "#2f9e8f", ink: "", paper: "#fbf6ec", font: "kai", size: 16, leading: 2.0, density: "airy", radius: 20, showThemes: true, showQuick: true, showDaily: true };
const dark = { theme: "dark", accent: "#7aa2ff", ink: "", paper: "", font: "sans", size: 15, leading: 1.9, density: "cozy", radius: 16, showThemes: true, showQuick: true, showDaily: true };
const look = (obj) => "&look=" + encodeURIComponent(JSON.stringify(obj));

const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = "file://" + path.join(here, "preview.html");
const shots = [
  ["screenshot-search.png", "mode=search", 920, 1320, ""],
  ["screenshot-verse.png", "mode=ref", 920, 900, ""],
  ["screenshot-daily.png", "mode=daily", 920, 1100, ""],
  ["screenshot-settings.png", "mode=settings", 920, 1500, ""],
  ["screenshot-appearance.png", "mode=appearance", 920, 1400, ""],
  ["screenshot-themed.png", "mode=search", 920, 1320, look(themed)],
  ["screenshot-dark.png", "mode=search", 920, 1320, look(dark)],
  ["screenshot-context.png", "mode=context", 920, 1100, ""],
  ["screenshot-window.png", "mode=window", 920, 900, ""],
  ["screenshot-browse.png", "mode=browse", 920, 1200, ""],
  ["screenshot-themes.png", "mode=themes", 920, 900, ""],
  ["screenshot-crossref.png", "mode=crossref", 920, 1200, ""],
  ["screenshot-plan.png", "mode=plan", 920, 1000, ""],
  ["screenshot-resources.png", "mode=resources", 920, 1400, ""],
  ["screenshot-people.png", "mode=people", 920, 1000, ""],
  ["screenshot-exegesis.png", "mode=ref", 920, 1100, ""],
  ["screenshot-progress.png", "mode=daily", 920, 620, ""],
  ["screenshot-progress-dark.png", "mode=daily", 920, 620, look(dark)],
  ["screenshot-gap.png", "mode=gap", 920, 3000, ""],
];
for (const [name, query, width, height, extra] of shots) {
  const out = path.join(here, name);
  execFileSync(chrome, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--user-data-dir=/tmp/dshb-chrome", "--window-size=" + width + "," + height,
    "--virtual-time-budget=6000", "--allow-file-access-from-files",
    "--screenshot=" + out, base + "?" + query + extra,
  ], { stdio: "ignore" });
  console.log("shot", name, fs.statSync(out).size);
}
