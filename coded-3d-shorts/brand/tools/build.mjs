// Build a channel's brand kit into <channel>/brand/:
//   logo.svg, logo.png (800×800, profile picture for YouTube, TikTok, Instagram and X),
//   banner-youtube.png (2560×1440, text inside YouTube's 1546×423 safe area),
//   header-x.png (1500×500, nothing important in the bottom-left where the profile picture sits).
// Usage: node brand/tools/build.mjs [engineering|wildlife|history ...]   (default: all three)
import fs from "node:fs";
import path from "node:path";
import { ROOT, PAL, MARK, svgDoc, render, done, dataURL } from "./lib.mjs";

const TEXT = {
  engineering: {
    words: [["LOAD", "white"], ["BEARING", "gold"]], tagline: "How giant things stay standing.",
    pill: "A new 3D short every day",
  },
  wildlife: {
    words: [["WILD", "cream"], ["INSIDE", "cyan"]], tagline: "X-ray nature's toughest survivors.",
    pill: "A new 3D short every day",
  },
  history: {
    words: [["BEFORE", "ink"], ["ENGINES", "red"]], tagline: "How people did impossible things without machines.",
    pill: "A new 3D short every day",
  },
};

// stroked display text: a stroke layer under a fill layer (works for any font)
function stroked(words, ch, size) {
  const P = PAL[ch];
  if (ch === "history") {
    const w = words.map(([t, c]) => `<span style="color:${c === "red" ? P.red : P.ink}">${t}</span>`).join(" ");
    return `<div data-fit class="word" style="font:900 ${size}px/1 Cinzel;letter-spacing:0.04em;white-space:nowrap">${w}</div>`;
  }
  const col = { white: "#ffffff", gold: PAL.engineering.gold, cream: PAL.wildlife.cream, cyan: PAL.wildlife.cyan };
  const sw = Math.round(size * 0.2);
  const inner = (stroke) => words.map(([t, c]) => `<span style="${stroke ? `-webkit-text-stroke:${sw}px ${P.ink};color:${P.ink}` : `color:${col[c]}`}">${t}</span>`).join(" ");
  return `<div data-fit class="word" style="position:relative;font:900 ${size}px/1.05 Poppins;letter-spacing:0.01em;white-space:nowrap">
    <div style="position:absolute;left:0;top:0;transform:translate(0,${Math.round(size * 0.06)}px);opacity:0.25">${inner(true)}</div>
    <div style="position:absolute;left:0;top:0">${inner(true)}</div><div style="position:relative">${inner(false)}</div></div>`;
}

function tagline(ch, size) {
  const P = PAL[ch];
  if (ch === "history") return `<div data-fit style="font:italic 700 ${size}px/1.2 'Playfair Display';color:${P.ink};white-space:nowrap">${TEXT[ch].tagline}</div>`;
  if (ch === "wildlife") return `<div data-fit style="font:800 ${size}px/1.2 Poppins;color:${P.ink};white-space:nowrap">${TEXT[ch].tagline}</div>`;
  return `<div data-fit style="font:800 ${size}px/1.2 Poppins;color:${P.ink};white-space:nowrap">${TEXT[ch].tagline}</div>`;
}

function pill(ch, size) {
  const P = PAL[ch];
  const t = TEXT[ch].pill;
  if (ch === "history")
    return `<div style="display:inline-block;font:800 ${size}px/1 Cinzel;letter-spacing:0.06em;color:${P.ink};background:${P.plaque};border:${Math.round(size * 0.12)}px solid ${P.ink};padding:${size * 0.4}px ${size * 0.9}px;clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)">${t.toUpperCase()}</div>`;
  if (ch === "wildlife")
    return `<div style="display:inline-block;font:800 ${size}px/1 Poppins;color:${P.teal};background:${P.cyan};border:${Math.round(size * 0.12)}px solid ${P.ink};border-radius:999px;padding:${size * 0.38}px ${size * 0.8}px">${t}</div>`;
  return `<div style="display:inline-block;font:800 ${size}px/1 Poppins;color:${P.ink};background:${P.gold};border:${Math.round(size * 0.12)}px solid ${P.ink};border-radius:999px;padding:${size * 0.38}px ${size * 0.8}px">${t}</div>`;
}

