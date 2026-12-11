// Shared helpers for the brand kit: fonts, palettes, the three channel marks, and an HTML → PNG/JPG renderer.
// Run from anywhere: paths are resolved from this file.
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BRAND = path.resolve(HERE, "..");
export const ROOT = path.resolve(BRAND, "..");
const FONTS = path.join(BRAND, "fonts");

export function fontCSS() {
  const f = (family, file, weight, style = "normal") =>
    `@font-face{font-family:'${family}';src:url('file://${path.join(FONTS, file)}') format('woff2');font-weight:${weight};font-style:${style};}`;
  return [
    f("Poppins", "poppins-latin-600-normal.woff2", 600),
    f("Poppins", "poppins-latin-800-normal.woff2", 800),
    f("Poppins", "poppins-latin-900-normal.woff2", 900),
    f("Cinzel", "cinzel-latin-700-normal.woff2", 700),
    f("Cinzel", "cinzel-latin-800-normal.woff2", 800),
    f("Cinzel", "cinzel-latin-900-normal.woff2", 900),
    f("Playfair Display", "playfair-display-latin-700-normal.woff2", 700),
    f("Playfair Display", "playfair-display-latin-900-normal.woff2", 900),
    f("Playfair Display", "playfair-display-latin-700-italic.woff2", 700, "italic"),
  ].join("\n");
}

// ---------- palettes (the films' own colours) ----------
export const PAL = {
  engineering: {
    name: "Load Bearing", ink: "#1d1e22", sky: "#a9d9f2", skyHi: "#d4eefa", gold: "#f2c14e", goldHi: "#f9dc8c",
    goldLo: "#d6a238", red: "#e63946", white: "#ffffff", cream: "#ffffff",
  },
  wildlife: {
    name: "Wild Inside", ink: "#3a2a1f", sand: "#f6d9ae", sandHi: "#fbe8c8", sandLo: "#efbd83", coat: "#c4834a",
    coatHi: "#dba06a", coatLo: "#a66d3d", teal: "#14333a", ghost: "#1c4f59", rim: "#9efaff", cyan: "#5ce1e6",
    cyanHi: "#b6fbff", scan: "#bfffff", cream: "#fff6e5", heat: "#ff8a3d",
  },
  history: {
    name: "Before Engines", ink: "#4b3526", paper: "#efe3c8", paperLo: "#dfcaa2", stone: "#e4d4ad", stone2: "#d9c7a0",
    stoneLo: "#c4ad84", red: "#a33b24", redHi: "#c4452c", water: "#5f9ea0", waterHi: "#86bdb8", olive: "#8f9c5e",
    cream: "#fff6e5", plaque: "#e8d9b5", tunic: "#b33a2e",
  },
};

// ---------- marks (800 × 800 user space, everything inside the circle r ≈ 340) ----------

