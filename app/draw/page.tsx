"use client";
/*
  Konsept: editor page (Next.js App Router).
  Env vars (.env.local):
    NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
    NEXT_PUBLIC_ADSENSE_SLOT=YYYYYYYYYY      (one display ad unit, responsive)

  AdSense rules this page follows (check them again before launch):
  - Download button is never delayed or gated behind an ad.
  - The ad sits at the bottom of the side panel, far from Export and the tools.
  - Only the label "Advertisement" is used above the ad. No arrows, no "support us" copy.
  - The ad is never inside the exported file.
  - Ads load only after the visitor accepts the consent banner.
    (For EEA/UK/Swiss visitors Google also requires a certified CMP, see the notes.)
*/
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
const SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "";
const REPORT = process.env.NEXT_PUBLIC_REPORT_EMAIL ?? process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "you@example.com";
// Ads are off in the editor by default: AdSense wants ads on pages with real publisher content.
const ADS_ED = process.env.NEXT_PUBLIC_ADS_IN_EDITOR === "1";
const FONT = "Arial, Helvetica, sans-serif";
const NS = "http://www.w3.org/2000/svg";

const PAPER: Record<string, [number, number]> = {
  A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594], A0: [1189, 841],
  "ANSI A (Letter)": [279.4, 215.9], "ANSI B (Tabloid)": [431.8, 279.4], "ANSI D": [863.6, 558.8],
  "Arch C": [609.6, 457.2], "Arch D": [914.4, 609.6],
};
const UMM: Record<string, number> = { mm: 1, in: 25.4, px: 25.4 / 96 };
const TPL = [
  { id: "iso", name: "ISO sheet", desc: "A-series with title block", size: "A3", tb: true, m: 10 },
  { id: "arch", name: "Architectural", desc: "Arch D, wide title block", size: "Arch D", tb: true, m: 12.7 },
  { id: "ansi", name: "ANSI", desc: "Letter or tabloid sheets", size: "ANSI B (Tabloid)", tb: true, m: 12.7 },
  { id: "blank", name: "Blank", desc: "Plain sheet, no border", size: "A4", tb: false, m: 0 },
];
const TOOLS: [string, string][] = [
  ["select", "Select (V)"], ["line", "Line (L)"], ["rect", "Rectangle (R)"], ["circle", "Circle (C)"],
  ["text", "Text (T)"], ["pen", "Freehand (P)"], ["tone", "Screentone (S)"], ["ruler", "Ruler (M)"],
];
const KEYS: Record<string, string> = { v: "select", l: "line", r: "rect", c: "circle", t: "text", p: "pen", s: "tone", m: "ruler" };
const ICON: Record<string, string> = {
  select: '<path d="M5 3l12 7-5 1.5L9.5 17z"/>', line: '<path d="M4 16L16 4"/>',
  rect: '<rect x="4" y="5" width="12" height="10"/>', circle: '<circle cx="10" cy="10" r="6"/>',
  text: '<path d="M5 5h10M10 5v11"/>', pen: '<path d="M4 16c3-1 2-6 5-7s2 4 6-5"/>',
  tone: '<circle cx="6" cy="6" r="1.2"/><circle cx="12" cy="6" r="1.2"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/><circle cx="6" cy="14" r="1.2"/><circle cx="12" cy="14" r="1.2"/>',
  ruler: '<path d="M3 13L13 3l4 4L7 17z"/><path d="M6 10l2 2M8.5 7.5l2 2M11 5l2 2"/>',
};

/* ---------- helpers ---------- */
const fmtLen = (mm: number, unit: string) => String(+(mm / UMM[unit]).toFixed(unit === "mm" ? 1 : 2));
const fdate = (s: string) => {
  const d = new Date(s + "T00:00:00");
  return isNaN(+d) ? "" : `${d.toLocaleDateString("en-US", { month: "long" })} ${String(d.getDate()).padStart(2, "0")}, ${String(d.getFullYear()).slice(-2)}`.toUpperCase();
};
const todayStr = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};
const penPath = (P: number[][]) => {
  let d = "M" + P[0].join(" ");
  for (let i = 1; i < P.length - 1; i++) d += `Q${P[i].join(" ")} ${(P[i][0] + P[i + 1][0]) / 2} ${(P[i][1] + P[i + 1][1]) / 2}`;
  return d + "L" + P[P.length - 1].join(" ");
};
const toneId = (s: any) => `tn${s.lpi}_${s.ang}_${s.pct}`;
const moveShape = (s: any, dx: number, dy: number) =>
  s.p
    ? { ...s, p: s.p.map((q: number[]) => [q[0] + dx, q[1] + dy]) }
    : { ...s, x1: s.x1 + dx, y1: s.y1 + dy, ...(s.x2 !== undefined ? { x2: s.x2 + dx, y2: s.y2 + dy } : {}) };

/* ---------- drawing pieces ---------- */
function Geo({ s, hit }: { s: any; hit?: boolean }) {
  const p: any = {
    stroke: "#000", strokeWidth: s.w, fill: "none", strokeLinecap: "round", strokeLinejoin: "round",
    strokeDasharray: s.ld === "dashed" ? `${s.w * 5} ${s.w * 3}` : s.ld === "dotted" ? `0.01 ${s.w * 2.2}` : undefined,
  };
  if (hit) { p.stroke = "transparent"; p.pointerEvents = "stroke"; p.strokeDasharray = undefined; }
  if (s.t === "line") return <line {...p} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />;
  if (s.t === "rect") return <rect {...p} x={Math.min(s.x1, s.x2)} y={Math.min(s.y1, s.y2)} width={Math.abs(s.x2 - s.x1)} height={Math.abs(s.y2 - s.y1)} />;
  if (s.t === "circle") return <circle {...p} cx={s.x1} cy={s.y1} r={Math.hypot(s.x2 - s.x1, s.y2 - s.y1)} />;
  return <path {...p} d={penPath(s.p)} />;
}