// backgrounds as SVG (w×h)
function backdrop(ch, w, h, { split = 0.68 } = {}) {
  const P = PAL[ch];
  if (ch === "engineering") {
    let grid = "";
    for (let x = 0; x <= w; x += 80) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
    for (let y = 0; y <= h; y += 80) grid += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
    const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#ffffff" stroke="${P.ink}" stroke-width="6"><path d="M0 60 h220 a40 40 0 0 0 -30 -66 a55 55 0 0 0 -100 -18 a45 45 0 0 0 -80 30 a32 32 0 0 0 -10 54 z"/></g>`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6effb"/><stop offset="1" stop-color="${P.sky}"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#bg)"/><g stroke="#ffffff" stroke-width="2" opacity="0.45">${grid}</g>
      ${w > 2000 ? cloud(140, 170, 1.3) + cloud(2150, 230, 1.1) + cloud(1100, 1180, 1.2) + cloud(300, 1150, 0.9) + cloud(1900, 1130, 1.0) : cloud(60, 40, 0.55) + cloud(1280, 400, 0.5)}
    </svg>`;
  }
  if (ch === "wildlife") {
    const sx = Math.round(w * split);
    const dunes = `<path d="M0 ${h * 0.78} C ${w * 0.15} ${h * 0.7} ${w * 0.3} ${h * 0.74} ${w * 0.45} ${h * 0.8} S ${w * 0.75} ${h * 0.72} ${w} ${h * 0.79} V ${h} H 0 Z" fill="#e8c690" stroke="${P.ink}" stroke-width="4"/>
      <path d="M0 ${h * 0.88} C ${w * 0.2} ${h * 0.83} ${w * 0.4} ${h * 0.9} ${w * 0.6} ${h * 0.86} S ${w * 0.85} ${h * 0.84} ${w} ${h * 0.9} V ${h} H 0 Z" fill="#d9a86e" stroke="${P.ink}" stroke-width="4"/>`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sandHi}"/><stop offset="1" stop-color="${P.sandLo}"/></linearGradient>
        <radialGradient id="xr" cx="60%" cy="50%" r="70%"><stop offset="0" stop-color="#1f525b"/><stop offset="1" stop-color="${P.teal}"/></radialGradient>
        <clipPath id="L"><rect width="${sx}" height="${h}"/></clipPath><clipPath id="R"><rect x="${sx}" width="${w - sx}" height="${h}"/></clipPath></defs>
      <g clip-path="url(#L)"><rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="${w * 0.12}" cy="${h * 0.2}" r="${h * 0.09}" fill="#fff4d6"/>${dunes}</g>
      <g clip-path="url(#R)"><rect width="${w}" height="${h}" fill="url(#xr)"/><g opacity="0.5">${dunes.replaceAll("#e8c690", "none").replaceAll("#d9a86e", "none").replaceAll(P.ink, P.rim)}</g></g>
      <rect x="${sx - 12}" width="24" height="${h}" fill="${P.scan}" opacity="0.35"/><rect x="${sx - 4}" width="8" height="${h}" fill="#fff"/>
    </svg>`;
  }
  // history: parchment, grain, a faint contour map, a ruled border
  let contours = "";
  for (let i = 0; i < 7; i++) contours += `<ellipse cx="${w * 0.16}" cy="${h * 0.62}" rx="${w * 0.03 + i * w * 0.025}" ry="${h * 0.05 + i * h * 0.045}" transform="rotate(-12 ${w * 0.16} ${h * 0.62})"/>`;
  for (let i = 0; i < 6; i++) contours += `<ellipse cx="${w * 0.86}" cy="${h * 0.36}" rx="${w * 0.025 + i * w * 0.022}" ry="${h * 0.04 + i * h * 0.05}" transform="rotate(18 ${w * 0.86} ${h * 0.36})"/>`;
  const b = Math.round(Math.min(w, h) * 0.035);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0">
    <defs><radialGradient id="pg" cx="50%" cy="50%" r="72%"><stop offset="0.5" stop-color="${P.paper}"/><stop offset="1" stop-color="${P.paperLo}"/></radialGradient>
      <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.29  0 0 0 0 0.21  0 0 0 0 0.15  0 0 0 0.10 0"/></filter></defs>
    <rect width="${w}" height="${h}" fill="url(#pg)"/><rect width="${w}" height="${h}" filter="url(#gr)"/>
    <g fill="none" stroke="${P.ink}" stroke-width="3" opacity="0.18">${contours}</g>
    <path d="M ${w * 0.1} ${h * 0.9} C ${w * 0.3} ${h * 0.82} ${w * 0.5} ${h * 0.95} ${w * 0.7} ${h * 0.86} S ${w * 0.9} ${h * 0.8} ${w} ${h * 0.84}" fill="none" stroke="${P.water}" stroke-width="${Math.max(6, h * 0.012)}" opacity="0.45"/>
    <rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="none" stroke="${P.ink}" stroke-width="${Math.max(3, b * 0.12)}" opacity="0.55"/>
    <rect x="${b * 1.35}" y="${b * 1.35}" width="${w - 2.7 * b}" height="${h - 2.7 * b}" fill="none" stroke="${P.ink}" stroke-width="${Math.max(2, b * 0.05)}" opacity="0.45"/>
  </svg>`;
}

function tile(ch, file, x, y, w, rot) {
  const P = PAL[ch];
  const border = ch === "history" ? `${Math.round(w * 0.035)}px solid ${P.ink}` : `${Math.round(w * 0.04)}px solid ${P.ink}`;
  const radius = ch === "history" ? 4 : Math.round(w * 0.08);
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${Math.round((w * 16) / 9)}px;transform:rotate(${rot}deg);border:${border};border-radius:${radius}px;overflow:hidden;box-shadow:0 ${w * 0.05}px 0 rgba(0,0,0,0.18);background:url('${dataURL(file)}') center/cover"></div>`;
}