// Load Bearing: a steel I-beam with a red load arrow pressing on it.
export function markEngineering({ bg = true } = {}) {
  const P = PAL.engineering;
  const ink = P.ink, sw = 18;
  // front face of the I (x0..x1, flange thickness ft, web width ww), extrusion d up-right
  const x0 = 206, x1 = 566, yT = 306, yB = 636, ft = 80, ww = 112, cx = (x0 + x1) / 2;
  const d = [56, -46];
  const I = [
    [x0, yT], [x1, yT], [x1, yT + ft], [cx + ww / 2, yT + ft], [cx + ww / 2, yB - ft], [x1, yB - ft], [x1, yB],
    [x0, yB], [x0, yB - ft], [cx - ww / 2, yB - ft], [cx - ww / 2, yT + ft], [x0, yT + ft],
  ];
  const pts = (a, o = [0, 0]) => a.map(([x, y]) => `${x + o[0]},${y + o[1]}`).join(" ");
  const quad = (a, b, fill) =>
    `<polygon points="${pts([a, b, [b[0] + d[0], b[1] + d[1]], [a[0] + d[0], a[1] + d[1]]])}" fill="${fill}" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  // visible side faces for an up-right extrusion: tops of edges facing up, rights of edges facing right
  const faces = [
    quad([x0, yB - ft], [cx - ww / 2, yB - ft], P.goldHi),      // top of bottom flange (left part, mostly hidden)
    quad([x0, yT], [x1, yT], P.goldHi),                         // top of top flange
    quad([x1, yT], [x1, yT + ft], P.goldLo),                    // right of top flange
    quad([cx + ww / 2, yT + ft], [cx + ww / 2, yB - ft], P.goldLo), // right of web
    quad([cx + ww / 2, yB - ft], [x1, yB - ft], P.goldHi),      // top of bottom flange (right part)
    quad([x1, yB - ft], [x1, yB], P.goldLo),                    // right of bottom flange
  ].join("");
  const front = `<polygon points="${pts(I)}" fill="${P.gold}" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  // highlight strip on the front of the top flange
  const shine = `<rect x="${x0 + 22}" y="${yT + 14}" width="${x1 - x0 - 44}" height="14" rx="7" fill="${P.goldHi}"/>` +
    `<rect x="${cx - ww / 2 + 16}" y="${yT + ft + 14}" width="14" height="${yB - yT - 2 * ft - 28}" rx="7" fill="${P.goldHi}" opacity="0.8"/>`;
  // load arrow
  const ax = cx + d[0] / 2, ay0 = 84, ay1 = yT + d[1] - 20, hw = 74, sh = 32;
  const arrow = `<polygon points="${ax - sh},${ay0} ${ax + sh},${ay0} ${ax + sh},${ay1 - 70} ${ax + hw},${ay1 - 70} ${ax},${ay1} ${ax - hw},${ay1 - 70} ${ax - sh},${ay1 - 70}"
      fill="${P.red}" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/>
    <rect x="${ax - sh + 12}" y="${ay0 + 14}" width="12" height="${ay1 - ay0 - 100}" rx="6" fill="#ff7b86"/>`;
  // small strain ticks either side of the arrow tip
  const ticks = [[-1], [1]].map(([s]) =>
    `<path d="M ${ax + s * 112} ${ay1 - 10} l ${s * 34} -16 M ${ax + s * 104} ${ay1 + 22} l ${s * 40} 0" stroke="${ink}" stroke-width="12" stroke-linecap="round"/>`).join("");
  const shadow = `<ellipse cx="${cx + 20}" cy="${yB + 34}" rx="230" ry="26" fill="${ink}" opacity="0.16"/>`;
  const back = bg ? `<defs><radialGradient id="lbg" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="${P.skyHi}"/><stop offset="1" stop-color="${P.sky}"/></radialGradient></defs>
    <rect width="800" height="800" fill="url(#lbg)"/>` : "";
  return `${back}${shadow}${faces}${front}${shine}${arrow}`;
}

