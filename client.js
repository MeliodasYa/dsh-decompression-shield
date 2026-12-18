/**
 * dsh-decompression-shield — Browser UI (Apple HIG Decompression Shield Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-decompression-shield",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-decompression-shield-panel";
    const SIDE_ID = "dsh-decompression-shield-side";
    const API_BASE = "/dsh-decompression-shield/api";
    const STYLE_ID = "dsh-decompression-shield-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Decompression Shield",
        "subtitle": "Unbounded zlib · Uncapped Stream · Zip Ratio Bomb · HTTP Decompress · Pixel Flood",
        "auditTab": "Bomb Sinks",
        "guardTab": "Bounded Stream",
        "hits": "Bomb Sinks",
        "scanBtn": "Audit Decompression",
        "genBtn": "Generate Bounded Guard",
        "noScan": "Click Audit Decompression to catch 100KB-to-10GB gzip bombs, zip floods, and pixel OOMs.",
        "cleanMsg": "Decompression streams, archives, and image decoders enforce strict byte and pixel caps."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Decompression Shield 解压炸弹盾",
        "subtitle": "同步解压无限流 · 流式缺字节熔断 · Zip 压缩比炸弹 · HTTP 解压 DoS · 像素洪水",
        "auditTab": "解压炸弹风险",
        "guardTab": "熔断解压生成",
        "hits": "炸弹隐患",
        "scanBtn": "审计解压与解包",
        "genBtn": "生成熔断解压代码",
        "noScan": "点击「审计解压与解包」，抓出几百 KB 膨胀成几 GB 打爆内存的 gzip/zip/图片炸弹。",
        "cleanMsg": "所有解压、归档与图片解码路径均已设置字节与压缩比上限！"
      }
    };

    const CSS = `
.dc-root { --dc-bg:#f5f5f7; --dc-surface:#ffffff; --dc-glass:rgba(255,255,255,0.78); --dc-fill:rgba(118,118,128,0.12); --dc-border:rgba(60,60,67,0.12); --dc-text:#1d1d1f; --dc-text-2:rgba(29,29,31,0.68); --dc-blue:#0071e3; --dc-green:#248a3d; --dc-red:#d70015; --dc-red-tint:rgba(255,59,48,0.14); --dc-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dc-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dc-font); color:var(--dc-text); background:var(--dc-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dc-root,[data-theme="dark"] .dc-root,[data-color-mode="dark"] .dc-root { --dc-bg:#000000; --dc-surface:#1c1c1e; --dc-glass:rgba(28,28,30,0.78); --dc-fill:rgba(118,118,128,0.24); --dc-border:rgba(255,255,255,0.12); --dc-text:#f5f5f7; --dc-text-2:rgba(245,245,247,0.70); --dc-blue:#0a84ff; --dc-green:#30d158; --dc-red:#ff453a; --dc-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dc-root { --dc-bg:#000000; --dc-surface:#1c1c1e; --dc-glass:rgba(28,28,30,0.78); --dc-fill:rgba(118,118,128,0.24); --dc-border:rgba(255,255,255,0.12); --dc-text:#f5f5f7; --dc-text-2:rgba(245,245,247,0.70); --dc-blue:#0a84ff; --dc-green:#30d158; --dc-red:#ff453a; --dc-red-tint:rgba(255,69,58,0.18); } }
.dc-num { font-variant-numeric:tabular-nums; }
.dc-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dc-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dc-border); flex-wrap:wrap; }
.dc-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dc-fill); border-radius:10px; }
.dc-seg button { border:0; background:transparent; color:var(--dc-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dc-seg button[aria-selected="true"] { background:var(--dc-surface); color:var(--dc-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dc-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dc-fill); color:var(--dc-text); }
.dc-btn-primary { background:var(--dc-blue); color:#fff; }
.dc-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dc-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dc-card { background:var(--dc-surface); border:1px solid var(--dc-border); border-radius:14px; padding:13px 15px; }
.dc-kpi-label { font-size:11px; color:var(--dc-text-2); font-weight:500; }
.dc-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dc-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dc-border); background:var(--dc-fill); cursor:pointer; }
.dc-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dc-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dc-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dc-text); font-family:var(--dc-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M7 4L17 4L14 10L17 14L7 14L10 10L7 4M12 14L12 20M9 18L12 21L15 18" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dc-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("maxOutputMb=16 maxRatio=50 maxEntries=256");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dc-root" },
        h("div", { className: "dc-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dc-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dc-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dc-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dc-btn dc-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dc-body" },
          h("div", { className: "dc-bento dc-num" },
            h("div", { className: "dc-card" }, h("div", { className: "dc-kpi-label" }, t.filesScanned), h("div", { className: "dc-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dc-card" }, h("div", { className: "dc-kpi-label" }, t.hits), h("div", { className: "dc-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dc-red)" : "var(--dc-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dc-card" }, h("div", { className: "dc-kpi-label" }, t.critical), h("div", { className: "dc-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dc-red)" : "var(--dc-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dc-card" }, h("div", { className: "dc-kpi-label" }, t.liveAlerts), h("div", { className: "dc-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dc-card", style: { color: "var(--dc-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dc-card", style: { color: "var(--dc-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dc-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dc-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dc-badge", style: { background: "var(--dc-red-tint)", color: "var(--dc-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dc-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dc-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dc-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dc-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dc-btn dc-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dc-mono)", fontSize: 11.5, background: "var(--dc-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dc-pill dc-num", onClick, title: "Open Decompression Shield" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `ZLIB · ${c} bombs` : "ZLIB · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 97, label: () => "Decompression Shield" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Decompression Shield",
          guide: [{ id: "dcguide", order: 87, title: () => "Decompression Shield", description: () => "Zip/Gzip Bomb & Amplification DoS Auditor" }],
        }), "dsh-decompression-shield: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-decompression-shield-hdr", order: 69 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