// shrink [data-fit] text to its parent's data-max width; lib.render calls it once the fonts are loaded
const FIT = `<script>
window.__fit = () => { for (const el of document.querySelectorAll('[data-fit]')) {
  const max = +(el.parentElement.dataset.max || el.parentElement.clientWidth);
  el.style.display = 'inline-block';
  let s = parseFloat(getComputedStyle(el).fontSize);
  while (el.getBoundingClientRect().width > max && s > 8) { s *= 0.97; el.style.fontSize = s + 'px'; }
} };</script>`;

function mark(ch, size, ring = true) {
  const P = PAL[ch];
  const svg = svgDoc(MARK[ch](), 800, 800).replace('width="800" height="800"', `width="${size}" height="${size}"`);
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;${ring ? `box-shadow:0 0 0 ${Math.round(size * 0.025)}px ${P.ink}` : ""}">${svg}</div>`;
}

async function build(ch) {
  const dir = path.join(ROOT, ch, "brand");
  fs.mkdirSync(dir, { recursive: true });
  const stills = fs.readdirSync(path.join(dir, "stills")).filter((f) => f.endsWith(".jpg")).sort().map((f) => path.join(dir, "stills", f));

  // logo
  fs.writeFileSync(path.join(dir, "logo.svg"), svgDoc(MARK[ch]()));
  await render({ body: svgDoc(MARK[ch]()), width: 800, height: 800, out: path.join(dir, "logo.png") });

  // YouTube banner 2560×1440; safe area x 507–2053, y 508–932
  {
    const W = 2560, H = 1440;
    const textCol = ch === "history" ? "" : "";
    const [a, b, c, d] = [stills[0], stills[1], stills[2], stills[stills.length - 1]];
    const body = `${backdrop(ch, W, H, { split: 0.79 })}
      ${tile(ch, a, 70, 560, 190, -5)}${tile(ch, b, 285, 530, 190, 3)}
      ${tile(ch, c, 2090, 530, 190, -3)}${tile(ch, d, 2305, 560, 190, 5)}
      <div style="position:absolute;left:560px;top:570px">${mark(ch, 300)}</div>
      <div data-max="1110" style="position:absolute;left:910px;top:575px;width:1110px">
        ${stroked(TEXT[ch].words, ch, 150)}
        <div data-max="1110" style="margin-top:${ch === "history" ? 26 : 18}px">${tagline(ch, 60)}</div>
        <div style="margin-top:28px">${pill(ch, 38)}</div>
      </div>${textCol}${FIT}`;
    await render({ body, width: W, height: H, out: path.join(dir, "banner-youtube.png") });
  }

  // X header 1500×500: text centre-right, three stills on the right, the bottom-left kept for the profile picture
  {
    const W = 1500, H = 500;
    const body = `${backdrop(ch, W, H, { split: 0.705 })}
      ${tile(ch, stills[0], 1080, 92, 118, -4)}${tile(ch, stills[2], 1215, 78, 118, 2)}${tile(ch, stills[stills.length - 1], 1350, 92, 118, 5)}
      <div data-max="600" style="position:absolute;left:430px;top:110px;width:600px">
        ${stroked(TEXT[ch].words, ch, 96)}
        <div data-max="600" style="margin-top:14px">${tagline(ch, 34)}</div>
        <div style="margin-top:20px">${pill(ch, 24)}</div>
      </div>${FIT}`;
    await render({ body, width: W, height: H, out: path.join(dir, "header-x.png") });
  }
  console.log(`${ch}: logo.svg, logo.png, banner-youtube.png, header-x.png -> ${path.relative(ROOT, dir)}`);
}

const chans = process.argv.slice(2).length ? process.argv.slice(2) : ["engineering", "wildlife", "history"];
for (const ch of chans) await build(ch);
await done();