function Shape({ s, i, sel, k, unit }: { s: any; i?: number; sel?: boolean; k?: number; unit?: string }) {
  let el;
  if (s.t === "tone") el = <polygon points={s.p.map((q: number[]) => q.join(",")).join(" ")} fill={`url(#${toneId(s)})`} pointerEvents="all" />;
  else if (s.t === "text") el = <text x={s.x1} y={s.y1} fontSize={s.sz} fontFamily={FONT} fontWeight={s.b ? 700 : 400} fontStyle={s.i ? "italic" : "normal"} textDecoration={s.u ? "underline" : undefined}>{s.txt}</text>;
  else if (s.t === "dim") el = <Dim s={s} unit={unit ?? "mm"} />;
  else if (s.tx) el = (<><g filter="url(#rough)"><Geo s={s} /></g><g filter="url(#rough2)" opacity={0.55}><Geo s={s} /></g></>);
  else el = <Geo s={s} />;
  // wide invisible hit area so thin lines are easy to grab (not part of exports)
  const hit = i === undefined || s.t === "tone" ? null : s.t === "text"
    ? <rect data-ui="1" x={s.x1} y={s.y1 - s.sz} width={Math.max(s.sz, (s.txt?.length || 1) * s.sz * 0.62)} height={s.sz * 1.25} fill="transparent" pointerEvents="all" />
    : <g data-ui="1"><Geo s={{ ...s, t: s.t === "dim" ? "line" : s.t, w: Math.max(s.w || 0.5, 10 / (k || 1)) }} hit /></g>;
  return <g data-i={i} data-sel={sel ? 1 : undefined}>{el}{hit}</g>;
}

// Dimension line: |------| with the length above it. The label can be retyped (double-click).
function Dim({ s, unit }: { s: any; unit: string }) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1e-6, nx = -dy / L, ny = dx / L, cap = 2.5;
  let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (ang > 90 || ang < -90) ang += 180; // keep the text readable
  const label = s.label ?? `${fmtLen(L, unit)} ${unit}`, sz = s.sz ?? 3.5;
  return (
    <g stroke="#000" strokeWidth={0.25} fill="none">
      <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
      <line x1={s.x1 - nx * cap} y1={s.y1 - ny * cap} x2={s.x1 + nx * cap} y2={s.y1 + ny * cap} />
      <line x1={s.x2 - nx * cap} y1={s.y2 - ny * cap} x2={s.x2 + nx * cap} y2={s.y2 + ny * cap} />
      <text transform={`translate(${(s.x1 + s.x2) / 2} ${(s.y1 + s.y2) / 2}) rotate(${ang})`} y={-1.4} textAnchor="middle"
        fontSize={sz} fontFamily={FONT} fill="#000" stroke="none">{label}</text>
    </g>
  );
}

function bbox(s: any): number[] {
  if (s.t === "dim") return [Math.min(s.x1, s.x2) - 3, Math.min(s.y1, s.y2) - 6, Math.max(s.x1, s.x2) + 3, Math.max(s.y1, s.y2) + 3];
  if (s.p) {
    const xs = s.p.map((q: number[]) => q[0]), ys = s.p.map((q: number[]) => q[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  if (s.t === "circle") { const r = Math.hypot(s.x2 - s.x1, s.y2 - s.y1); return [s.x1 - r, s.y1 - r, s.x1 + r, s.y1 + r]; }
  if (s.t === "text") return [s.x1, s.y1 - s.sz, s.x1 + Math.max(s.sz, (s.txt?.length || 1) * s.sz * 0.62), s.y1 + s.sz * 0.25];
  return [Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.max(s.x1, s.x2), Math.max(s.y1, s.y2)];
}

function Measure({ m, k, unit }: { m: any; k: number; unit: string }) {
  const L = Math.hypot(m.x2 - m.x1, m.y2 - m.y1);
  return (
    <g>
      <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke="#000" strokeWidth={0.25} />
      <text x={(m.x1 + m.x2) / 2} y={(m.y1 + m.y2) / 2 - 9 / k} textAnchor="middle" fontSize={11 / k} fontFamily={FONT}
        fill="#000" stroke="#fff" strokeWidth={3 / k} paintOrder="stroke">{fmtLen(L, unit)} {unit}</text>
    </g>
  );
}

function Frame({ w, h, m, tb, f }: any) {
  if (m <= 0) return null;
  const bw = Math.min(180, (w - 2 * m) * 0.6), bh = 40, x = w - m - bw, y = h - m - bh;
  const T = (t: string, tx: number, ty: number, sz: number, wt = 400, fill = "#17181a") =>
    <text x={tx} y={ty} fontSize={sz} fontWeight={wt} fill={fill} fontFamily={FONT}>{t}</text>;
  const L = (x1: number, y1: number, x2: number, y2: number) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#17181a" strokeWidth={0.3} />;
  const g = "#6b7586", half = x + bw * 0.5;
  return (
    <g>
      <rect x={m} y={m} width={w - 2 * m} height={h - 2 * m} fill="none" stroke="#17181a" strokeWidth={0.7} />
      {tb && (<>
        <rect x={x} y={y} width={bw} height={bh} fill="#fff" stroke="#17181a" strokeWidth={0.6} />
        {L(x, y + 14, x + bw, y + 14)}{L(x, y + 27, x + bw, y + 27)}{L(half, y + 27, half, y + bh)}
        {L(x + bw * 0.75, y + 27, x + bw * 0.75, y + bh)}{L(half, y + 14, half, y + 27)}
        {T("PROJECT", x + 2, y + 4, 2.2, 400, g)}{T(f.proj, x + 2, y + 11, 5, 700)}
        {T("DRAWING", x + 2, y + 18, 2.2, 400, g)}{T(f.title, x + 2, y + 25, 5, 500)}
        {T("DRAWN BY", half + 2, y + 18, 2.2, 400, g)}{T(f.name, half + 2, y + 25, 4)}
        {T("SCALE", x + 2, y + 31, 2.2, 400, g)}{T(f.scale, x + 2, y + 37, 4, 500)}
        {T("DATE", half + 2, y + 31, 2.2, 400, g)}{T(fdate(f.date), half + 2, y + 37, 4)}
        {T("SHEET", x + bw * 0.75 + 2, y + 31, 2.2, 400, g)}{T(f.no, x + bw * 0.75 + 2, y + 37, 4.5, 700)}
      </>)}
    </g>
  );
}

/* ---------- AdSense ---------- */
function AdSlot({ consent }: { consent: string | null }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!ADS_ED || consent !== "granted" || !CLIENT || !SLOT || !window.matchMedia("(min-width: 761px)").matches) return;
    if (!document.querySelector("script[data-adsbygoogle-loader]")) {
      const s = document.createElement("script");
      s.async = true; s.crossOrigin = "anonymous";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
      s.setAttribute("data-adsbygoogle-loader", "1");
      document.head.appendChild(s);
    }
    if (!pushed.current) {
      pushed.current = true; // one request per mount: no auto-refresh, which AdSense prohibits
      try { ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({}); } catch {}
    }
  }, [consent]);
  if (!ADS_ED || !CLIENT || !SLOT) return null;
  return (
    <div className="adwrap">
      <small>Advertisement</small>
      {consent === "granted" && (
        <ins className="adsbygoogle" style={{ display: "block", minHeight: 250 }} data-ad-client={CLIENT}
          data-ad-slot={SLOT} data-ad-format="auto" data-full-width-responsive="true" />
      )}
    </div>
  );
}

