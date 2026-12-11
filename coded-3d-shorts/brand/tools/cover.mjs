// A film's cover / thumbnail, 1080×1920, in the channel's style: a clean frame from the film (no captions or tags),
// a small channel badge and a 1–3 line title. Everything that matters sits between y 250 and y 1000, inside the
// centre 3:4 crop that Instagram and TikTok show on the profile grid (y 240–1680) and above the app buttons.
//
//   node brand/tools/cover.mjs --channel engineering --frame out/cover/0041.000.png \
//        --title "Why towers|are built|to *sway*" --out engineering/skyscraper/cover.jpg [--kicker "c. AD 40"] [--check out/cover-check.png]
//
// "|" breaks a line, *word* is the highlight colour. Titles are set in capitals.
import path from "node:path";
import { PAL, MARK, svgDoc, render, done, dataURL } from "./lib.mjs";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ch = opt("--channel");
const frame = opt("--frame");
const title = opt("--title");
const out = opt("--out");
const kicker = opt("--kicker", "");
const check = opt("--check", "");
if (!PAL[ch] || !frame || !title || !out) {
  console.error('usage: cover.mjs --channel engineering|wildlife|history --frame <png> --title "Line|line *hi*" --out cover.jpg [--kicker TEXT] [--check preview.png]');
  process.exit(2);
}
const P = PAL[ch];
const W = 1080, H = 1920;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const lines = title.split("|").map((l) => l.trim().toUpperCase());
const hiCol = { engineering: P.gold, wildlife: P.cyan, history: P.red }[ch];
const baseCol = { engineering: "#ffffff", wildlife: P.cream, history: P.ink }[ch];
const fmt = (l) => esc(l).replace(/\*(.+?)\*/g, `<span class="hi">$1</span>`);

function badge() {
  const mark = svgDoc(MARK[ch](), 800, 800).replace('width="800" height="800"', 'width="62" height="62"');
  const font = ch === "history" ? "800 30px/1 Cinzel" : "800 30px/1 Poppins";
  const bg = { engineering: "#ffffff", wildlife: P.cream, history: P.plaque }[ch];
  return `<div style="position:absolute;left:0;right:0;top:250px;display:flex;justify-content:center">
    <div style="display:flex;align-items:center;gap:14px;background:${bg};border:5px solid ${P.ink};border-radius:${ch === "history" ? 6 : 999}px;padding:7px 26px 7px 8px;font:${font};letter-spacing:${ch === "history" ? "0.06em" : "0.01em"};color:${P.ink}">
      <div style="width:62px;height:62px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 3px ${P.ink}">${mark}</div>${esc(P.name.toUpperCase())}</div></div>`;
}

function titleBlock() {
  if (ch === "history") {
    // a limestone tablet with swallowtail ends; Cinzel, ink with the highlight in red
    const k = kicker ? `<div style="display:inline-block;margin-bottom:18px;font:800 40px/1 Cinzel;letter-spacing:0.06em;color:${P.ink};background:${P.plaque};border:5px solid ${P.ink};padding:12px 38px;clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%)">${esc(kicker.toUpperCase())}</div><br>` : "";
    return `<div style="position:absolute;left:0;right:0;top:352px;text-align:center">${k}
      <div style="display:inline-block;max-width:980px;background:${P.plaque};border:7px solid ${P.ink};box-shadow:inset 0 0 0 10px ${P.plaque}, inset 0 0 0 13px ${P.ink}, 0 12px 0 rgba(75,53,38,0.25);padding:34px 70px 30px;clip-path:polygon(0 0,100% 0,96.5% 50%,100% 100%,0 100%,3.5% 50%)">
        ${lines.map((l) => `<div data-fit style="font:900 104px/1.12 Cinzel;letter-spacing:0.03em;color:${baseCol};white-space:nowrap">${fmt(l)}</div>`).join("")}
      </div></div>`;
  }
  const sw = 26;
  const one = (l, stroke) => `<div data-fit class="${stroke ? "st" : ""}" style="font:900 134px/1.02 Poppins;letter-spacing:0.005em;white-space:nowrap;${stroke ? `-webkit-text-stroke:${sw}px ${P.ink};color:${P.ink}` : `color:${baseCol}`}">${fmt(l)}</div>`;
  const kick = kicker ? `<div style="font:800 44px/1 Poppins;color:${P.ink};background:${hiCol};border:5px solid ${P.ink};border-radius:999px;display:inline-block;padding:10px 28px;margin-bottom:22px">${esc(kicker)}</div>` : "";
  return `<div data-max="960" style="position:absolute;left:60px;width:960px;top:360px;text-align:center">${kick}
    <div style="position:relative">
      <div style="position:absolute;left:0;right:0;top:10px;opacity:0.3">${lines.map((l) => one(l, true)).join("")}</div>
      <div style="position:absolute;left:0;right:0;top:0">${lines.map((l) => one(l, true)).join("")}</div>
      <div style="position:relative">${lines.map((l) => one(l, false)).join("")}</div>
    </div></div>`;
}

const scrim = ch === "history" ? "" :
  `<div style="position:absolute;left:0;top:0;width:${W}px;height:1150px;background:linear-gradient(${ch === "wildlife" ? "rgba(20,51,58,0.45)" : "rgba(29,30,34,0.28)"},rgba(0,0,0,0))"></div>`;

const css = `.hi{color:${hiCol}} .st .hi{color:${P.ink}}`;
const FIT = `<script>window.__fit = () => {
  for (const el of document.querySelectorAll('[data-fit]')) {
    el.style.display = 'block';
    let s = parseFloat(getComputedStyle(el).fontSize);
    const max = ${ch === "history" ? 840 : 960};
    const wOf = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
    while (wOf() > max && s > 20) { s *= 0.97; el.style.fontSize = s + 'px'; }
  }
  // keep the stroke layers the same size as the fill layer
  const groups = {};
  for (const el of document.querySelectorAll('[data-fit]')) { const k = el.textContent; (groups[k] ||= []).push(el); }
  for (const g of Object.values(groups)) { const m = Math.min(...g.map((e) => parseFloat(e.style.fontSize || getComputedStyle(e).fontSize))); for (const e of g) e.style.fontSize = m + 'px'; }
};</script>`;

const body = `<img src="${dataURL(frame)}" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover">
  ${scrim}${badge()}${titleBlock()}${FIT}`;
await render({ body, css, width: W, height: H, out, quality: 90 });

if (check) {
  // the cover, its 3:4 grid crop and the 1:1 crop side by side, to check nothing important is cut
  const img = dataURL(out);
  const b = `<div style="position:absolute;inset:0;background:#2a2a2e"></div>
    <img src="${img}" style="position:absolute;left:20px;top:20px;width:540px;height:960px">
    <div style="position:absolute;left:580px;top:140px;width:540px;height:720px;overflow:hidden"><img src="${img}" style="position:absolute;left:0;top:-120px;width:540px;height:960px"></div>
    <div style="position:absolute;left:1140px;top:230px;width:540px;height:540px;overflow:hidden;border-radius:12px"><img src="${img}" style="position:absolute;left:0;top:-210px;width:540px;height:960px"></div>`;
  await render({ body: b, width: 1700, height: 1000, out: check });
}
await done();
console.log(out + (check ? `, check: ${check}` : ""));