// Wild Inside: a paw print split down the middle by the scan line: warm skin on the left, X-ray on the right
// (ghost skin with a cyan rim and the glowing bones inside), on sand | dark teal.
export function markWildlife({ bg = true } = {}) {
  const P = PAL.wildlife;
  const ink = P.ink, sw = 16, sx = 400;
  const toes = [
    { cx: 252, cy: 330, rx: 58, ry: 76, rot: -24 },
    { cx: 350, cy: 236, rx: 60, ry: 80, rot: -8 },
    { cx: 450, cy: 236, rx: 60, ry: 80, rot: 8 },
    { cx: 548, cy: 330, rx: 58, ry: 76, rot: 24 },
  ];
  const pad = "M 400 404 C 462 404 510 440 546 492 C 588 552 592 610 552 634 C 512 656 476 628 442 634 C 422 638 412 652 400 652 C 388 652 378 638 358 634 C 324 628 288 656 248 634 C 208 610 212 552 254 492 C 290 440 338 404 400 404 Z";
  const toe = (t, fill, extra = "") =>
    `<ellipse cx="${t.cx}" cy="${t.cy}" rx="${t.rx}" ry="${t.ry}" transform="rotate(${t.rot} ${t.cx} ${t.cy})" fill="${fill}" ${extra}/>`;
  const shapes = (fill, extra) => toes.map((t) => toe(t, fill, extra)).join("") + `<path d="${pad}" fill="${fill}" ${extra}/>`;
  const bone = (x1, y1, x2, y2, w) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="${w + 12}" stroke-linecap="round"/>` +
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${P.cyan}" stroke-width="${w}" stroke-linecap="round"/>` +
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${P.cyanHi}" stroke-width="${w * 0.3}" stroke-linecap="round" transform="translate(-3 -3)"/>`;
  // right-hand bones only (the left half is skin): two metacarpals and the toe bones, plus a carpal knuckle
  const bones = [
    bone(418, 600, 440, 372, 28), bone(470, 600, 520, 420, 28),
    bone(444, 318, 452, 190, 24), bone(530, 386, 560, 288, 24),
    bone(404, 520, 476, 520, 20),
  ].join("");
  const defs = `<clipPath id="wl"><rect width="${sx}" height="800"/></clipPath><clipPath id="wr"><rect x="${sx}" width="${800 - sx}" height="800"/></clipPath>`;
  const back = bg ? `<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sandHi}"/><stop offset="1" stop-color="${P.sandLo}"/></linearGradient>
      <radialGradient id="wdark" cx="30%" cy="45%" r="80%"><stop offset="0" stop-color="#1f525b"/><stop offset="1" stop-color="${P.teal}"/></radialGradient></defs>
    <rect width="${sx}" height="800" fill="url(#wsky)"/><rect x="${sx}" width="${800 - sx}" height="800" fill="url(#wdark)"/>` : "";
  const skin = `<g clip-path="url(#wl)">${shapes(ink, `stroke="${ink}" stroke-width="${sw * 2}"`)}${shapes(P.coat, "")}
    ${toes.map((t) => `<ellipse cx="${t.cx - 12}" cy="${t.cy - 22}" rx="${t.rx * 0.4}" ry="${t.ry * 0.32}" transform="rotate(${t.rot} ${t.cx} ${t.cy})" fill="${P.coatHi}"/>`).join("")}
    <path d="M 270 520 C 300 470 340 446 384 440" stroke="${P.coatHi}" stroke-width="22" fill="none" stroke-linecap="round"/></g>`;
  const ghost = `<g clip-path="url(#wr)">${shapes(P.rim, `stroke="${P.rim}" stroke-width="${sw * 2 + 4}"`)}${shapes(P.ghost, "")}${bones}</g>`;
  const scan = `<rect x="${sx - 10}" y="0" width="20" height="800" fill="${P.scan}" opacity="0.35"/><rect x="${sx - 4}" y="0" width="8" height="800" fill="#ffffff"/>`;
  return `${back}<defs>${defs}</defs>${skin}${ghost}${scan}`;
}