/* ---------- page ---------- */
export default function Page() {
  const [start, setStart] = useState(true);
  const [tpl, setTpl] = useState("iso");
  const [mSize, setMSize] = useState("A3");
  const [mName, setMName] = useState("");
  const [st, setSt] = useState({ size: "A3", ori: "l", unit: "mm", m: 10, tb: true, grid: true });
  const [f, setF] = useState({ proj: "Untitled project", title: "Floor plan", name: "", scale: "1:100", date: "", no: "A-101" });
  const [name, setName] = useState("Untitled drawing");
  const [shapes, setShapes] = useState<any[]>([]);
  const [sel, setSel] = useState<number[]>([]);
  const [box, setBox] = useState<any>(null);
  const [tool, setToolRaw] = useState("select");
  const [o, setO] = useState({ w: 0.5, tx: "clean", ld: "solid", pct: 30, lpi: 30, ang: 45, b: false, i: false, u: false, sz: 5 });
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [snap, setSnap] = useState(true);
  const [draft, setDraft] = useState<any>(null);
  const [meas, setMeas] = useState<any>(null);
  const [cur, setCur] = useState("");
  const [fmt, setFmt] = useState("PDF");
  const [consent, setConsent] = useState<string | null>("pending");
  const [ready, setReady] = useState(false);
  const [hasDoc, setHasDoc] = useState(false);
  const [te, setTe] = useState<any>(null);
  const [exp, setExp] = useState(false);
  const [prev, setPrev] = useState("");
  const [done, setDone] = useState(false);

  const vp = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const rt = useRef<HTMLCanvasElement>(null);
  const rl = useRef<HTMLCanvasElement>(null);
  const pan = useRef<any>(null);
  const space = useRef(false);
  const drag = useRef<any>(null);
  const teRef = useRef<HTMLInputElement>(null);
  const committing = useRef(false);

  const [W, H] = useMemo<[number, number]>(() => {
    const [w, h] = PAPER[st.size]; return st.ori === "p" ? [h, w] : [w, h];
  }, [st.size, st.ori]);

  const setTool = (t: string) => { setToolRaw(t); setMeas(null); setDraft(null); };

  useEffect(() => {
    const today = todayStr();
    try { setConsent(localStorage.getItem("konsept-consent")); } catch { setConsent(null); }
    try {
      const raw = localStorage.getItem("konsept-doc");
      const d = raw ? JSON.parse(raw) : null;
      if (d && d.st && PAPER[d.st.size]) {
        setSt(d.st); setF(d.f); setName(d.name); setShapes(d.shapes || []);
        if (d.o) setO((v) => ({ ...v, ...d.o }));
        setStart(false); setHasDoc(true);
      } else setF((v) => ({ ...v, date: today }));
    } catch { setF((v) => ({ ...v, date: today })); }
    // Coming from the homepage button (/draw?new=1): show the workspace popup.
    // The URL is cleaned up when the popup closes, so a repeated effect run (React Strict Mode) still sees it.
    if (new URLSearchParams(window.location.search).get("new") === "1") setStart(true);
    setReady(true);
  }, []);
  // autosave: the drawing survives a refresh until you start a new one
  useEffect(() => {
    if (!ready || start) return;
    const id = setTimeout(() => {
      try { localStorage.setItem("konsept-doc", JSON.stringify({ st, f, name, shapes, o })); } catch {}
    }, 400);
    return () => clearTimeout(id);
  }, [ready, start, st, f, name, shapes, o]);
  useEffect(() => {
    // the site-wide consent banner (layout) announces the visitor's choice
    const sync = () => { try { setConsent(localStorage.getItem("konsept-consent")); } catch {} };
    window.addEventListener("konsept-consent", sync);
    return () => window.removeEventListener("konsept-consent", sync);
  }, []);
  useEffect(() => {
    if (!te) return;
    const id = setTimeout(() => { teRef.current?.focus(); teRef.current?.select(); }, 30);
    return () => clearTimeout(id);
  }, [te?.x, te?.y]);

  const fit = useCallback(() => {
    const r = vp.current!.getBoundingClientRect();
    const s = Math.min((r.width - 60) / W, (r.height - 60) / H);
    setView({ s, x: (r.width - W * s) / 2, y: (r.height - H * s) / 2 });
  }, [W, H]);
  useEffect(() => { fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit); }, [fit]);

  /* rulers */
  useEffect(() => {
    const r = vp.current!.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const pxU = view.s * UMM[st.unit];
    const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((n) => n * pxU >= 60) || 1000;
    const minor = step / (step >= 10 ? 10 : step === 5 ? 5 : step === 2 ? 2 : 1);
    ([[rt.current!, true], [rl.current!, false]] as [HTMLCanvasElement, boolean][]).forEach(([c, hor]) => {
      const L = hor ? r.width : r.height;
      c.width = (hor ? L : 20) * dpr; c.height = (hor ? 20 : L) * dpr;
      c.style.width = (hor ? L : 20) + "px"; c.style.height = (hor ? 20 : L) + "px";
      const x = c.getContext("2d")!; x.scale(dpr, dpr);
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = "#66696f"; x.fillStyle = "#66696f"; x.font = `10px ${FONT}`; x.lineWidth = 1;
      const off = hor ? view.x : view.y, u0 = Math.floor(-off / pxU / minor) * minor, u1 = (L - off) / pxU;
      for (let u = u0; u <= u1; u += minor) {
        const p = Math.round(off + u * pxU) + 0.5, major = Math.abs(u / step - Math.round(u / step)) < 1e-6;
        x.beginPath();
        if (hor) { x.moveTo(p, major ? 6 : 14); x.lineTo(p, 20); } else { x.moveTo(major ? 6 : 14, p); x.lineTo(20, p); }
        x.stroke();
        if (major) {
          const t = String(+u.toFixed(3));
          if (hor) x.fillText(t, p + 3, 10);
          else { x.save(); x.translate(9, p + 3); x.rotate(-Math.PI / 2); x.fillText(t, 0, 0); x.restore(); }
        }
      }
      x.strokeStyle = "#c6c7ca"; x.beginPath();
      if (hor) { x.moveTo(0, 19.5); x.lineTo(L, 19.5); } else { x.moveTo(19.5, 0); x.lineTo(19.5, L); }
      x.stroke();
    });
  }, [view, st.unit]);

  /* zoom (non-passive so preventDefault works) */
  useEffect(() => {
    const el = vp.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      setView((v) => {
        const s = Math.min(40, Math.max(0.4, v.s * Math.exp(-e.deltaY * 0.0015))), k = s / v.s;
        return { s, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k };
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  /* shortcuts */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.code === "Space") { space.current = true; e.preventDefault(); }
      if ((e.key === "Delete" || e.key === "Backspace") && sel.length) { setShapes((v) => v.filter((_, i) => !sel.includes(i))); setSel([]); }
      if (e.key === "Escape") setSel([]);
      const t = KEYS[e.key.toLowerCase()];
      if (t && !e.metaKey && !e.ctrlKey) setTool(t);
    };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") space.current = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [sel]);

  /* pointer */
  const pt = (e: React.PointerEvent): [number, number] => {
    const r = vp.current!.getBoundingClientRect();
    let x = (e.clientX - r.left - view.x) / view.s, y = (e.clientY - r.top - view.y) / view.s;
    if (snap && tool !== "pen") {
      const g = st.unit === "mm" ? 5 : UMM[st.unit] * (st.unit === "in" ? 0.25 : 10);
      x = Math.round(x / g) * g; y = Math.round(y / g) * g;
    }
    return [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];
  };
  const raw = (e: React.PointerEvent): [number, number] => {
    const r = vp.current!.getBoundingClientRect();
    return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s];
  };
  const commitText = () => {
    if (!te || committing.current) return;
    committing.current = true;
    const v = te.val.trim();
    if (te.mode === "dim") {
      setShapes((arr) => arr.map((s, i) => (i === te.idx ? { ...s, label: v && v !== te.auto ? v : undefined } : s)));
    } else if (te.idx !== undefined) {
      if (v) setShapes((arr) => arr.map((s, i) => (i === te.idx ? { ...s, txt: te.val } : s)));
    } else if (v) {
      setShapes((arr) => [...arr, { t: "text", x1: te.x, y1: te.y, txt: te.val, sz: o.sz, b: o.b, i: o.i, u: o.u }]);
    }
    setTe(null);
  };
  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || space.current) { pan.current = { x: e.clientX - view.x, y: e.clientY - view.y }; return; }
    const [x, y] = pt(e);
    if (tool === "select") {
      const t = (e.target as Element).closest("[data-i]") as HTMLElement | null;
      const [rx, ry] = raw(e);
      if (t) {
        const i = +t.dataset.i!;
        let cur = sel;
        if (e.shiftKey) cur = sel.includes(i) ? sel.filter((n) => n !== i) : [...sel, i];
        else if (!sel.includes(i)) cur = [i];
        setSel(cur);
        const origs: Record<number, any> = {};
        cur.forEach((n) => { origs[n] = shapes[n]; });
        drag.current = { sx: rx, sy: ry, origs };
      } else {
        if (!e.shiftKey) setSel([]);
        setBox({ x1: rx, y1: ry, x2: rx, y2: ry, base: e.shiftKey ? sel : [] });
      }
      return;
    }
    if (tool === "text") { committing.current = false; setTe({ x, y, val: "" }); return; }
    setMeas(null);
    const base = { tx: o.tx === "pencil", ld: o.ld, w: o.w };
    setDraft(tool === "tone" ? { t: "tone", p: [[x, y]], lpi: o.lpi, ang: o.ang, pct: o.pct }
      : tool === "pen" ? { t: "pen", p: [[x, y]], ...base }
      : { t: tool === "ruler" ? "dim" : tool, x1: x, y1: y, x2: x, y2: y, ...base, ...(tool === "ruler" ? { w: 0.25, tx: false, ld: "solid" } : {}) });
  };
  const onMove = (e: React.PointerEvent) => {
    if (pan.current) { setView((v) => ({ ...v, x: e.clientX - pan.current.x, y: e.clientY - pan.current.y })); return; }
    if (drag.current) {
      const [rx, ry] = raw(e), d = drag.current;
      setShapes((v) => v.map((s, i) => (d.origs[i] ? moveShape(d.origs[i], rx - d.sx, ry - d.sy) : s)));
      return;
    }
    if (box) { const [bx, by] = raw(e); setBox((b: any) => ({ ...b, x2: bx, y2: by })); return; }
    const [x, y] = pt(e);
    setCur(`${fmtLen(x, st.unit)}, ${fmtLen(y, st.unit)} ${st.unit}`);
    if (draft) setDraft((d: any) => (d.p ? { ...d, p: [...d.p, [x, y]] } : { ...d, x2: x, y2: y }));
  };
  const onUp = () => {
    pan.current = null; drag.current = null;
    if (box) {
      const x0 = Math.min(box.x1, box.x2), x1 = Math.max(box.x1, box.x2), y0 = Math.min(box.y1, box.y2), y1 = Math.max(box.y1, box.y2);
      const ltr = box.x2 >= box.x1; // left to right = must be fully inside, right to left = just touching
      if (x1 - x0 > 0.5 || y1 - y0 > 0.5) {
        const hit = shapes.map((s, i) => [s, i] as [any, number]).filter(([s]) => {
          const b = bbox(s);
          return ltr ? b[0] >= x0 && b[2] <= x1 && b[1] >= y0 && b[3] <= y1 : b[0] <= x1 && b[2] >= x0 && b[1] <= y1 && b[3] >= y0;
        }).map(([, i]) => i);
        setSel(Array.from(new Set([...box.base, ...hit])));
      }
      setBox(null);
      return;
    }
    if (!draft) return;
    const d = draft; setDraft(null);
    const ok = d.p ? d.p.length > 2 : d.x1 !== d.x2 || d.y1 !== d.y2;
    if (ok) {
      setShapes((v) => [...v, d]); setSel([]);
      if (d.t === "dim") {
        // right after placing a dimension, offer to retype its size
        const L = Math.hypot(d.x2 - d.x1, d.y2 - d.y1), auto = `${fmtLen(L, st.unit)} ${st.unit}`;
        committing.current = false;
        setTe({ mode: "dim", idx: shapes.length, x: (d.x1 + d.x2) / 2, y: (d.y1 + d.y2) / 2, val: auto, auto, fmt: { b: false, i: false, u: false, sz: 3.5 } });
      }
    }
  };

  const onDbl = (e: React.MouseEvent) => {
    if (tool !== "select") return;
    const t = (e.target as Element).closest("[data-i]") as HTMLElement | null;
    if (!t) return;
    const idx = +t.dataset.i!, s = shapes[idx];
    committing.current = false;
    if (s.t === "dim") {
      const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), auto = `${fmtLen(L, st.unit)} ${st.unit}`;
      setTe({ mode: "dim", idx, x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2, val: s.label ?? auto, auto, fmt: { b: false, i: false, u: false, sz: s.sz ?? 3.5 } });
    } else if (s.t === "text") {
      setTe({ idx, x: s.x1, y: s.y1, val: s.txt, fmt: { b: !!s.b, i: !!s.i, u: !!s.u, sz: s.sz } });
    }
  };

  /* export: the ad is never part of the file */
  const buildSvg = () => {
    const c = svg.current!.cloneNode(true) as SVGSVGElement;
    c.querySelectorAll("[data-ui]").forEach((n) => n.remove());
    c.querySelectorAll<SVGElement>("[data-sel]").forEach((n) => { n.style.filter = ""; });
    c.querySelector("#cam")!.removeAttribute("transform");
    c.removeAttribute("style"); c.setAttribute("xmlns", NS);
    c.setAttribute("viewBox", `0 0 ${W} ${H}`); c.setAttribute("width", W + "mm"); c.setAttribute("height", H + "mm");
    const bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", String(W)); bg.setAttribute("height", String(H)); bg.setAttribute("fill", "#fff");
    c.querySelector("#cam")!.prepend(bg);
    return { c, xml: new XMLSerializer().serializeToString(c) };
  };
  const openExport = () => {
    setTe(null);
    setPrev("data:image/svg+xml;charset=utf-8," + encodeURIComponent(buildSvg().xml));
    setDone(false); setExp(true);
  };
  const doExport = async () => {
    const { c, xml } = buildSvg();
    const base = name.trim().replace(/\s+/g, "-") || "konsept";
    const save = (url: string) => { const a = document.createElement("a"); a.href = url; a.download = `${base}.${fmt.toLowerCase()}`; a.click(); };
    // 300 dpi, capped so very large sheets (A0) do not exceed browser canvas limits
    const raster = () => new Promise<HTMLCanvasElement>((res) => {
      const img = new Image(), k = Math.min(300 / 25.4, 12000 / Math.max(W, H));
      img.onload = () => {
        const cv = document.createElement("canvas"); cv.width = W * k; cv.height = H * k;
        const x = cv.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height);
        x.drawImage(img, 0, 0, cv.width, cv.height); res(cv);
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    });
    if (fmt === "SVG") return save(URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" })));
    if (fmt === "PNG" || fmt === "JPEG") {
      const cv = await raster();
      return save(cv.toDataURL(fmt === "PNG" ? "image/png" : "image/jpeg", 0.92));
    }
    // PDF at the true sheet size
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: W > H ? "l" : "p", unit: "mm", format: [W, H] });
    if (shapes.some((s) => s.tx)) {
      // Pencil texture uses SVG filters, which PDF cannot hold, so embed a 300 dpi image instead.
      const cv = await raster();
      doc.addImage(cv.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, W, H);
    } else {
      // No texture: keep everything as vector lines.
      const { svg2pdf } = await import("svg2pdf.js");
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;left:-99999px;top:0";
      host.appendChild(c); document.body.appendChild(host);
      try { await svg2pdf(c, doc, { x: 0, y: 0, width: W, height: H }); } finally { host.remove(); }
    }
    doc.save(`${base}.pdf`);
  };

  const openWorkspace = () => {
    const t = TPL.find((x) => x.id === tpl)!;
    setSt({ size: mSize, ori: "l", unit: st.unit, m: t.m, tb: t.tb, grid: true });
    setF((v) => ({ ...v, name: mName, date: todayStr() })); setName("Untitled drawing"); setShapes([]); setSel([]); setHasDoc(true); setStart(false); window.history.replaceState(null, "", "/draw");
  };

  const tones = useMemo(() => {
    const m = new Map<string, any>();
    [...shapes, draft].forEach((s) => { if (s && s.t === "tone") m.set(toneId(s), s); });
    return [...m.entries()];
  }, [shapes, draft]);

  const upd = (k: string) => (e: any) => setF((v) => ({ ...v, [k]: e.target.value }));
  const num = (v: string, d: number) => (isNaN(parseFloat(v)) ? d : parseFloat(v));

  return (
    <div id="app">
      <style>{CSS}</style>
      <div className="mnote">
        <div>
          <h2>Konsept is built for larger screens</h2>
          <p>The drawing editor needs a tablet or a computer. Open this page there to draw, or read the guides on your phone.</p>
          <a className="btn pri" href="/guides">Read the guides</a> <a className="btn" href="/">Home</a>
        </div>
      </div>
      <header>
        <a className="logo" href="/" style={{ color: "inherit", textDecoration: "none" }}>Konsept</a>
        <input className="t" value={name} onChange={(e) => setName(e.target.value)} aria-label="Drawing name" />
        <div className="sp" />
        <button className="btn" onClick={() => setStart(true)}>New</button>
        <button className="btn pri" onClick={openExport}>Export</button>
      </header>

      <nav id="tools" aria-label="Tools">
        {TOOLS.map(([id, label]) => (
          <button key={id} className={"tool" + (tool === id ? " on" : "")} title={label} aria-label={label} onClick={() => setTool(id)}>
            <svg viewBox="0 0 20 20" dangerouslySetInnerHTML={{ __html: ICON[id] }} />
          </button>
        ))}
      </nav>

      <div id="stage">
        <div id="corner" /><canvas id="rt" ref={rt} /><canvas id="rl" ref={rl} />
        <div id="vp" ref={vp} style={{ cursor: tool === "select" ? (sel.length ? "move" : "default") : tool === "text" ? "text" : "crosshair" }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onDoubleClick={onDbl}>
          <svg ref={svg}>
            <defs>
              {["rough", "rough2"].map((id, n) => (
                <filter key={id} id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H} colorInterpolationFilters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency={n ? 0.9 : 0.7} numOctaves={2} seed={n ? 13 : 4} result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale={n ? 0.5 : 0.35} result="d" />
                  <feTurbulence type="fractalNoise" baseFrequency={n ? 2.6 : 3.4} numOctaves={3} seed={n ? 21 : 9} result="g" />
                  <feColorMatrix in="g" type="matrix" values={`0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4 0 0 0 ${n ? -1.1 : -1.3}`} result="m" />
                  <feComposite in="d" in2="m" operator="in" />
                </filter>
              ))}
              <pattern id="gridp" width={10} height={10} patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#000" strokeOpacity={0.12} strokeWidth={0.15} /></pattern>
              <clipPath id="clip"><rect width={W} height={H} /></clipPath>
              {tones.map(([id, s]) => {
                const cell = 25.4 / s.lpi, r = Math.min(cell * 0.72, cell * Math.sqrt(s.pct / 100 / Math.PI));
                return <pattern key={id} id={id} width={cell} height={cell} patternUnits="userSpaceOnUse" patternTransform={`rotate(${s.ang})`}><circle cx={cell / 2} cy={cell / 2} r={r} fill="#000" /></pattern>;
              })}
            </defs>
            <g id="cam" transform={`translate(${view.x} ${view.y}) scale(${view.s})`}>
              <rect data-ui="1" x={1.5} y={1.5} width={W} height={H} fill="#000" opacity={0.12} />
              <rect width={W} height={H} fill="#fff" />
              {st.grid && <rect data-ui="1" width={W} height={H} fill="url(#gridp)" />}
              <Frame w={W} h={H} m={st.m} tb={st.tb} f={f} />
              <g clipPath="url(#clip)">{shapes.map((s, i) => <Shape key={i} s={s} i={i} sel={sel.includes(i)} k={view.s} unit={st.unit} />)}</g>
              <g data-ui="1" clipPath="url(#clip)">
                {sel.map((i) => {
                  const b = shapes[i] && bbox(shapes[i]), pad = 2 / view.s;
                  return b && <rect key={"s" + i} x={b[0] - pad} y={b[1] - pad} width={b[2] - b[0] + 2 * pad} height={b[3] - b[1] + 2 * pad}
                    fill="none" stroke="#1a73e8" strokeWidth={1 / view.s} strokeDasharray={`${4 / view.s} ${3 / view.s}`} pointerEvents="none" />;
                })}
                {box && <rect x={Math.min(box.x1, box.x2)} y={Math.min(box.y1, box.y2)} width={Math.abs(box.x2 - box.x1)} height={Math.abs(box.y2 - box.y1)}
                  fill="rgba(26,115,232,0.12)" stroke="#1a73e8" strokeWidth={1 / view.s}
                  strokeDasharray={box.x2 >= box.x1 ? undefined : `${4 / view.s} ${3 / view.s}`} pointerEvents="none" />}
                {draft && <Shape s={draft} unit={st.unit} />}
              </g>
            </g>
          </svg>
          {te && (
            <input ref={teRef} value={te.val} aria-label="Text" onChange={(e) => setTe({ ...te, val: e.target.value })}
              onPointerDown={(e) => e.stopPropagation()} onBlur={commitText}
              onKeyDown={(e) => { if (e.key === "Enter") commitText(); if (e.key === "Escape") { committing.current = true; setTe(null); } }}
              className="teinput"
              style={{ left: te.x * view.s + view.x, top: te.y * view.s + view.y - (te.fmt ?? o).sz * view.s * 0.95, fontSize: (te.fmt ?? o).sz * view.s, fontFamily: FONT,
                fontWeight: (te.fmt ?? o).b ? 700 : 400, fontStyle: (te.fmt ?? o).i ? "italic" : "normal", textDecoration: (te.fmt ?? o).u ? "underline" : "none",
                width: Math.max(90, te.val.length * (te.fmt ?? o).sz * view.s * 0.7 + 24) }} />
          )}
        </div>
      </div>

      <aside id="side">
        <div style={{ order: 1 }}>
          <h3>Tool</h3>
          {tool === "ruler" ? (<p className="hint">Drag to place a dimension line. Double-click its label to retype the size.</p>) : tool === "text" ? (<>
            <div className="row"><label>Style</label><div className="seg">
              <button type="button" aria-label="Bold" aria-pressed={o.b} className={o.b ? "on" : ""} onClick={() => setO({ ...o, b: !o.b })}><b>B</b></button>
              <button type="button" aria-label="Italic" aria-pressed={o.i} className={o.i ? "on" : ""} onClick={() => setO({ ...o, i: !o.i })}><i>I</i></button>
              <button type="button" aria-label="Underline" aria-pressed={o.u} className={o.u ? "on" : ""} onClick={() => setO({ ...o, u: !o.u })}><u>U</u></button>
            </div></div>
            <div className="row"><label htmlFor="tSz">Size (mm)</label><input id="tSz" type="number" min={1} step={0.5} value={o.sz} onChange={(e) => setO({ ...o, sz: Math.max(1, num(e.target.value, 5)) })} /></div>
          </>) : (<>
          <div className="row"><label htmlFor="sW">Width</label><input id="sW" type="number" min={0.1} step={0.1} value={o.w} onChange={(e) => setO({ ...o, w: Math.max(0.1, num(e.target.value, 0.5)) })} /></div>
          <div className="row"><label htmlFor="sT">Texture</label><select id="sT" value={o.tx} onChange={(e) => setO({ ...o, tx: e.target.value })}><option value="clean">Clean</option><option value="pencil">Pencil</option></select></div>
          <div className="row"><label htmlFor="sL">Line type</label><select id="sL" value={o.ld} onChange={(e) => setO({ ...o, ld: e.target.value })}><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option></select></div>
          </>)}
          {tool === "tone" && (<>
            <div className="row"><label htmlFor="tnP">Tone</label><select id="tnP" value={o.pct} onChange={(e) => setO({ ...o, pct: +e.target.value })}>{[10, 20, 30, 40, 50, 60, 70, 80].map((n) => <option key={n} value={n}>{n}%</option>)}</select></div>
            <div className="row"><label htmlFor="tnL">Lines</label><select id="tnL" value={o.lpi} onChange={(e) => setO({ ...o, lpi: +e.target.value })}>{[20, 30, 45, 60, 85].map((n) => <option key={n} value={n}>{n} LPI</option>)}</select></div>
            <div className="row"><label htmlFor="tnA">Angle</label><select id="tnA" value={o.ang} onChange={(e) => setO({ ...o, ang: +e.target.value })}>{[45, 15, 75, 0].map((n) => <option key={n} value={n}>{n}°</option>)}</select></div>
          </>)}
        </div>
        <div style={{ order: 2 }}>
          <h3>Title block</h3>
          <div className="row"><label htmlFor="tbOn">Show</label><select id="tbOn" value={st.tb ? "1" : "0"} onChange={(e) => setSt({ ...st, tb: e.target.value === "1" })}><option value="1">Yes</option><option value="0">No</option></select></div>
          <div className="row"><label htmlFor="tbP">Project</label><input id="tbP" value={f.proj} onChange={upd("proj")} /></div>
          <div className="row"><label htmlFor="tbT">Drawing</label><input id="tbT" value={f.title} onChange={upd("title")} /></div>
          <div className="row"><label htmlFor="tbN">Drawn by</label><input id="tbN" value={f.name} placeholder="Your name" onChange={upd("name")} /></div>
          <div className="row"><label htmlFor="tbS">Scale</label><input id="tbS" value={f.scale} onChange={upd("scale")} /></div>
          <div className="row"><label htmlFor="tbD">Date</label><input id="tbD" type="date" value={f.date} onChange={upd("date")} /></div>
          <div className="row"><label htmlFor="tbNo">Sheet no.</label><input id="tbNo" value={f.no} onChange={upd("no")} /></div>
        </div>
        <div style={{ order: 3 }}>
          <h3>Paper</h3>
          <div className="row"><label htmlFor="pS">Paper</label><select id="pS" value={st.size} onChange={(e) => setSt({ ...st, size: e.target.value })}>{Object.keys(PAPER).map((k) => <option key={k}>{k}</option>)}</select></div>
          <div className="row"><label htmlFor="pO">Orientation</label><select id="pO" value={st.ori} onChange={(e) => setSt({ ...st, ori: e.target.value })}><option value="l">Landscape</option><option value="p">Portrait</option></select></div>
          <div className="row"><label htmlFor="pU">Units</label><select id="pU" value={st.unit} onChange={(e) => setSt({ ...st, unit: e.target.value })}><option value="mm">Millimeters</option><option value="in">Inches</option><option value="px">Pixels</option></select></div>
          <div className="row"><label htmlFor="pM">Border</label><input id="pM" type="number" min={0} step={1} value={st.m} onChange={(e) => setSt({ ...st, m: Math.max(0, num(e.target.value, 0)) })} /></div>
          <div className="row"><label htmlFor="pG">Grid</label><select id="pG" value={st.grid ? "1" : "0"} onChange={(e) => setSt({ ...st, grid: e.target.value === "1" })}><option value="1">On</option><option value="0">Off</option></select></div>
        </div>
        <div style={{ order: 4 }}><AdSlot consent={consent} /></div>
      </aside>

      <footer>
        <span>{cur || "0, 0"}</span>
        <span>{st.size}, {fmtLen(W, st.unit)} × {fmtLen(H, st.unit)} {st.unit}</span>
        <div className="sp" />
        <label><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap</label>
        <span>{Math.round((view.s / (96 / 25.4)) * 100)}%</span>
        <button className="btn" style={{ padding: "0 8px" }} onClick={fit}>Fit</button>
        <a href="/guides">Guides</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href={`mailto:${REPORT}?subject=Konsept%20problem`}>Report a problem</a>
      </footer>


      {exp && (
        <div id="modal" onClick={() => setExp(false)}>
          <div className="card exp" role="dialog" aria-labelledby="eh" onClick={(e) => e.stopPropagation()}>
            <h1 id="eh">Export</h1>
            <p>{st.size}, {fmtLen(W, st.unit)} × {fmtLen(H, st.unit)} {st.unit}</p>
            <div className="prev"><img src={prev} alt="Preview of your drawing" /></div>
            <div className="mrow">
              <div className="row"><label htmlFor="eF">Format</label>
                <select id="eF" value={fmt} onChange={(e) => { setFmt(e.target.value); setDone(false); }}>
                  <option>PDF</option><option>PNG</option><option>JPEG</option><option>SVG</option>
                </select></div>
              <div className="sp" />
              <button className="btn" onClick={() => setExp(false)}>{done ? "Back to editing" : "Cancel"}</button>
              <button className="btn pri" onClick={async () => { await doExport(); setDone(true); }}>Download</button>
            </div>
            {done && <p className="ok">Downloaded. You can keep editing.</p>}
          </div>
        </div>
      )}

      {ready && start && (
        <div id="modal"><div className="card" role="dialog" aria-labelledby="mh">
          <h1 id="mh">Open your workspace</h1>
          <p>Choose a template. Paper size and title block can be changed later.</p>
          <div className="tpls">
            {TPL.map((t) => (
              <button key={t.id} className={"tpl" + (tpl === t.id ? " on" : "")} onClick={() => { setTpl(t.id); setMSize(t.size); }}>
                <svg viewBox="0 0 100 70"><rect x="12" y="4" width="76" height="62" fill="#fff" stroke="#9aa4b5" />
                  {t.tb && <><rect x="16" y="8" width="68" height="54" fill="none" stroke="#17181a" /><rect x="52" y="50" width="32" height="12" fill="none" stroke="#17181a" /></>}</svg>
                <b>{t.name}</b><span>{t.desc}</span>
              </button>
            ))}
          </div>
          <div className="mrow">
            <div className="row"><label htmlFor="mS">Paper</label><select id="mS" value={mSize} onChange={(e) => setMSize(e.target.value)}>{Object.keys(PAPER).map((k) => <option key={k}>{k}</option>)}</select></div>
            <div className="row"><label htmlFor="mN">Your name</label><input id="mN" placeholder="Optional" value={mName} onChange={(e) => setMName(e.target.value)} /></div>
            <div className="sp" />{hasDoc && <button className="btn" onClick={() => { setStart(false); window.history.replaceState(null, "", "/draw"); }}>Cancel</button>}<button className="btn pri" onClick={openWorkspace}>Open workspace</button>
          </div>
        </div></div>
      )}
    </div>
  );
}

