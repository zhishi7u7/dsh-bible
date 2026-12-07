window.__ModuleLoader__.load({
  id: "dsh-bible",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    const react = require("react");
    const h = react.createElement;

    const BRIDGE = "api/dsh-bible";
    const PAGE = 20;
    const CSS_ID = "dsh-bible/panel.css";
    const STORE_KEY = "dsh-bible:appearance:v1";
    const CSS = `
.dshb-page{--ink:#1d1d1f;--line:rgba(60,60,67,.13);--soft:rgba(60,60,67,.042);--muted:rgba(60,60,67,.58);--accent:#3b6ef2;--accentSoft:rgba(59,110,242,.09);--card:rgba(255,255,255,.62);--shadow:0 1px 2px rgba(0,0,0,.03),0 12px 28px rgba(0,0,0,.045);--paper:transparent;--verse-font:"Songti SC","Noto Serif SC","Source Han Serif SC",Georgia,serif;--verse-size:14.5px;--verse-lh:1.85;--gap:16px;--cardPad:16px 18px;--rowPad:9px 2px;--radius:16px;box-sizing:border-box;height:100%;overflow-y:auto;padding:24px 26px 44px;font:14px/1.7 -apple-system,"SF Pro Text","PingFang SC","Segoe UI",system-ui,sans-serif;color:var(--ink);background:var(--paper)}
@media (prefers-color-scheme: dark){.dshb-page{--ink:#f5f5f7;--line:rgba(235,235,245,.14);--soft:rgba(235,235,245,.055);--muted:rgba(235,235,245,.58);--accent:#7aa2ff;--accentSoft:rgba(122,162,255,.15);--card:rgba(255,255,255,.035);--shadow:0 1px 2px rgba(0,0,0,.22),0 14px 34px rgba(0,0,0,.3)}}
.dshb-page.dshb-light{--paper:#ffffff;--ink:#1d1d1f;--line:rgba(60,60,67,.13);--soft:rgba(60,60,67,.042);--muted:rgba(60,60,67,.58);--card:rgba(255,255,255,.62);--shadow:0 1px 2px rgba(0,0,0,.03),0 12px 28px rgba(0,0,0,.045)}
.dshb-page.dshb-dark{--paper:#17181c;--ink:#f5f5f7;--line:rgba(235,235,245,.14);--soft:rgba(235,235,245,.055);--muted:rgba(235,235,245,.58);--card:rgba(255,255,255,.035);--shadow:0 1px 2px rgba(0,0,0,.22),0 14px 34px rgba(0,0,0,.3)}
.dshb-inner{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:var(--gap)}
.dshb-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:0 2px}
.dshb-brand{display:flex;align-items:center;gap:11px}
.dshb-seal{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:11px;border:1px solid var(--line);background:var(--soft);font-size:15px;font-weight:600;color:var(--muted)}
.dshb-title{margin:0;font-size:19px;font-weight:640;letter-spacing:-.01em;line-height:1.3}
.dshb-sub{margin:3px 0 0;font-size:12px;color:var(--muted);line-height:1.6}
.dshb-headRight{display:flex;align-items:center;gap:8px;flex:none}
.dshb-tag{flex:none;padding:3px 9px;border-radius:999px;border:1px solid var(--line);font-size:11.5px;color:var(--muted);white-space:nowrap}
.dshb-pill{padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:12px;line-height:1.7;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-pill:hover{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-card{border:1px solid var(--line);border-radius:var(--radius);padding:var(--cardPad);background:var(--card);box-shadow:var(--shadow);box-sizing:border-box}
.dshb-searchRow{display:flex;gap:8px;align-items:center}
.dshb-input{flex:1;min-width:0;height:38px;padding:0 13px;border-radius:11px;border:1px solid var(--line);background:var(--soft);color:inherit;font:inherit;font-size:14px;outline:none;transition:border-color .16s,box-shadow .16s}
.dshb-input::placeholder{color:var(--muted)}
.dshb-input:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accentSoft)}
.dshb-btn{flex:none;height:38px;padding:0 16px;border-radius:11px;border:1px solid transparent;background:var(--accent);color:#fff;font:inherit;font-size:14px;font-weight:560;cursor:pointer;white-space:nowrap;transition:filter .16s,transform .06s}
.dshb-btn:hover:not(:disabled){filter:brightness(1.07)}
.dshb-btn:active:not(:disabled){transform:translateY(.5px)}
.dshb-btn:disabled{opacity:.55;cursor:default}
.dshb-hint{margin:9px 2px 0;font-size:12px;color:var(--muted);line-height:1.6}
.dshb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.dshb-chip{padding:2px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:12px;line-height:1.8;cursor:pointer;opacity:.85;transition:color .16s,border-color .16s,background .16s}
.dshb-chip:hover:not(:disabled){border-color:var(--accent);color:var(--accent);background:var(--accentSoft);opacity:1}
.dshb-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:15px 2px 8px;font-size:12.5px;color:var(--muted)}
.dshb-meta b{color:inherit;font-weight:600}
.dshb-kw{color:inherit;font-weight:600;font-size:13px}
.dshb-themeTag{padding:1px 8px;border-radius:999px;background:var(--accentSoft);color:var(--accent);font-size:11.5px;line-height:1.7}
.dshb-row{display:grid;grid-template-columns:116px minmax(0,1fr);gap:12px;padding:var(--rowPad);border-top:1px solid var(--line);align-items:start}
.dshb-row:first-child{border-top:0}
.dshb-refBtn{justify-self:start;max-width:100%;padding:1px 7px;margin-top:1px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);font:11px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer;text-align:left;white-space:normal;overflow-wrap:anywhere;transition:color .14s,border-color .14s,background .14s}
.dshb-refBtn:hover{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-text{margin:0;font-family:var(--verse-font);font-size:var(--verse-size);line-height:var(--verse-lh);letter-spacing:.01em;word-break:break-word}
.dshb-verses{margin-top:10px;border-top:1px solid var(--line);padding-top:4px}
.dshb-vline{display:grid;grid-template-columns:32px minmax(0,1fr);gap:8px;padding:5px 0}
.dshb-vnum{font:11px/2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--muted);text-align:right}
.dshb-vtext{font-family:var(--verse-font);font-size:calc(var(--verse-size) + .5px);line-height:calc(var(--verse-lh) + .07);letter-spacing:.01em}
.dshb-refHead{display:flex;align-items:baseline;flex-wrap:wrap;gap:10px;margin-top:14px}
.dshb-refName{font-size:15px;font-weight:600}
.dshb-refMeta{font-size:12px;color:var(--muted)}
.dshb-hit{background:var(--accentSoft);color:var(--accent);border-radius:3px;padding:0 1px;font-weight:600}
.dshb-vlineOn .dshb-vnum{color:var(--accent);font-weight:600}
.dshb-vlineOmit{grid-template-columns:32px minmax(0,1fr);gap:8px;padding:2px 0}
.dshb-vlineOmit .dshb-vnum{color:var(--muted);opacity:.55}
.dshb-vtextOmit{font-family:var(--verse-font);font-size:calc(var(--verse-size) - 2px);line-height:calc(var(--verse-lh) + .07);color:var(--muted);font-style:italic;border-left:2px solid var(--line);padding-left:8px;margin-left:2px}
.dshb-ctxBar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.dshb-ctxBtn{padding:3px 9px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:12px;line-height:1.7;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-ctxBtn:hover:not(:disabled){color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-ctxBtn:disabled{opacity:.4;cursor:default}
.dshb-ctxSpacer{flex:1}
.dshb-hist{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;font-size:12px;color:var(--muted)}
.dshb-histBtn{padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:11.5px;line-height:1.8;cursor:pointer;opacity:.85}
.dshb-histBtn:hover{border-color:var(--accent);color:var(--accent);background:var(--accentSoft);opacity:1}
.dshb-more{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding-top:12px;border-top:1px dashed var(--line);font-size:12px;color:var(--muted)}
.dshb-moreBtn{padding:5px 12px;border-radius:9px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:12.5px;line-height:1.7;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-moreBtn:hover:not(:disabled){color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-moreBtn:disabled{opacity:.5;cursor:default}
.dshb-err{margin:12px 2px 0;padding:8px 12px;border-radius:10px;background:rgba(255,59,48,.08);color:#d70015;font-size:12.5px;line-height:1.6}
@media (prefers-color-scheme: dark){.dshb-err{background:rgba(255,69,58,.12);color:#ff8078}}
.dshb-note{margin:12px 2px 0;padding:8px 12px;border-radius:10px;background:var(--soft);color:var(--muted);font-size:12.5px;line-height:1.6}
.dshb-empty{margin:14px 2px 2px;font-size:12.5px;color:var(--muted)}
.dshb-daily{padding:0;overflow:hidden}
.dshb-dailyHead{display:flex;width:100%;align-items:center;justify-content:space-between;gap:14px;padding:14px 18px 11px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dshb-dailyTitle{font-size:14px;font-weight:600}
.dshb-dailySub{margin-top:3px;font-size:12px;color:var(--muted)}
.dshb-chev{flex:none;color:var(--muted);transition:transform .18s}
.dshb-chevOpen{transform:rotate(180deg)}
.dshb-exegesis{margin-top:12px;padding:10px 12px;border-radius:11px;background:var(--soft);border:1px solid var(--line)}
.dshb-exegesisHead{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}
.dshb-exegesisGenre{font-size:12.5px;font-weight:600;color:var(--accent)}
.dshb-exegesisMeta{font-size:11.5px;color:var(--muted)}
.dshb-exegesisNote{margin-top:6px;font-size:12px;line-height:1.65;color:var(--muted)}
.dshb-exegesisMixed{margin-top:5px;font-size:11.5px;line-height:1.6;color:var(--muted);opacity:.85}
.dshb-terms{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.dshb-term{padding:1px 8px;border-radius:999px;background:var(--accentSoft);color:var(--accent);font-size:11.5px;line-height:1.8}
.dshb-termCount{opacity:.7;margin-left:3px}
.dshb-echo{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.dshb-echoRow{display:grid;grid-template-columns:110px minmax(0,1fr) 34px;gap:10px;padding:5px 0;align-items:start}
.dshb-echoScore{font:11px/2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--muted);text-align:right}
.dshb-personGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;margin-top:12px}
.dshb-personBtn{display:flex;flex-direction:column;gap:1px;padding:7px 10px;border-radius:9px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-personBtn:hover,.dshb-personBtn.on{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-personName{font-size:13px;font-weight:560}
.dshb-personMeta{font-size:11px;color:var(--muted)}
.dshb-personBtn.on .dshb-personMeta{color:var(--accent);opacity:.8}
.dshb-personHead{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.dshb-personTitle{font-size:14px;font-weight:600}
.dshb-personNote{margin-top:3px;font-size:12px;color:var(--muted);line-height:1.6}
.dshb-personCaveat{margin-top:6px;padding:7px 10px;border-radius:9px;background:var(--soft);font-size:11.5px;line-height:1.6;color:var(--muted)}
.dshb-resInline{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:11.5px}
.dshb-resInlineLabel{color:var(--muted)}
.dshb-resInlineLink{padding:1px 8px;border-radius:6px;border:1px solid var(--line);color:inherit;text-decoration:none;line-height:1.8;transition:color .14s,border-color .14s,background .14s}
.dshb-resInlineLink:hover{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-resGroup{margin-top:16px}
.dshb-resGroupHead{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}
.dshb-resGroupLabel{font-size:13px;font-weight:600}
.dshb-resGroupHint{margin-top:4px;font-size:11.5px;line-height:1.6;color:var(--muted)}
.dshb-resList{display:flex;flex-direction:column;gap:6px;margin-top:9px}
.dshb-resItem{display:block;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:transparent;text-decoration:none;color:inherit;transition:color .14s,border-color .14s,background .14s}
.dshb-resItem:hover{border-color:var(--accent);background:var(--accentSoft)}
.dshb-resTitle{font-size:13px;font-weight:560;line-height:1.5}
.dshb-resExt{font-size:10.5px;color:var(--muted);margin-left:6px;font-weight:400}
.dshb-resDesc{margin-top:3px;font-size:11.5px;line-height:1.65;color:var(--muted)}
.dshb-resItem:hover .dshb-resDesc{color:inherit;opacity:.85}
.dshb-resLang{display:inline-block;margin-top:5px;padding:0 6px;border-radius:5px;border:1px solid var(--line);font-size:10.5px;line-height:1.8;color:var(--muted)}
.dshb-resItem:hover .dshb-resLang{color:var(--accent);border-color:var(--accent)}
.dshb-credit{margin-top:14px;padding-top:10px;border-top:1px solid var(--line);font-size:11px;line-height:1.7;color:var(--muted)}
.dshb-credit a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.dshb-bookBar{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.dshb-bookTag{padding:1px 7px;border-radius:6px;border:1px solid var(--line);font-size:11px;line-height:1.8;color:var(--muted)}
.dshb-progressRow{display:flex;align-items:center;gap:10px;padding:1px 18px 11px}
.dshb-progress{flex:1;min-width:0;height:6px;border-radius:999px;background:var(--soft);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.dshb-progressFill{display:block;height:100%;border-radius:999px;background:var(--accent);transition:width .35s cubic-bezier(.4,0,.2,1)}
.dshb-progressPct{flex:none;font-size:11px;line-height:1;color:var(--muted);font-variant-numeric:tabular-nums;letter-spacing:.02em}
.dshb-dailyBody{max-height:420px;overflow-y:auto;padding:2px 18px 16px}
.dshb-chapter{margin:12px 0 4px;font-size:12px;color:var(--muted);letter-spacing:.04em}
.dshb-foot{margin:2px 2px 0;font-size:11.5px;color:var(--muted);text-align:center;line-height:1.7}
.dshb-skel{margin-top:14px;height:60px;border-radius:12px;background:linear-gradient(90deg,var(--soft),transparent,var(--soft));background-size:200% 100%;animation:dshbShimmer 1.4s linear infinite}
@keyframes dshbShimmer{from{background-position:200% 0}to{background-position:-200% 0}}
@media (prefers-reduced-motion: reduce){.dshb-skel{animation:none}}
.dshb-settings{display:flex;flex-direction:column;gap:12px;max-width:640px}
.dshb-settingsPage{height:auto;overflow:visible;background:transparent;padding:0}
.dshb-sec{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px 16px;box-sizing:border-box}
.dshb-secTitle{margin:0;font-size:13.5px;font-weight:600;line-height:1.5}
.dshb-secHint{margin:3px 0 0;font-size:12px;color:var(--muted);line-height:1.6}
.dshb-field{display:flex;flex-direction:column;gap:7px;margin-top:14px}
.dshb-fieldHead{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.dshb-fieldLabel{font-size:12.5px;font-weight:600}
.dshb-fieldValue{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.dshb-seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;overflow:hidden;width:fit-content;max-width:100%}
.dshb-segBtn{padding:5px 12px;border:0;border-right:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:12.5px;line-height:1.6;cursor:pointer;transition:background .14s,color .14s}
.dshb-segBtn:last-child{border-right:0}
.dshb-segBtn.on{background:var(--accent);color:#fff}
.dshb-swatches{display:flex;flex-wrap:wrap;gap:9px;align-items:center}
.dshb-swatch{width:24px;height:24px;border-radius:50%;border:0;padding:0;cursor:pointer;background:var(--sw);box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);transition:transform .12s}
.dshb-swatch:hover{transform:scale(1.08)}
.dshb-swatch.on{box-shadow:0 0 0 2px var(--card,#fff),0 0 0 3.5px var(--sw)}
.dshb-colorRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dshb-color{width:36px;height:30px;padding:0;border:1px solid var(--line);border-radius:9px;background:transparent;cursor:pointer}
.dshb-hex{width:98px;height:30px;padding:0 9px;border:1px solid var(--line);border-radius:9px;background:var(--soft);color:inherit;font:12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;outline:none}
.dshb-hex:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accentSoft)}
.dshb-ghost{padding:4px 10px;border-radius:9px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:12px;line-height:1.7;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-ghost:hover{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-range{width:100%;height:18px;accent-color:var(--accent);cursor:pointer}
.dshb-toggleRow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--line)}
.dshb-toggleRow:first-of-type{border-top:0}
.dshb-toggleText{display:flex;flex-direction:column;gap:1px;font-size:12.5px}
.dshb-toggleHint{font-size:11.5px;color:var(--muted)}
.dshb-switch{appearance:none;-webkit-appearance:none;flex:none;width:36px;height:21px;border-radius:999px;background:var(--line);position:relative;cursor:pointer;transition:background .16s;border:0;margin:0}
.dshb-switch::after{content:"";position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;background:#fff;transition:transform .16s;box-shadow:0 1px 2px rgba(0,0,0,.18)}
.dshb-switch:checked{background:var(--accent)}
.dshb-switch:checked::after{transform:translateX(15px)}
.dshb-previewCard{margin-top:2px}
.dshb-settingsFoot{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:11.5px;color:var(--muted);padding:0 2px}
.dshb-planRow{display:flex;flex-wrap:wrap;gap:5px;padding:0 18px 11px}
.dshb-planBtn{padding:2px 9px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:11.5px;line-height:1.8;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-planBtn:hover{color:var(--accent);border-color:var(--accent)}
.dshb-planBtn.on{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-note{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.dshb-noteHead{display:flex;align-items:center;gap:6px}
.dshb-noteLabel{font-size:12px;color:var(--muted)}
.dshb-noteBody{margin-top:8px;display:flex;flex-direction:column;gap:7px}
.dshb-noteInput{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:inherit;font:inherit;font-size:13px;line-height:1.7;resize:vertical;outline:none}
.dshb-noteInput:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accentSoft)}
.dshb-noteFoot{display:flex;gap:6px;align-items:center}
.dshb-crossref{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.dshb-crossref .dshb-dailyHead{padding:0}
.dshb-crossref .dshb-dailyBody{max-height:280px;padding:8px 0 0}
.dshb-tabs{display:flex;gap:2px;padding:3px;border-radius:11px;border:1px solid var(--line);background:var(--soft);width:fit-content;max-width:100%}
.dshb-tab{padding:5px 14px;border:0;border-radius:8px;background:transparent;color:var(--muted);font:inherit;font-size:12.5px;line-height:1.7;cursor:pointer;transition:color .14s,background .14s}
.dshb-tab:hover{color:var(--accent)}
.dshb-tab.on{background:var(--accent);color:#fff}
.dshb-bookGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px;margin-top:12px}
.dshb-bookBtn{display:flex;flex-direction:column;gap:1px;padding:7px 10px;border-radius:9px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-bookBtn:hover{border-color:var(--accent);background:var(--accentSoft)}
.dshb-bookBtn.on{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-bookName{font-size:13px;font-weight:560}
.dshb-bookMeta{font-size:11px;color:var(--muted)}
.dshb-bookBtn.on .dshb-bookMeta{color:var(--accent);opacity:.8}
.dshb-testament{margin:16px 2px 4px;font-size:12px;color:var(--muted);letter-spacing:.04em}
.dshb-chGrid{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
.dshb-chBtn{min-width:34px;padding:4px 8px;border-radius:7px;border:1px solid var(--line);background:transparent;color:inherit;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-chBtn:hover{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-themeGrid{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.dshb-themeBtn{padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:12.5px;line-height:1.8;cursor:pointer;transition:color .14s,border-color .14s,background .14s}
.dshb-themeBtn:hover,.dshb-themeBtn.on{color:var(--accent);border-color:var(--accent);background:var(--accentSoft)}
.dshb-themeCount{font-size:11px;color:var(--muted);margin-left:5px}
.dshb-themeBtn.on .dshb-themeCount{color:var(--accent);opacity:.8}
.dshb-filterRow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
.dshb-filterLabel{font-size:12px;color:var(--muted);margin-right:2px}
.dshb-sel{height:30px;padding:0 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:inherit;font:inherit;font-size:12.5px;outline:none;cursor:pointer}
.dshb-sel:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accentSoft)}
@media (max-width:520px){.dshb-page{padding:18px 14px 32px}.dshb-row{grid-template-columns:104px minmax(0,1fr);gap:9px}.dshb-headRight .dshb-tag{display:none}.dshb-bookGrid{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}}
`;


    /** 面板样式只注入一次；热重载时同一个 <style> 直接换内容。 */
    function ensureCss() {
      if (typeof document === "undefined") return;
      const selector = 'style[data-plugin-css="' + CSS_ID + '"]';
      let tag = document.querySelector(selector);
      if (tag === null) {
        tag = document.createElement("style");
        tag.dataset.plugin = "dsh-bible";
        tag.dataset.pluginCss = CSS_ID;
        document.head.appendChild(tag);
      }
      if (tag.textContent !== CSS) tag.textContent = CSS;
    }

    function bridgeUrl(endpoint) {
      try { return new URL(BRIDGE + "/" + endpoint, document.baseURI).toString(); }
      catch { return "/" + BRIDGE + "/" + endpoint; }
    }
    async function call(endpoint, body) {
      const response = await fetch(bridgeUrl(endpoint), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body || {}),
      });
      if (!response.ok) throw new Error("bible bridge " + response.status);
      return response.json();
    }

    // ---------- 外观设置 ----------

    const FONTS = {
      serif: { label: "宋体", stack: '"Songti SC","Noto Serif SC","Source Han Serif SC",Georgia,serif' },
      sans: { label: "黑体", stack: '-apple-system,"SF Pro Text","PingFang SC","Segoe UI",system-ui,sans-serif' },
      kai: { label: "楷体", stack: '"Kaiti SC","STKaiti","Noto Serif SC",Georgia,serif' },
    };
    const DENSITY = {
      compact: { label: "紧凑", gap: 10, cardPad: "12px 14px", rowPad: "7px 2px" },
      cozy: { label: "适中", gap: 16, cardPad: "16px 18px", rowPad: "9px 2px" },
      airy: { label: "宽松", gap: 20, cardPad: "18px 20px", rowPad: "12px 2px" },
    };
    const ACCENTS = ["#3b6ef2", "#0ea5e9", "#2f9e8f", "#22a06b", "#c9a227", "#e08a1e", "#e5484d", "#d64a8a", "#8b5cf6", "#64748b", "#8d6e63", "#1d1d1f"];
    const DEFAULTS = {
      theme: "auto", accent: "#3b6ef2", ink: "", paper: "", font: "serif",
      size: 14.5, leading: 1.85, density: "cozy", radius: 16,
      showThemes: true, showQuick: true, showDaily: true,
    };

    function normalizeHex(input) {
      const s = String(input || "").trim().replace(/^#/, "").toLowerCase();
      if (/^[0-9a-f]{6}$/.test(s)) return "#" + s;
      if (/^[0-9a-f]{3}$/.test(s)) return "#" + s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
      return "";
    }
    function rgbaOf(hex, alpha) {
      const h6 = normalizeHex(hex) || DEFAULTS.accent;
      const r = parseInt(h6.slice(1, 3), 16);
      const g = parseInt(h6.slice(3, 5), 16);
      const b = parseInt(h6.slice(5, 7), 16);
      return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
    }
    function themeClass(a) {
      return a.theme === "dark" ? " dshb-dark" : a.theme === "light" ? " dshb-light" : "";
    }
    function themeVars(a) {
      const density = DENSITY[a.density] || DENSITY.cozy;
      const vars = {
        "--accent": normalizeHex(a.accent) || DEFAULTS.accent,
        "--accentSoft": rgbaOf(a.accent, 0.12),
        "--verse-font": (FONTS[a.font] || FONTS.serif).stack,
        "--verse-size": Number(a.size) + "px",
        "--verse-lh": String(a.leading),
        "--radius": Number(a.radius) + "px",
        "--gap": density.gap + "px",
        "--cardPad": density.cardPad,
        "--rowPad": density.rowPad,
      };
      if (normalizeHex(a.ink)) vars["--ink"] = normalizeHex(a.ink);
      if (normalizeHex(a.paper)) vars["--paper"] = normalizeHex(a.paper);
      return vars;
    }

    function readStored() {
      let base = {};
      try {
        const injected = typeof window !== "undefined" ? window.__DSH_BIBLE_APPEARANCE__ : null;
        if (injected && typeof injected === "object") {
          base = injected;
        } else {
          const raw = window.localStorage.getItem(STORE_KEY);
          if (raw) base = JSON.parse(raw);
        }
      } catch (e) { void e; base = {}; }
      return Object.assign({}, DEFAULTS, base && typeof base === "object" ? base : {});
    }

    let appearance = readStored();
    const appearanceListeners = new Set();
    function notifyAppearance() {
      for (const fn of appearanceListeners) {
        try { fn(appearance); } catch (e) { void e; }
      }
    }
    function setAppearance(patch) {
      appearance = Object.assign({}, appearance, patch);
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(appearance)); } catch (e) { void e; }
      notifyAppearance();
    }
    function resetAppearance() {
      appearance = Object.assign({}, DEFAULTS);
      try { window.localStorage.removeItem(STORE_KEY); } catch (e) { void e; }
      notifyAppearance();
    }
    function useAppearance() {
      const [value, setValue] = react.useState(appearance);
      react.useEffect(() => {
        const listener = (next) => setValue(Object.assign({}, next));
        appearanceListeners.add(listener);
        setValue(Object.assign({}, appearance));
        return () => { appearanceListeners.delete(listener); };
      }, []);
      return value;
    }

    const QUICK = ["爱", "盼望", "惧怕", "知足", "牧养", "妻子"];
    const HIST_KEY = "dsh-bible:history:v1";
    const HIST_MAX = 6;

    /** 最近查过什么：只存本地，和外观设置同一个模式。 */
    function readHistory() {
      try {
        const raw = window.localStorage.getItem(HIST_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(0, HIST_MAX) : [];
      } catch (e) { void e; return []; }
    }
    function pushHistory(term) {
      const key = String(term || "").trim();
      if (!key) return readHistory();
      const next = [key].concat(readHistory().filter((x) => x !== key)).slice(0, HIST_MAX);
      try { window.localStorage.setItem(HIST_KEY, JSON.stringify(next)); } catch (e) { void e; }
      return next;
    }

    /** 把命中的查询词标出来：中文按二元组切，避免把整句当子串。 */
    function Highlight({ text, term }) {
      const source = String(text || "");
      const query = String(term || "").trim();
      if (!query) return h("span", null, source);
      const marks = new Set();
      if (query.length <= 2) marks.add(query);
      else for (let i = 0; i < query.length - 1; i++) marks.add(query.slice(i, i + 2));
      const parts = [];
      let i = 0;
      while (i < source.length) {
        let matched = "";
        for (const m of marks) {
          if (m.length >= 2 && source.startsWith(m, i)) { matched = m; break; }
        }
        if (matched) {
          parts.push(h("mark", { className: "dshb-hit", key: "m" + i }, matched));
          i += matched.length;
        } else {
          parts.push(source.charAt(i));
          i += 1;
        }
      }
      return h("span", null, parts);
    }

    const NOTES_KEY = "dsh-bible:notes:v1";

    /** 笔记只存本机：{ [reference]: { text, at } }。 */
    function readNotes() {
      try {
        const raw = window.localStorage.getItem(NOTES_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch (e) { void e; return {}; }
    }
    function writeNotes(notes) {
      try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (e) { void e; }
      return notes;
    }
    function saveNote(reference, text) {
      const notes = readNotes();
      const body = String(text || "").trim();
      if (!body) delete notes[reference];
      else notes[reference] = { text: body, at: new Date().toISOString().slice(0, 10) };
      return writeNotes(notes);
    }
    /** 导出成 Markdown，方便贴到别处。 */
    function notesToMarkdown(notes) {
      const refs = Object.keys(notes).sort();
      if (refs.length === 0) return "";
      const lines = ["# 圣经笔记", ""];
      for (const ref of refs) {
        lines.push("## " + ref);
        lines.push("");
        lines.push(notes[ref].text);
        lines.push("");
        lines.push("_" + notes[ref].at + " · 和合本_");
        lines.push("");
      }
      return lines.join("\n");
    }

    /** 复制经文 + 出处；剪贴板不可用时返回 false，由调用方提示。 */
    function copyVerse(text, label) {
      const value = label ? text + "（和合本 " + label + "）" : text;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value);
          return true;
        }
      } catch (e) { void e; }
      return false;
    }

    /** 折叠箭头画成 SVG：不依赖字体里有没有 ▾ 这个字形。 */
    function Chevron({ open }) {
      return h("svg", {
        width: 14, height: 14, viewBox: "0 0 16 16", fill: "none",
        stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round",
        className: "dshb-chev" + (open ? " dshb-chevOpen" : ""), "aria-hidden": "true", focusable: "false",
      }, h("path", { d: "M4 6.2 8 10.2 12 6.2" }));
    }

    /**
     * 经文列表。
     *
     * omissions 是这一章里和合本没有单列的节号：合并印刷的（\v 12-13）与进了
     * 脚注的（有古卷加）。不画出来的话节号会莫名其妙从 29 跳到 31，读的人会
     * 以为是加载缺了一段。
     */
    function VerseList({ verses, anchor, omissions }) {
      const gaps = (omissions || []).slice().sort((a, b) => a.verse - b.verse);
      const lines = [];
      let next = 0;
      for (const v of verses) {
        while (next < gaps.length && gaps[next].verse < v.verse) {
          const g = gaps[next++];
          const label = g.kind === "merged"
            ? "与 " + g.into + " 合并印刷"
            : (g.note || "有古卷加");
          const body = g.kind === "merged" ? "" : g.text;
          lines.push(h("div", { className: "dshb-vline dshb-vlineOmit", key: "omit-" + g.verse },
            h("span", { className: "dshb-vnum" }, g.verse),
            h("span", { className: "dshb-vtextOmit" }, label + (body ? "：" + body : ""))));
        }
        lines.push(h("div", { className: "dshb-vline" + (anchor === v.verse ? " dshb-vlineOn" : ""), key: v.verse },
          h("span", { className: "dshb-vnum" }, v.verse),
          h("span", { className: "dshb-vtext" }, v.text)));
      }
      for (; next < gaps.length; next++) {
        const g = gaps[next];
        const label = g.kind === "merged" ? "与 " + g.into + " 合并印刷" : (g.note || "有古卷加");
        const body = g.kind === "merged" ? "" : g.text;
        lines.push(h("div", { className: "dshb-vline dshb-vlineOmit", key: "omit-" + g.verse },
          h("span", { className: "dshb-vnum" }, g.verse),
          h("span", { className: "dshb-vtextOmit" }, label + (body ? "：" + body : ""))));
      }
      return h("div", { className: "dshb-verses" }, lines);
    }

    // ---------- 设置控件 ----------

    function Seg({ value, options, onChange }) {
      return h("div", { className: "dshb-seg", role: "group" }, options.map((option) =>
        h("button", {
          key: option.value, type: "button",
          className: "dshb-segBtn" + (option.value === value ? " on" : ""),
          onClick: () => onChange(option.value),
        }, option.label)));
    }

    function ColorField({ value, fallback, onChange, allowAuto }) {
      const [draft, setDraft] = react.useState(value || "");
      react.useEffect(() => { setDraft(value || ""); }, [value]);
      const commit = () => {
        const next = normalizeHex(draft);
        if (next) onChange(next);
        else setDraft(value || "");
      };
      return h("div", { className: "dshb-colorRow" },
        h("input", {
          type: "color", className: "dshb-color",
          value: normalizeHex(value) || fallback,
          onChange: (e) => { setDraft(e.target.value); onChange(e.target.value); },
        }),
        h("input", {
          className: "dshb-hex", value: draft, spellCheck: false,
          placeholder: fallback, "aria-label": "十六进制颜色",
          onChange: (e) => setDraft(e.target.value),
          onBlur: commit,
          onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } },
        }),
        allowAuto ? h("button", { className: "dshb-ghost", type: "button", onClick: () => { setDraft(""); onChange(""); } }, "自动") : null);
    }

    function RangeField({ label, valueText, min, max, step, value, onChange }) {
      return h("div", { className: "dshb-field" },
        h("div", { className: "dshb-fieldHead" },
          h("span", { className: "dshb-fieldLabel" }, label),
          h("span", { className: "dshb-fieldValue" }, valueText)),
        h("input", { className: "dshb-range", type: "range", min, max, step, value, onChange: (e) => onChange(Number(e.target.value)) }));
    }

    function ToggleRow({ label, hint, value, onChange }) {
      return h("label", { className: "dshb-toggleRow" },
        h("span", { className: "dshb-toggleText" }, label, hint ? h("span", { className: "dshb-toggleHint" }, hint) : null),
        h("input", { type: "checkbox", className: "dshb-switch", checked: value, onChange: (e) => onChange(e.target.checked) }));
    }

    function AppearancePreview() {
      return h("div", { className: "dshb-card dshb-previewCard" },
        h("div", { className: "dshb-meta", style: { marginTop: 0 } },
          h("span", { className: "dshb-kw" }, "预览"),
          h("span", { className: "dshb-themeTag" }, "主题 · 家庭")),
        h("div", { className: "dshb-row" },
          h("span", { className: "dshb-refBtn" }, "以弗所书5:28"),
          h("p", { className: "dshb-text" }, "丈夫也当照样爱妻子，如同爱自己的身子；爱妻子便是爱自己了。")));
    }

    function AppearanceForm({ value, onChange, showPreview }) {
      const a = value;
      return h("div", { className: "dshb-settings" },
        h("div", { className: "dshb-sec" },
          h("h3", { className: "dshb-secTitle" }, "主题与主色"),
          h("p", { className: "dshb-secHint" }, "主色用在按钮、链接、选中态和主题标签上；深色模式默认跟随系统。"),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" }, h("span", { className: "dshb-fieldLabel" }, "配色模式")),
            h(Seg, {
              value: a.theme, onChange: (v) => onChange({ theme: v }),
              options: [{ value: "auto", label: "跟随系统" }, { value: "light", label: "浅色" }, { value: "dark", label: "深色" }],
            })),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" },
              h("span", { className: "dshb-fieldLabel" }, "调色盘"),
              h("span", { className: "dshb-fieldValue" }, normalizeHex(a.accent) || DEFAULTS.accent)),
            h("div", { className: "dshb-swatches" }, ACCENTS.map((color) =>
              h("button", {
                key: color, type: "button", title: color,
                className: "dshb-swatch" + (normalizeHex(a.accent) === color ? " on" : ""),
                style: { "--sw": color },
                "aria-label": "主色 " + color,
                onClick: () => onChange({ accent: color }),
              }))),
            h(ColorField, { value: a.accent, fallback: DEFAULTS.accent, onChange: (v) => onChange({ accent: v || DEFAULTS.accent }) }))),
        h("div", { className: "dshb-sec" },
          h("h3", { className: "dshb-secTitle" }, "经文排版"),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" }, h("span", { className: "dshb-fieldLabel" }, "字体")),
            h(Seg, {
              value: a.font, onChange: (v) => onChange({ font: v }),
              options: Object.keys(FONTS).map((key) => ({ value: key, label: FONTS[key].label })),
            })),
          h(RangeField, { label: "字号", valueText: Number(a.size) + " px", min: 13, max: 19, step: 0.5, value: a.size, onChange: (v) => onChange({ size: v }) }),
          h(RangeField, { label: "行高", valueText: Number(a.leading).toFixed(2), min: 1.6, max: 2.3, step: 0.05, value: a.leading, onChange: (v) => onChange({ leading: v }) }),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" }, h("span", { className: "dshb-fieldLabel" }, "经文颜色")),
            h(ColorField, { value: a.ink, fallback: "#1d1d1f", allowAuto: true, onChange: (v) => onChange({ ink: v }) })),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" }, h("span", { className: "dshb-fieldLabel" }, "纸张底色")),
            h(ColorField, { value: a.paper, fallback: "#ffffff", allowAuto: true, onChange: (v) => onChange({ paper: v }) }))),
        h("div", { className: "dshb-sec" },
          h("h3", { className: "dshb-secTitle" }, "布局与显示"),
          h("div", { className: "dshb-field" },
            h("div", { className: "dshb-fieldHead" }, h("span", { className: "dshb-fieldLabel" }, "密度")),
            h(Seg, {
              value: a.density, onChange: (v) => onChange({ density: v }),
              options: Object.keys(DENSITY).map((key) => ({ value: key, label: DENSITY[key].label })),
            })),
          h(RangeField, { label: "圆角", valueText: Number(a.radius) + " px", min: 0, max: 24, step: 2, value: a.radius, onChange: (v) => onChange({ radius: v }) }),
          h(ToggleRow, { label: "显示主题标签", hint: "检索结果里标出命中的主题概念", value: a.showThemes, onChange: (v) => onChange({ showThemes: v }) }),
          h(ToggleRow, { label: "显示快捷词", hint: "爱 / 盼望 / 惧怕 / 知足 / 牧养 / 妻子", value: a.showQuick, onChange: (v) => onChange({ showQuick: v }) }),
          h(ToggleRow, { label: "显示每日读经", hint: "面板底部的读经卡片", value: a.showDaily, onChange: (v) => onChange({ showDaily: v }) })),
        showPreview ? h(AppearancePreview) : null,
        h("div", { className: "dshb-settingsFoot" },
          h("span", null, "改动即时生效，保存在本机浏览器"),
          h("button", { className: "dshb-ghost", type: "button", onClick: resetAppearance }, "恢复默认")));
    }

    // ---------- 面板 ----------

    function SearchCard({ appearance: look, seed, onSeedUsed }) {
      const [draft, setDraft] = react.useState("");
      const [result, setResult] = react.useState(null);
      const [busy, setBusy] = react.useState(false);
      const [error, setError] = react.useState("");
      const [note, setNote] = react.useState("");
      const [history, setHistory] = react.useState(readHistory);
      const [filterTestament, setFilterTestament] = react.useState("");
      const [filterBook, setFilterBook] = react.useState("");
      const [bookList, setBookList] = react.useState(null);

      // 目录页或主题页点过来的词：填进输入框并直接查一次。
      react.useEffect(() => {
        if (!seed) return;
        run(seed);
        if (typeof onSeedUsed === "function") onSeedUsed();
      }, [seed]);

      // "/" 跳到搜索框，Esc 清空。查经是高频操作，键盘路径要顺手。
      const inputRef = react.useRef(null);
      react.useEffect(() => {
        if (typeof document === "undefined") return;
        const onKey = (event) => {
          const tag = event.target && event.target.tagName;
          const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
          if (event.key === "/" && !typing) {
            event.preventDefault();
            if (inputRef.current && inputRef.current.focus) inputRef.current.focus();
          } else if (event.key === "Escape" && typing) {
            setDraft("");
            if (inputRef.current && inputRef.current.blur) inputRef.current.blur();
          }
        };
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("keydown", onKey); };
      }, []);

      // 书卷下拉只在需要时取一次。
      const loadBooks = () => {
        if (bookList) return;
        call("books", {}).then((r) => setBookList((r.result && r.result.books) || [])).catch(() => {});
      };

      /** 先当引用解析；解析不了就整本检索——不用先切模式。 */
      const run = async (arg) => {
        const q = String(arg === undefined ? draft : arg).trim();
        if (!q) return;
        if (arg !== undefined) setDraft(q);
        setBusy(true);
        setError("");
        setNote("");
        try {
          const look2 = await call("lookup", { ref: q });
          if (look2.result && look2.result.ok) {
            setResult({ kind: "ref", data: look2.result, term: "" });
            setHistory(pushHistory(q));
            return;
          }
          const found = await call("search", {
            query: q, limit: PAGE, offset: 0,
            book: filterBook || null,
            testament: filterTestament || null,
          });
          const data = found.result;
          if (data && data.ok === false) {
            setResult({ kind: "error", message: data.error || "检索失败" });
            return;
          }
          const empty = !data.hits || data.hits.length === 0;
          if (empty && /[0-9]/.test(q) && look2.result && look2.result.error) {
            setResult({ kind: "error", message: look2.result.error });
            return;
          }
          setResult({ kind: "search", query: q, data, book: filterBook, testament: filterTestament });
          setHistory(pushHistory(q));
        } catch (e) {
          setError(String((e && e.message) || e));
        } finally {
          setBusy(false);
        }
      };

      const more = async () => {
        if (!result || result.kind !== "search") return;
        setBusy(true);
        setError("");
        setNote("");
        try {
          const page = await call("search", {
            query: result.query, limit: PAGE, offset: result.data.hits.length,
            book: result.book || null,
            testament: result.testament || null,
          });
          const seen = new Set(result.data.hits.map((hit) => hit.reference));
          const fresh = (page.result.hits || []).filter((hit) => !seen.has(hit.reference));
          if (fresh.length === 0) {
            setNote("这一页没有新结果。翻页接口要先重载宿主插件，重启后才会生效。");
            return;
          }
          setResult((prev) => {
            if (!prev || prev.kind !== "search") return prev;
            return Object.assign({}, prev, { data: Object.assign({}, prev.data, { hits: prev.data.hits.concat(fresh) }) });
          });
        } catch (e) {
          setError(String((e && e.message) || e));
        } finally {
          setBusy(false);
        }
      };

      const openRef = async (ref) => {
        setBusy(true);
        setError("");
        setNote("");
        try {
          const found = await call("lookup", { ref });
          if (found.result && found.result.ok) setResult({ kind: "ref", data: found.result, term: "" });
          else setError((found.result && found.result.error) || "未找到该经文");
        } catch (e) {
          setError(String((e && e.message) || e));
        } finally {
          setBusy(false);
        }
      };

      /** 读整章，或取某一节前后各 N 节。 */
      const loadContext = async (ref, mode, before, after) => {
        setBusy(true);
        setError("");
        setNote("");
        try {
          const found = await call("context", { ref, mode, before, after });
          const data = found.result;
          if (!data || !data.ok) {
            setError((data && data.error) || "取上下文失败");
            return;
          }
          setResult({ kind: "ref", data: data, term: "", anchor: data.anchor });
        } catch (e) {
          setError(String((e && e.message) || e));
        } finally {
          setBusy(false);
        }
      };

      /** 上一章 / 下一章：按书卷 id + 章号走引用。 */
      const goChapter = (delta) => {
        if (!result || result.kind !== "ref") return;
        const d = result.data;
        const next = d.chapter + delta;
        if (next < 1) return;
        loadContext(d.bookId + next, "chapter");
      };

      const copy = (text, label) => {
        if (copyVerse(text, label)) setNote("已复制：" + label);
        else setNote("这个浏览器不让直接写剪贴板，请手动选中复制。");
      };

      const body = [];
      if (result && result.kind === "ref") {
        const d = result.data;
        const isChapter = d.mode === "chapter";
        const anchorVerse = result.anchor || (d.verses.length > 0 ? d.verses[0].verse : 0);
        body.push(h("div", { key: "ref" },
          h("div", { className: "dshb-refHead" },
            h("span", { className: "dshb-refName" }, d.reference),
            h("span", { className: "dshb-refMeta" },
              isChapter
                ? "第 " + d.chapter + " 章 · 共 " + (d.chapterVerseCount || d.verses.length) + " 节"
                : "第 " + d.chapter + " 章 · " + d.verses.length + " 节")),
          h(VerseList, { verses: d.verses, anchor: isChapter ? 0 : anchorVerse, omissions: d.omissions }),
          h("div", { className: "dshb-ctxBar" },
            h("button", {
              className: "dshb-ctxBtn", disabled: busy,
              onClick: () => loadContext(d.reference, "window", 3, 3),
            }, "前后文"),
            h("button", {
              className: "dshb-ctxBtn", disabled: busy,
              onClick: () => loadContext(d.bookId + d.chapter + ":" + anchorVerse, "chapter"),
            }, "读整章"),
            h("span", { className: "dshb-ctxSpacer" }),
            h("button", {
              className: "dshb-ctxBtn", disabled: busy || d.hasPrevChapter === false,
              title: d.hasPrevChapter === false ? "已经是这一卷的第一章" : "上一章",
              onClick: () => goChapter(-1),
            }, "上一章"),
            h("button", {
              className: "dshb-ctxBtn", disabled: busy || d.hasNextChapter === false,
              title: d.hasNextChapter === false ? "已经是这一卷的最后一章" : "下一章",
              onClick: () => goChapter(1),
            }, "下一章"),
            h("button", { className: "dshb-ctxBtn", onClick: () => copy(d.text, d.reference) }, "复制")),
          h(ExegesisPanel, { reference: d.reference }),
          h(RelatedResources, { bookId: d.bookId }),
          h(NoteEditor, { reference: d.reference }),
          h(CrossrefSection, { reference: d.reference, anchorVerse }),
          h(EchoSection, { reference: d.reference })));
      } else if (result && result.kind === "error") {
        body.push(h("div", { className: "dshb-err", key: "xe" }, result.message));
      } else if (result && result.kind === "search") {
        const d = result.data;
        const hits = d.hits || [];
        const total = d.hitCount || hits.length;
        body.push(h("div", { className: "dshb-meta", key: "m" },
          h("span", { className: "dshb-kw" }, "「" + result.query + "」"),
          h("span", null, "命中 ", h("b", null, total), " 处"),
          result.book ? h("span", { className: "dshb-themeTag" }, "限 " + result.book) : null,
          result.testament ? h("span", { className: "dshb-themeTag" }, result.testament === "NT" ? "新约" : "旧约") : null,
          look.showThemes ? (d.themes || []).map((name) => h("span", { className: "dshb-themeTag", key: "t" + name }, "主题 · " + name)) : null));
        if (hits.length === 0) {
          body.push(h("div", { className: "dshb-empty", key: "none" }, "没有匹配的经文。换个说法，或试试上方主题词。"));
        } else {
          body.push(h("div", { key: "list" }, hits.map((hit) =>
            h("div", { className: "dshb-row", key: hit.reference },
              h("button", { className: "dshb-refBtn", title: "打开这一节", onClick: () => openRef(hit.reference) }, hit.reference),
              h("p", { className: "dshb-text" }, h(Highlight, { text: hit.text, term: result.query }))))));
          body.push(h("div", { className: "dshb-more", key: "more" },
            h("span", null, "已显示 ", hits.length, " / ", total, " 处"),
            h("button", { className: "dshb-moreBtn", onClick: more, disabled: busy || hits.length >= total }, busy ? "读取中…" : "加载更多")));
        }
      }

      return h("section", { className: "dshb-card" },
        h("div", { className: "dshb-searchRow" },
          h("input", {
            className: "dshb-input",
            ref: inputRef,
            value: draft,
            placeholder: "输入 约3:16 查经文，或输入 妻子、知足 搜全本（按 / 聚焦）",
            onChange: (e) => setDraft(e.target.value),
            onKeyDown: (e) => { if (e.key === "Enter") run(); },
          }),
          h("button", { className: "dshb-btn", onClick: () => run(), disabled: busy }, busy ? "查询中…" : "查询")),
        h("div", { className: "dshb-hint" }, "自动识别：带书卷章节的按引用查（支持 创1:1-2:3、约3:16,17、约3:16; 罗5:8），其余按关键词检索全本 31,021 节"),
        h("div", { className: "dshb-filterRow" },
          h("span", { className: "dshb-filterLabel" }, "筛选"),
          h("select", {
            className: "dshb-sel", value: filterTestament,
            onChange: (e) => setFilterTestament(e.target.value),
          },
            h("option", { value: "" }, "全本"),
            h("option", { value: "OT" }, "旧约"),
            h("option", { value: "NT" }, "新约")),
          h("select", {
            className: "dshb-sel", value: filterBook,
            onFocus: loadBooks,
            onChange: (e) => setFilterBook(e.target.value),
          },
            h("option", { value: "" }, "全部书卷"),
            (bookList || []).map((b) => h("option", { key: b.id, value: b.id }, b.zh))),
          filterBook || filterTestament ? h("button", {
            className: "dshb-ghost", type: "button",
            onClick: () => { setFilterBook(""); setFilterTestament(""); },
          }, "清除筛选") : null),
        look.showQuick && history.length > 0 ? h("div", { className: "dshb-hist" },
          h("span", null, "最近："),
          history.map((term) => h("button", {
            className: "dshb-histBtn", key: "h" + term, disabled: busy,
            onClick: () => run(term),
          }, term))) : null,
        look.showQuick ? h("div", { className: "dshb-chips" }, QUICK.map((word) =>
          h("button", { className: "dshb-chip", key: word, onClick: () => run(word), disabled: busy }, word))) : null,
        error ? h("div", { className: "dshb-err" }, error) : null,
        note ? h("div", { className: "dshb-note" }, note) : null,
        busy && !result ? h("div", { className: "dshb-skel" }) : null,
        body);
    }

    /** 每日读经：默认收起，只露标题与进度，免得把检索结果挤出首屏。 */
    const PLAN_OPTIONS = [
      { key: "canon", label: "全本一年" },
      { key: "nt", label: "新约 90 天" },
      { key: "psalms", label: "诗篇 30 天" },
    ];
    const PLAN_KEY = "dsh-bible:plan:v1";

    function readPlan() {
      try {
        const stored = window.localStorage.getItem(PLAN_KEY);
        return PLAN_OPTIONS.some((p) => p.key === stored) ? stored : "canon";
      } catch (e) { void e; return "canon"; }
    }

    function DailyCard() {
      const [day, setDay] = react.useState(null);
      const [error, setError] = react.useState("");
      const [open, setOpen] = react.useState(false);
      const [plan, setPlan] = react.useState(readPlan);
      react.useEffect(() => {
        let alive = true;
        setError("");
        call("daily", { plan }).then((r) => { if (alive) setDay(r.result); }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, [plan]);
      const pickPlan = (next) => {
        setPlan(next);
        try { window.localStorage.setItem(PLAN_KEY, next); } catch (e) { void e; }
      };
      if (error) {
        return h("section", { className: "dshb-card dshb-daily" },
          h("div", { className: "dshb-dailyHead" }, h("div", null,
            h("div", { className: "dshb-dailyTitle" }, "今日读经"),
            h("div", { className: "dshb-dailySub" }, error))));
      }
      if (!day) {
        return h("section", { className: "dshb-card dshb-daily" },
          h("div", { className: "dshb-dailyHead" }, h("div", null,
            h("div", { className: "dshb-dailyTitle" }, "今日读经"),
            h("div", { className: "dshb-dailySub" }, "正在取今日经文…"))));
      }
      const pct = Math.round((day.day / day.totalDays) * 100);
      const content = day.passages.map((p) =>
        h("div", { key: p.book + p.chapter },
          h("div", { className: "dshb-chapter" }, p.book + " " + p.chapter + " 章"),
          h(VerseList, { verses: p.verses })));
      return h("section", { className: "dshb-card dshb-daily" },
        h("button", { className: "dshb-dailyHead", onClick: () => setOpen(!open), "aria-expanded": open ? "true" : "false" },
          h("div", null,
            h("div", { className: "dshb-dailyTitle" }, "今日读经 · 第 " + day.day + " / " + day.totalDays + " 天"),
            h("div", { className: "dshb-dailySub" }, day.date + " · " + day.span + " · 共 " + day.verseCount + " 节")),
          h(Chevron, { open })),
        h("div", { className: "dshb-progressRow" },
          h("div", {
            className: "dshb-progress",
            role: "progressbar",
            "aria-label": "读经进度",
            "aria-valuenow": pct, "aria-valuemin": "0", "aria-valuemax": "100",
          }, h("i", { className: "dshb-progressFill", style: { width: pct + "%" } })),
          h("span", { className: "dshb-progressPct" }, pct + "%")),
        h("div", { className: "dshb-planRow" }, PLAN_OPTIONS.map((option) =>
          h("button", {
            key: option.key, type: "button",
            className: "dshb-planBtn" + (plan === option.key ? " on" : ""),
            onClick: () => pickPlan(option.key),
          }, option.label))),
        open ? h("div", { className: "dshb-dailyBody" }, content) : null);
    }

    /** 笔记：对着当前这一节写一句，存在本机。 */
    function NoteEditor({ reference }) {
      const [notes, setNotes] = react.useState(readNotes);
      const [open, setOpen] = react.useState(false);
      const [draft, setDraft] = react.useState("");
      const existing = notes[reference];
      react.useEffect(() => {
        setDraft(existing ? existing.text : "");
        setOpen(!!existing);
      }, [reference]);
      const commit = () => {
        setNotes(saveNote(reference, draft));
        setOpen(false);
      };
      const clear = () => {
        setDraft("");
        setNotes(saveNote(reference, ""));
        setOpen(false);
      };
      const exportAll = () => {
        const md = notesToMarkdown(readNotes());
        if (!md) return;
        if (copyVerse(md, "")) setDraft(draft);
      };
      return h("div", { className: "dshb-note" },
        h("div", { className: "dshb-noteHead" },
          h("span", { className: "dshb-noteLabel" }, existing ? "我的笔记 · " + existing.at : "我的笔记"),
          h("span", { className: "dshb-ctxSpacer" }),
          Object.keys(notes).length > 0 ? h("button", { className: "dshb-ghost", type: "button", onClick: exportAll }, "导出全部") : null,
          h("button", { className: "dshb-ghost", type: "button", onClick: () => setOpen(!open) }, open ? "收起" : (existing ? "编辑" : "写笔记"))),
        open ? h("div", { className: "dshb-noteBody" },
          h("textarea", {
            className: "dshb-noteInput", value: draft, rows: 3,
            placeholder: "对着 " + reference + " 写一句…",
            onChange: (e) => setDraft(e.target.value),
          }),
          h("div", { className: "dshb-noteFoot" },
            h("button", { className: "dshb-btn", type: "button", onClick: commit }, "保存"),
            existing ? h("button", { className: "dshb-ghost", type: "button", onClick: clear }, "删除") : null)) : null);
    }

    /**
     * 阅读时的就地提示：只在这一卷确有专门资源时出现，最多两条。
     * 全本通用的资源留给「推荐」标签页，不在每次读经时重复打扰。
     */
    function RelatedResources({ bookId }) {
      const [data, setData] = react.useState(null);
      react.useEffect(() => {
        let alive = true;
        setData(null);
        if (!bookId) return () => { alive = false; };
        call("resources", { book: bookId }).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) return;
          // 只取图表类：读经计划放在这里会变成噪音，标签上写的就是「相关图表」。
          const charts = (result.groups || []).filter((g) => g.label.indexOf("图表") >= 0);
          const items = charts.flatMap((g) => g.items).filter((i) => (i.books || []).length > 0);
          setData(items.slice(0, 2));
        }).catch(() => {});
        return () => { alive = false; };
      }, [bookId]);
      if (!data || data.length === 0) return null;
      return h("div", { className: "dshb-resInline" },
        h("span", { className: "dshb-resInlineLabel" }, "相关图表"),
        data.map((item) => h("a", {
          key: item.url, className: "dshb-resInlineLink",
          href: item.url, target: "_blank", rel: "noopener noreferrer",
          title: item.desc,
        }, item.title)));
    }

    /** 推荐资源：外部学习资料，只给链接与说明，正文归原作者。 */
    function ResourceCard({ bookId }) {
      const [data, setData] = react.useState(null);
      const [error, setError] = react.useState("");
      react.useEffect(() => {
        let alive = true;
        setData(null);
        setError("");
        call("resources", bookId ? { book: bookId } : { all: true }).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) { setError(result.error || "取推荐资源失败"); return; }
          setData(result);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, [bookId]);
      if (error) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-err" }, error));
      if (!data) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-empty" }, "正在取推荐资源…"));
      const src = data.source || {};
      return h("section", { className: "dshb-card" },
        h("div", { className: "dshb-hint" }, bookId
          ? "与这一卷相关的外部资源（共 " + data.total + " 项）"
          : "外部学习资源，共 " + data.total + " 项。全部免费、无广告。"),
        data.groups.map((group) => h("div", { className: "dshb-resGroup", key: group.id },
          h("div", { className: "dshb-resGroupHead" },
            h("span", { className: "dshb-resGroupLabel" }, group.label)),
          group.hint ? h("div", { className: "dshb-resGroupHint" }, group.hint) : null,
          h("div", { className: "dshb-resList" }, group.items.map((item) =>
            h("a", {
              className: "dshb-resItem", key: item.url,
              href: item.url, target: "_blank", rel: "noopener noreferrer",
            },
              h("div", { className: "dshb-resTitle" },
                item.title,
                h("span", { className: "dshb-resExt" }, item.kind === "pdf" ? "PDF ↗" : "网站 ↗")),
              h("div", { className: "dshb-resDesc" }, item.desc),
              h("span", { className: "dshb-resLang" }, item.lang === "zh-Hans" ? "简体中文" : "英文")))))),
        h("div", { className: "dshb-credit" },
          "内容来自 ",
          h("a", { href: src.url, target: "_blank", rel: "noopener noreferrer" }, src.site || "Basics of the Bible"),
          "（" + (src.author || "") + "），以 ",
          h("a", { href: src.licenseUrl, target: "_blank", rel: "noopener noreferrer" }, src.license || ""),
          " 授权。本插件只引用链接与简介，不复制正文。"));
    }

    /** 解经：体裁、位置、篇幅与段内重复词。只做观察，不做解释。 */
    function ExegesisPanel({ reference }) {
      const [data, setData] = react.useState(null);
      const [error, setError] = react.useState("");
      react.useEffect(() => {
        let alive = true;
        setData(null);
        setError("");
        call("exegesis", { ref: reference, limit: 6 }).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) { setError(result.error || "取解经信息失败"); return; }
          setData(result);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, [reference]);
      if (error || !data) return null;
      return h("div", { className: "dshb-exegesis" },
        h("div", { className: "dshb-exegesisHead" },
          h("span", { className: "dshb-exegesisGenre" }, data.genre),
          h("span", { className: "dshb-exegesisMeta" }, data.position + " · " + data.chars + " 字 · 约 " + data.minutes + " 分钟")),
        h("div", { className: "dshb-exegesisNote" }, data.genreNote),
        data.genreMixed ? h("div", { className: "dshb-exegesisMixed" }, "⚠ " + data.genreMixed) : null,
        data.repeated && data.repeated.length > 0 ? h("div", { className: "dshb-terms" },
          data.repeated.map((t) => h("span", { className: "dshb-term", key: t.term },
            t.term, h("span", { className: "dshb-termCount" }, "×" + t.count)))) : null);
    }

    /** 回响：与本段共享引用链的其它经文。 */
    function EchoSection({ reference }) {
      const [data, setData] = react.useState(null);
      const [open, setOpen] = react.useState(false);
      react.useEffect(() => {
        let alive = true;
        setData(null);
        call("echo", { ref: reference, limit: 6 }).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) return;
          setData(result);
        }).catch(() => {});
        return () => { alive = false; };
      }, [reference]);
      if (!data || !data.entries || data.entries.length === 0) return null;
      return h("div", { className: "dshb-crossref" },
        h("button", { className: "dshb-dailyHead", onClick: () => setOpen(!open), "aria-expanded": open ? "true" : "false" },
          h("div", null,
            h("div", { className: "dshb-dailyTitle" }, "经文回响 · " + data.entries.length + " 处"),
            h("div", { className: "dshb-dailySub" }, "共享引用链的隐性呼应，不是直接引用")),
          h(Chevron, { open })),
        open ? h("div", { className: "dshb-dailyBody" }, data.entries.map((entry) =>
          h("div", { className: "dshb-echoRow", key: entry.reference },
            h("button", { className: "dshb-refBtn", title: "打开这一节" }, entry.reference),
            h("p", { className: "dshb-text" }, entry.text),
            h("span", { className: "dshb-echoScore" }, entry.score)))) : null);
    }

    /** 人物：人工整理的人名表，点一个看他的经节分布。 */
    function PersonCard({ onOpen }) {
      const [data, setData] = react.useState(null);
      const [error, setError] = react.useState("");
      const [open, setOpen] = react.useState("");
      const [detail, setDetail] = react.useState(null);
      const [busy, setBusy] = react.useState(false);
      react.useEffect(() => {
        let alive = true;
        call("persons", {}).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) { setError(result.error || "取人物索引失败"); return; }
          setData(result.people || []);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, []);
      const openPerson = (name) => {
        setOpen(name === open ? "" : name);
        if (name === open) return;
        setBusy(true);
        call("person", { name, limit: 20 }).then((r) => setDetail(r.result || null)).catch(() => {}).finally(() => setBusy(false));
      };
      if (error) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-err" }, error));
      if (!data) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-empty" }, "正在取人物索引…"));
      return h("section", { className: "dshb-card" },
        h("div", { className: "dshb-hint" }, "手工人名表，" + data.length + " 人。数字是该人物出现的经节数，点一个看分布。"),
        h("div", { className: "dshb-personGrid" }, data.map((person) =>
          h("button", {
            key: person.name, className: "dshb-personBtn" + (open === person.name ? " on" : ""),
            onClick: () => openPerson(person.name),
          },
            h("span", { className: "dshb-personName" }, person.name),
            h("span", { className: "dshb-personMeta" }, person.count + " 节 · 首现 " + person.first)))),
        open && detail && detail.ok ? h("div", { className: "dshb-personHead" },
          h("div", { className: "dshb-personTitle" }, detail.name + " · " + detail.count + " 节 · 跨 " + detail.bookCount + " 卷"),
          detail.note ? h("div", { className: "dshb-personNote" }, detail.note) : null,
          detail.caveat ? h("div", { className: "dshb-personCaveat" }, "注意：" + detail.caveat) : null,
          h("div", { className: "dshb-bookBar" }, detail.books.slice(0, 12).map((b) =>
            h("span", { className: "dshb-bookTag", key: b.book }, b.book + " " + b.count))),
          h("div", { className: "dshb-verses" }, detail.verses.slice(0, 8).map((v) =>
            h("div", { className: "dshb-row", key: v.reference },
              h("button", { className: "dshb-refBtn", onClick: () => onOpen(v.reference) }, v.reference),
              h("p", { className: "dshb-text" }, v.text))))) : null);
    }

    /** 串珠：这一节的相关经文。数据是可选文件，没装就整块不显示。 */
    function CrossrefSection({ reference, anchorVerse }) {
      const [data, setData] = react.useState(null);
      const [open, setOpen] = react.useState(false);
      const [error, setError] = react.useState("");
      react.useEffect(() => {
        let alive = true;
        setData(null);
        setError("");
        const target = reference.indexOf(":") >= 0 ? reference : reference + ":" + (anchorVerse || 1);
        call("crossref", { ref: target, limit: 8 }).then((r) => {
          if (!alive) return;
          const result = r.result || {};
          if (!result.ok) { setError(result.error || "取串珠失败"); return; }
          setData(result);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, [reference, anchorVerse]);
      if (error) return null;
      if (!data || !data.entries || data.entries.length === 0) return null;
      return h("div", { className: "dshb-crossref" },
        h("button", { className: "dshb-dailyHead", onClick: () => setOpen(!open), "aria-expanded": open ? "true" : "false" },
          h("div", null,
            h("div", { className: "dshb-dailyTitle" }, "相关经文 · " + data.entries.length + " 处"),
            h("div", { className: "dshb-dailySub" }, data.attribution || "串珠数据")),
          h(Chevron, { open })),
        open ? h("div", { className: "dshb-dailyBody" }, data.entries.map((entry) =>
          h("div", { className: "dshb-row", key: entry.reference },
            h("button", { className: "dshb-refBtn", title: "打开这一节" }, entry.reference),
            h("p", { className: "dshb-text" }, entry.text)))) : null);
    }

    /** 目录：66 卷按新旧约分组，点卷展开章，点章直接读整章。 */
    function DirectoryCard({ onOpenChapter }) {
      const [books, setBooks] = react.useState(null);
      const [error, setError] = react.useState("");
      const [openBook, setOpenBook] = react.useState("");
      react.useEffect(() => {
        let alive = true;
        call("books", {}).then((r) => {
          if (!alive) return;
          setBooks((r.result && r.result.books) || []);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, []);
      if (error) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-err" }, error));
      if (!books) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-empty" }, "正在取书卷目录…"));
      const groups = [
        { key: "OT", label: "旧约 · 39 卷" },
        { key: "NT", label: "新约 · 27 卷" },
      ];
      return h("section", { className: "dshb-card" },
        h("div", { className: "dshb-hint" }, "点书卷展开章，点章号直接读整章。"),
        groups.map((group) => {
          const list = books.filter((b) => b.testament === group.key);
          if (list.length === 0) return null;
          return h("div", { key: group.key },
            h("div", { className: "dshb-testament" }, group.label),
            h("div", { className: "dshb-bookGrid" }, list.map((book) =>
              h("button", {
                key: book.id,
                className: "dshb-bookBtn" + (openBook === book.id ? " on" : ""),
                onClick: () => setOpenBook(openBook === book.id ? "" : book.id),
              },
                h("span", { className: "dshb-bookName" }, book.zh),
                h("span", { className: "dshb-bookMeta" }, book.chapters + " 章 · " + book.verses + " 节")))));
        }),
        (() => {
          if (!openBook) return null;
          const book = books.find((b) => b.id === openBook);
          if (!book) return null;
          return h("div", { key: "chapters" },
            h("div", { className: "dshb-testament" }, book.zh + " · 共 " + book.chapters + " 章"),
            h("div", { className: "dshb-chGrid" }, book.chapterVerseCounts.map((count, i) =>
              h("button", {
                key: "c" + (i + 1), className: "dshb-chBtn",
                title: count + " 节",
                onClick: () => onOpenChapter(book.id + (i + 1)),
              }, i + 1))));
        })());
    }

    /** 主题：30 个概念各带命中节数，点一下列出该主题下的经节。 */
    function ThemeCard({ onPickTheme }) {
      const [themes, setThemes] = react.useState(null);
      const [error, setError] = react.useState("");
      react.useEffect(() => {
        let alive = true;
        call("themes", {}).then((r) => {
          if (!alive) return;
          setThemes(Array.isArray(r.result) ? r.result : []);
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)); });
        return () => { alive = false; };
      }, []);
      if (error) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-err" }, error));
      if (!themes) return h("section", { className: "dshb-card" }, h("div", { className: "dshb-empty" }, "正在取主题索引…"));
      return h("section", { className: "dshb-card" },
        h("div", { className: "dshb-hint" }, "30 个主题概念，数字是该主题下的经节数。点一个看看。"),
        h("div", { className: "dshb-themeGrid" }, themes.map((theme) =>
          h("button", {
            className: "dshb-themeBtn", key: theme.name,
            onClick: () => onPickTheme(theme.name),
          },
            theme.name,
            h("span", { className: "dshb-themeCount" }, theme.count)))));
    }

    function BiblePage() {
      const look = useAppearance();
      const [tab, setTab] = react.useState("search");
      const [pending, setPending] = react.useState("");
      const [showSettings, setShowSettings] = react.useState(false);
      react.useEffect(() => { ensureCss(); }, []);
      return h("div", { className: "dshb-page" + themeClass(look), style: themeVars(look) },
        h("div", { className: "dshb-inner" },
          h("header", { className: "dshb-head" },
            h("div", { className: "dshb-brand" },
              h("div", { className: "dshb-seal", "aria-hidden": "true" }, "书"),
              h("div", null,
                h("h1", { className: "dshb-title" }, "圣经"),
                h("p", { className: "dshb-sub" }, "和合本（简体）· 66 卷 · 31,021 节 · 本地语料"))),
            h("div", { className: "dshb-headRight" },
              h("button", { className: "dshb-pill", onClick: () => setShowSettings(!showSettings) }, showSettings ? "收起外观" : "外观"),
              h("span", { className: "dshb-tag" }, "公有领域"))),
          showSettings ? h("section", { className: "dshb-card" }, h(AppearanceForm, { value: look, onChange: setAppearance })) : null,
          h("div", { className: "dshb-tabs", role: "tablist" },
            [["search", "检索"], ["browse", "目录"], ["themes", "主题"], ["people", "人物"], ["resources", "推荐"]].map(([key, label]) =>
              h("button", {
                key, role: "tab", "aria-selected": tab === key ? "true" : "false",
                className: "dshb-tab" + (tab === key ? " on" : ""),
                onClick: () => setTab(key),
              }, label))),
          tab === "browse" ? h(DirectoryCard, {
            onOpenChapter: (ref) => { setPending(ref); setTab("search"); },
          }) : null,
          tab === "themes" ? h(ThemeCard, {
            onPickTheme: (name) => { setPending(name); setTab("search"); },
          }) : null,
          tab === "people" ? h(PersonCard, {
            onOpen: (ref) => { setPending(ref); setTab("search"); },
          }) : null,
          tab === "resources" ? h(ResourceCard, {}) : null,
          tab === "search" ? h(SearchCard, {
            appearance: look,
            seed: pending,
            onSeedUsed: () => setPending(""),
          }) : null,
          look.showDaily ? h(DailyCard) : null,
          h("footer", { className: "dshb-foot" }, "检索：BM25 词法 + 30 个主题概念 · 经文取自本地语料，不联网")));
    }

    // ---------- 设置页（DSH 设置 → 圣经） ----------

    function BibleSettingsPage() {
      const look = useAppearance();
      return h("div", { className: "dshb-page dshb-settingsPage" + themeClass(look), style: themeVars(look) },
        h("div", { className: "dshb-settings" },
          h("div", { className: "dshb-sec" },
            h("h2", { className: "dshb-secTitle" }, "圣经面板外观"),
            h("p", { className: "dshb-secHint" }, "调色、字体、字号、密度都在这里改，面板与读经卡片会同步更新。")),
          h(AppearanceForm, { value: look, onChange: setAppearance, showPreview: true })));
    }

    /** 侧栏行字形：宿主用 currentColor 渲染，随主题与选中态走。 */
    function BiblePanelIcon(props) {
      const size = typeof props.size === "number" && props.size > 0 ? props.size : 16;
      return h("svg", {
        width: size, height: size, viewBox: "0 0 16 16", fill: "none",
        stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round",
        "aria-hidden": "true", focusable: "false",
        style: { opacity: props.active === false ? 0.75 : 1, display: "block" },
      },
        h("path", { d: "M2 3.2c1.5-.55 2.9-.45 4.2.35.5.32.8.75.8 1.25v7.9c-1.3-.8-2.8-.9-5-.25V3.2Z" }),
        h("path", { d: "M14 3.2c-1.5-.55-2.9-.45-4.2.35-.5.32-.8.75-.8 1.25v7.9c1.3-.8 2.8-.9 5-.25V3.2Z" }));
    }

    const inject = ["slots"];
    function apply(ctx) {
      ensureCss();
      ctx.slots.inject("sidebar.panellist", () =>
        ctx.slots.register({ name: "sidebar.panellist", id: "dsh-bible", order: 31, label: () => "圣经" }, BiblePanelIcon)
      );
      ctx.slots.inject("main", () =>
        ctx.slots.register({ name: "main", key: "dsh-bible" }, BiblePage)
      );
      try {
        ctx.slots.inject("settings.section", () =>
          ctx.slots.register({ name: "settings.section", id: "dsh-bible", order: 31, label: () => "圣经" }, BibleSettingsPage)
        );
      } catch (error) { console.error("[dsh-bible] settings.section unavailable:", error); }
      try {
        ctx.slots.inject("settings.section.icon", () =>
          ctx.slots.register({ name: "settings.section.icon", id: "dsh-bible" }, BiblePanelIcon)
        );
      } catch (error) { void error; }
    }

    exports.apply = apply;
    exports.inject = inject;
    module.exports = exports;
    return module.exports;
  },
});