// Before Engines: a Roman aqueduct arch, voussoirs outlined in sepia, a red keystone, water running on top.
export function markHistory({ bg = true } = {}) {
  const P = PAL.history;
  const ink = P.ink, sw = 14;
  const cx = 400, cy = 470, rIn = 100, rOut = 188, n = 9;
  const vous = [];
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI - (i * Math.PI) / n, a1 = Math.PI - ((i + 1) * Math.PI) / n;
    const p = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const [A, B, C, D] = [p(rIn, a0), p(rOut, a0), p(rOut, a1), p(rIn, a1)];
    const key = i === (n - 1) / 2;
    const fill = key ? P.redHi : i % 2 ? P.stone : P.stone2;
    vous.push(`<path d="M ${A} L ${B} A ${rOut} ${rOut} 0 0 1 ${C} L ${D} A ${rIn} ${rIn} 0 0 0 ${A} Z" fill="${fill}" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/>`);
    if (key) vous.push(`<path d="M ${p(rIn + 14, a0 - 0.05)} L ${p(rOut - 16, a0 - 0.05)}" stroke="#e0705a" stroke-width="10" stroke-linecap="round"/>`);
  }
  // spandrel wall behind the ring, piers, channel on top
  const wall = `<rect x="${cx - rOut - 18}" y="${cy - rOut - 6}" width="${2 * rOut + 36}" height="${rOut + 6}" fill="${P.stoneLo}" stroke="${ink}" stroke-width="${sw}"/>`;
  const pierL = `<rect x="${cx - rOut - 18}" y="${cy - 2}" width="${rOut - rIn + 18}" height="168" fill="${P.stone2}" stroke="${ink}" stroke-width="${sw}"/>`;
  const pierR = `<rect x="${cx + rIn}" y="${cy - 2}" width="${rOut - rIn + 18}" height="168" fill="${P.stone}" stroke="${ink}" stroke-width="${sw}"/>`;
  const joints = [cy + 52, cy + 108].map((y) =>
    `<line x1="${cx - rOut - 18}" y1="${y}" x2="${cx - rIn}" y2="${y}" stroke="${ink}" stroke-width="9"/><line x1="${cx + rIn}" y1="${y}" x2="${cx + rOut + 18}" y2="${y}" stroke="${ink}" stroke-width="9"/>`).join("") +
    `<line x1="${cx - rOut + 30}" y1="${cy + 52}" x2="${cx - rOut + 30}" y2="${cy + 108}" stroke="${ink}" stroke-width="8"/><line x1="${cx + rOut - 30}" y1="${cy + 108}" x2="${cx + rOut - 30}" y2="${cy + 166}" stroke="${ink}" stroke-width="8"/>`;
  const chTop = cy - rOut - 64;
  const channel = `<rect x="${cx - rOut - 40}" y="${chTop}" width="${2 * rOut + 80}" height="60" rx="4" fill="${P.stone}" stroke="${ink}" stroke-width="${sw}"/>
    <rect x="${cx - rOut - 26}" y="${chTop - 24}" width="${2 * rOut + 52}" height="26" fill="${P.water}" stroke="${ink}" stroke-width="${sw}"/>
    <path d="M ${cx - rOut - 6} ${chTop - 12} q 18 -8 36 0 t 36 0 M ${cx - 20} ${chTop - 12} q 18 -8 36 0 t 36 0 M ${cx + rOut - 100} ${chTop - 12} q 18 -8 36 0 t 36 0" stroke="${P.waterHi}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const ground = `<path d="M 150 ${cy + 166} L 650 ${cy + 166}" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round"/>
    <path d="M ${cx - rIn + 10} ${cy + 150} q 25 -9 50 0 t 50 0 t 50 0" stroke="${P.water}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  const back = bg ? `<defs><radialGradient id="hbg" cx="50%" cy="46%" r="64%"><stop offset="0.55" stop-color="${P.paper}"/><stop offset="1" stop-color="${P.paperLo}"/></radialGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.29  0 0 0 0 0.21  0 0 0 0 0.15  0 0 0 0.09 0"/></filter></defs>
    <rect width="800" height="800" fill="url(#hbg)"/><rect width="800" height="800" filter="url(#grain)"/>` : "";
  return `${back}${wall}${pierL}${pierR}${joints}${vous.join("")}${channel}${ground}`;
}

export const MARK = { engineering: markEngineering, wildlife: markWildlife, history: markHistory };
export const svgDoc = (inner, w = 800, h = 800) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;

// ---------- renderer ----------
let _browser = null;
async function browser() {
  if (_browser) return _browser;
  let chromium;
  // the container's global Playwright resolves through require (NODE_PATH), not through ESM import
  try { ({ chromium } = createRequire(import.meta.url)("playwright")); }
  catch {
    const req = createRequire(path.join(process.cwd(), "noop.js"));
    const puppeteer = req("puppeteer-core");
    _browser = await puppeteer.launch({ executablePath: "/opt/pw-browsers/chromium", headless: true, args: ["--no-sandbox", "--allow-file-access-from-files"] });
    _browser._pptr = true;
    return _browser;
  }
  _browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  return _browser;
}

// Render an HTML body (absolute layout inside a w×h box) to a PNG or JPG file.
export async function render({ body, css = "", width, height, out, quality = 92, transparent = false }) {
  const b = await browser();
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${fontCSS()}
    html,body{margin:0;padding:0;background:${transparent ? "transparent" : "#000"};}
    #c{position:relative;width:${width}px;height:${height}px;overflow:hidden;}
    ${css}</style></head><body><div id="c">${body}</div></body></html>`;
  const tmp = path.join(BRAND, `.tmp-${process.pid}-${Math.random().toString(36).slice(2)}.html`);
  fs.writeFileSync(tmp, html);
  try {
    const page = b._pptr ? await b.newPage() : await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    if (b._pptr) await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto("file://" + tmp);
    await page.evaluate(async () => { await document.fonts.ready; for (const img of document.images) if (!img.complete) await new Promise((r) => (img.onload = img.onerror = r)); if (window.__fit) window.__fit(); });
    const jpg = /\.jpe?g$/i.test(out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out, type: jpg ? "jpeg" : "png", ...(jpg ? { quality } : {}), omitBackground: transparent && !jpg, clip: { x: 0, y: 0, width, height } });
    await page.close();
  } finally { fs.rmSync(tmp, { force: true }); }
  return out;
}
export async function done() { if (_browser) await _browser.close(); _browser = null; }

// Image file → data URL (so pages never depend on relative paths).
export function dataURL(file) {
  const ext = path.extname(file).slice(1).toLowerCase().replace("jpg", "jpeg");
  return `data:image/${ext};base64,${fs.readFileSync(file).toString("base64")}`;
}