const CSS = `
:root{--bg:#d8d9db;--panel:#fff;--line:#c6c7ca;--ink:#17181a;--mute:#66696f;--acc:#17181a;--accsoft:#dedfe1}
html,body{height:100%;margin:0}*{box-sizing:border-box}
body{background:var(--panel);color:var(--ink);font-size:14px;line-height:1.4;overflow:hidden}
#app{display:grid;height:100vh;grid-template:44px 1fr 24px/48px 1fr 252px}
header{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--panel);border-bottom:1px solid var(--line)}
.logo{font-weight:700;font-size:17px}
header .t{border:0;background:transparent;font:inherit;color:var(--ink);padding:5px 8px;border-radius:2px;width:200px}
header .t:hover,header .t:focus{background:#f3f3f4;outline:1px solid var(--line)}
.sp{flex:1}button,select,input{font:inherit;color:var(--ink)}
.btn{background:var(--panel);border:1px solid var(--line);border-radius:2px;padding:5px 10px;cursor:pointer}
.btn:hover{background:#f3f3f4}.btn.pri{background:var(--ink);border-color:var(--ink);color:#fff}
:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
#tools{background:var(--panel);border-right:1px solid var(--line);display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0}
.tool{width:36px;height:36px;border:0;border-radius:2px;background:transparent;cursor:pointer;display:grid;place-items:center;color:var(--mute)}
.tool svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.tool:hover{background:#f3f3f4;color:var(--ink)}.tool.on{background:var(--accsoft);color:var(--ink)}
#stage{position:relative;display:grid;grid-template:20px 1fr/20px 1fr;min-width:0;min-height:0}
#stage canvas{background:var(--panel);display:block}#rt{grid-column:2}#rl{grid-row:2}
#corner{background:var(--panel);border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
#vp{position:relative;overflow:hidden;touch-action:none;background:var(--bg);user-select:none;-webkit-user-select:none}#vp svg text{user-select:none;-webkit-user-select:none}
#vp svg{position:absolute;inset:0;width:100%;height:100%}
#side{background:var(--panel);border-left:1px solid var(--line);overflow:auto;padding:4px 14px 14px;display:flex;flex-direction:column}
#side h3{font-size:13px;margin:16px 0 8px}
.row{display:grid;grid-template-columns:84px 1fr;gap:6px;align-items:center;margin:5px 0}
.row label{color:var(--mute);font-size:13px}
.row input,.row select{width:100%;min-width:0;border:1px solid var(--line);background:#f3f3f4;border-radius:2px;padding:4px 6px}
.adwrap{margin-top:72px;padding-top:12px;border-top:1px solid var(--line)}
.adwrap small{display:block;color:var(--mute);font-size:11px;margin-bottom:6px}
footer{grid-column:1/-1;display:flex;gap:18px;align-items:center;padding:0 12px;background:var(--panel);border-top:1px solid var(--line);color:var(--mute);font-size:12px}
footer label{display:flex;gap:5px;align-items:center}footer a{color:var(--mute)}
.consent{position:fixed;left:60px;bottom:36px;max-width:340px;background:#fff;border:1px solid var(--line);padding:12px;z-index:8;box-shadow:0 2px 10px rgba(0,0,0,.12)}
.consent p{margin:0 0 10px}.consent div{display:flex;gap:8px;justify-content:flex-end}
#modal{position:fixed;inset:0;background:rgba(10,14,22,.5);display:grid;place-items:center;z-index:9;padding:16px}
.card{background:var(--panel);border:1px solid var(--line);width:min(720px,100%);max-height:100%;overflow:auto;padding:22px}
.card h1{margin:0 0 4px;font-size:22px}.card p{margin:0 0 16px;color:var(--mute)}
.tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tpl{background:#f3f3f4;border:1px solid var(--line);border-radius:2px;padding:10px;text-align:left;cursor:pointer}
.tpl:hover,.tpl.on{border-color:var(--ink);background:var(--accsoft)}
.tpl svg{width:100%;height:70px;display:block;margin-bottom:8px}.tpl b{display:block}.tpl span{color:var(--mute);font-size:12px}
.mrow{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;align-items:center}.mrow .row{margin:0;grid-template-columns:auto 130px;gap:8px}
.hm{display:none}
.hint{margin:0;color:var(--mute);font-size:13px}
.teinput{user-select:text;-webkit-user-select:text}
.seg{display:flex;gap:4px}.seg button{flex:1;border:1px solid var(--line);background:#f3f3f4;border-radius:2px;padding:3px 0;cursor:pointer}
.seg button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.teinput{position:absolute;border:1px dashed #000;background:rgba(255,255,255,.85);outline:none;padding:0 2px;line-height:1.2;color:#000;z-index:3;margin:0}
.card.exp{width:min(820px,100%)}.prev{background:var(--bg);padding:16px;display:grid;place-items:center;max-height:55vh;overflow:auto}
.prev img{max-width:100%;max-height:50vh;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.2)}.ok{margin:12px 0 0!important;color:var(--ink)!important}
.mnote{display:none}
@media (max-width:760px){
  #app{display:block;height:auto;min-height:100vh}
  #app>*:not(.mnote){display:none!important}
  .mnote{display:grid;place-items:center;min-height:100vh;padding:24px;text-align:center}
  .mnote h2{margin:0 0 8px;font-size:22px}.mnote p{color:var(--mute);margin:0 0 16px}
  .mnote .btn{display:inline-block;text-decoration:none}
}
`;