// Puffs (3D balls of stone dust, water or cream with ink lines), and the 2D overlay in the Before Engines look:
// serif captions, carved plaques for names, the date tablet, parchment labels, marks, seals and the ink wipe.
// Everything here is a function of the time it is given; nothing is remembered between frames.
import * as THREE from "three";
import { toon, mesh, W, H } from "./core.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const backOut = (u, s = 2.2) => { u = clamp(u); const c3 = s + 1; return 1 + c3 * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
export const span = (t, t0, t1) => clamp((t - t0) / (t1 - t0));

// Seeded random: the same seed always gives the same numbers.
export function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// New things arrive scaled up from nothing with a small overshoot.
export const POP = 0.42;
export function pop(t, t0, dur = POP) { return t < t0 ? 0 : backOut((t - t0) / dur); }

// ---------------- puffs ----------------
export function buildPuffs(scene, n = 90) {
  const balls = [];
  for (let i = 0; i < n; i++) {
    const m = mesh(new THREE.SphereGeometry(1, 16, 10), toon(0xffffff));
    m.visible = false;
    scene.add(m);
    balls.push(m);
  }
  const COLS = { white: 0xfff3dc, dust: 0xdcc9a0, water: 0xa9d6d0, leaf: 0x9aa35a, smoke: 0xf1e6cf, ink: 0x6b4c36 };
  return {
    // list: [{ t0, p:[x,y,z], size, n, seed, kind, dur }]
    update(list, st, t) {
      let k = 0;
      for (const f of list) {
        const dur = f.dur ?? 0.7;
        const u = ((f.real ? t : st) - f.t0) / dur;
        if (u < 0 || u >= 1) continue;
        if (f.set && f.set !== list.activeSet) continue;
        const nb = f.n ?? 12;
        for (let i = 0; i < nb && k < balls.length; i++) {
          const s = (f.seed ?? 1) * 97 + i * 13.37;
          const th = hash(s) * Math.PI * 2;
          const ph = Math.acos(lerp(-0.25, 1, hash(s + 1)));
          const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph) * (f.up ?? 1), Math.sin(ph) * Math.sin(th));
          const dist = f.size * (0.35 + 0.75 * hash(s + 2)) * easeOut(u * 1.4);
          const grow = u < 0.22 ? backOut(u / 0.22, 1.6) : 1 - smooth((u - 0.45) / 0.55);
          const r = f.size * (0.28 + 0.26 * hash(s + 3)) * Math.max(0, grow) * (f.ballScale ?? 1);
          if (r <= 0.01) continue;
          const b = balls[k++];
          b.visible = true;
          b.position.set(f.p[0] + dir.x * dist, f.p[1] + dir.y * dist + (f.rise ?? 0.3) * f.size * u, f.p[2] + dir.z * dist);
          b.scale.setScalar(r);
          b.material.uniforms.uColor.value.setHex(COLS[f.kind ?? "white"]);
        }
      }
      for (; k < balls.length; k++) balls[k].visible = false;
    },
  };
}

// ---------------- overlay ----------------
export const INK = "#4b3526";            // sepia ink, for every outline
export const CREAM = "#fff6e5";
export const STONE = "#e8d9b5";          // the limestone of plaques and the date tablet
export const STONE_DARK = "#c9b48a";
export const RED = "#a33b24";            // the painted red of Roman inscriptions
export const TERRA = "#c8693f";
export const OLIVE = "#7d9a3c";
export const WATER = "#5f9ea0";
export const SERIF = "Playfair Display";  // captions and numbers
export const CARVED = "Cinzel";           // inscriptions: the date tablet and the name plaques

function outlined(g, text, x, y, size, fill, stroke = INK, lw = size * 0.2, weight = 900, font = SERIF) {
  g.font = `${weight} ${size}px "${font}"`;
  g.lineJoin = "round";
  g.miterLimit = 2;
  g.lineWidth = lw;
  g.strokeStyle = stroke;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

// Captions: one to three words, lowercase, cream with a sepia outline, just below the middle.
// Each word pops in as it is spoken.
const WEAK = new Set(["a", "the", "to", "of", "and", "its", "in", "into", "with", "so", "it", "your", "an", "on", "for", "at", "is", "can", "but", "then", "by", "up", "as"]);
export function captionGroups(sentence) {
  const tokens = sentence.text.split(/\s+/);
  const ws = sentence.words;
  const punct = ws.map((w, i) => (tokens.length === ws.length ? /[,.;:!?]$/.test(tokens[i]) : false));
  const groups = [];
  let cur = [];
  ws.forEach((w, i) => {
    cur.push({ ...w, i });
    const full = cur.length >= 3;
    if (punct[i] || i === ws.length - 1) { groups.push(cur); cur = []; return; }
    if (full) {
      const last = cur[cur.length - 1];
      if (WEAK.has(last.w.toLowerCase()) && cur.length > 1) { cur.pop(); groups.push(cur); cur = [last]; }
      else { groups.push(cur); cur = []; }
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

export function drawCaption(g, VO, t, holdEnd) {
  let s = null;
  for (let i = 0; i < VO.sentences.length; i++) {
    const a = VO.sentences[i];
    const next = VO.sentences[i + 1];
    const until = next ? next.start - 0.02 : holdEnd;
    if (t >= a.words[0].s - 0.02 && t < until) { s = a; break; }
  }
  if (!s) return;
  const groups = s._groups ?? (s._groups = captionGroups(s));
  let gi = 0;
  for (let i = 0; i < groups.length; i++) if (t >= groups[i][0].s - 0.02) gi = i;
  const grp = groups[gi];
  let size = 74;
  g.textBaseline = "middle";
  g.textAlign = "left";
  // accents stay (Nîmes); punctuation goes
  const words = grp.map((w) => w.w.toLowerCase().replace(/[^\p{L}\p{N}'’°%-]/gu, ""));
  g.font = `900 ${size}px "${SERIF}"`;
  let widths = words.map((w) => g.measureText(w).width);
  let space = size * 0.3;
  let total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  if (total > W - 130) {
    const k = (W - 130) / total;
    size *= k; space *= k; total *= k;
    widths = widths.map((w) => w * k);
  }
  let x = W / 2 - total / 2;
  const y = H * 0.615;
  words.forEach((w, i) => {
    const t0 = grp[i].s - 0.03;
    if (t >= t0) {
      const sc = backOut((t - t0) / 0.16, 2.6);
      g.save();
      g.translate(x + widths[i] / 2, y);
      g.scale(sc, sc);
      outlined(g, w, -widths[i] / 2, 0, size, CREAM, INK, size * 0.22);
      g.restore();
    }
    x += widths[i] + space;
  });
}

// The tabula ansata: a stone tablet with dovetail ears, the frame of every Roman inscription.
function tablet(g, w, h, fill = STONE) {
  const ear = h * 0.42;
  const path = () => {
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(w / 2, -h / 2);
    g.lineTo(w / 2, -h * 0.22);
    g.lineTo(w / 2 + ear, -h * 0.42);
    g.lineTo(w / 2 + ear, h * 0.42);
    g.lineTo(w / 2, h * 0.22);
    g.lineTo(w / 2, h / 2);
    g.lineTo(-w / 2, h / 2);
    g.lineTo(-w / 2, h * 0.22);
    g.lineTo(-w / 2 - ear, h * 0.42);
    g.lineTo(-w / 2 - ear, -h * 0.42);
    g.lineTo(-w / 2, -h * 0.22);
    g.closePath();
  };
  g.save();
  g.translate(0, 7);
  path();
  g.fillStyle = "rgba(75,53,38,0.35)";
  g.fill();
  g.restore();
  path();
  g.fillStyle = fill;
  g.fill();
  g.lineJoin = "round";
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.stroke();
  // the carved inner frame
  g.beginPath();
  g.rect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
  g.lineWidth = 3;
  g.strokeStyle = "rgba(75,53,38,0.55)";
  g.stroke();
}

// Carved letters: a dark cut, then the red paint, one letter at a time.
function carved(g, text, x, y, size, n, color = RED, last = 1) {
  g.font = `800 ${size}px "${CARVED}"`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  const full = g.measureText(text).width;
  let px = x - full / 2;
  for (let i = 0; i < Math.min(n, text.length); i++) {
    const ch = text[i];
    const cw = g.measureText(ch).width;
    const sc = i === n - 1 ? 0.55 + 0.45 * backOut(last, 3) : 1;
    g.save();
    g.translate(px + cw / 2, y);
    g.scale(sc, sc);
    g.fillStyle = "rgba(60,40,26,0.75)";
    g.fillText(ch, -cw / 2 + 2, 3);
    g.fillStyle = color;
    g.fillText(ch, -cw / 2, 0);
    g.restore();
    px += cw;
  }
  return full;
}

// Name plaque: a stone tablet pops onto the thing, and its name is carved in, letter by letter.
export function drawPlaque(g, text, x, y, t, t0, t1) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const size = 58;
  g.font = `800 ${size}px "${CARVED}"`;
  const tw = g.measureText(text).width;
  const w = tw + 70, h = size * 1.75;
  const cx = clamp(x, w / 2 + 60, W - w / 2 - 60);
  const sc = backOut((t - t0) / 0.28) * (0.5 + 0.5 * a);
  const carveDur = Math.max(0.35, Math.min(0.8, (t1 - t0) * 0.55));
  const k = text.length * clamp((t - t0 - 0.12) / carveDur);
  const n = Math.ceil(k);
  g.save();
  g.globalAlpha = clamp(a * 2);
  g.translate(cx, y);
  g.scale(sc, sc);
  tablet(g, w, h);
  if (n > 0) carved(g, text, 0, 4, size, n, RED, k - (n - 1));
  g.restore();
}
// when each letter of a plaque is cut (for the chisel taps)
export function plaqueTaps(text, t0, t1) {
  const carveDur = Math.max(0.35, Math.min(0.8, (t1 - t0) * 0.55));
  const L = [];
  for (let i = 0; i < text.length; i++) if (text[i] !== " ") L.push(t0 + 0.12 + (carveDur * i) / text.length);
  return L;
}

// The date tablet at the top. `steps` is [[t, text], ...]; on a change the old text sinks and the new is carved.
export function drawStamp(g, steps, t) {
  let i = 0;
  for (let k = 0; k < steps.length; k++) if (t >= steps[k][0]) i = k;
  // a step marked instant changes under an ink wipe: no fade, no carving, no bump
  const [ti, text, instant] = steps[i];
  const prev = i > 0 && !instant ? steps[i - 1][1] : null;
  const size = 54;
  g.font = `800 ${size}px "${CARVED}"`;
  const wNew = g.measureText(text).width + 90;
  const wOld = prev ? g.measureText(prev).width + 90 : wNew;
  const u = i > 0 && !instant ? clamp((t - ti) / 0.3) : 1;
  const w = Math.max(300, lerp(wOld, wNew, smooth(u)));
  const h = 104;
  const bump = i > 0 && !instant ? 1 + 0.07 * Math.sin(Math.PI * clamp((t - ti) / 0.25)) : 1;
  const red = /WHAT/.test(text);
  g.save();
  g.translate(W / 2, 262);
  g.scale(bump, bump);
  tablet(g, w, h, red ? "#efd3c0" : STONE);
  if (prev && t - ti < 0.12) {
    const v = (t - ti) / 0.12;
    g.save();
    g.globalAlpha = 1 - v;
    g.translate(0, 18 * v);
    carved(g, prev, 0, 4, size, prev.length, red ? RED : INK);
    g.restore();
  } else {
    const k = i > 0 && !instant ? text.length * clamp((t - ti - 0.1) / 0.3) : text.length;
    const n = Math.ceil(k);
    if (n > 0) carved(g, text, 0, 4, size, n, red ? RED : INK, k - (n - 1));
  }
  g.restore();
}

function circle(g, x, y, r, fill, stroke = INK, lw = 6) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}

// A wax seal with a pictogram: "pump", "gear", "drop" (gravity), "jug". struck: a red stroke across it.
export function drawSeal(g, kind, x, y, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3, 2.6) * (0.6 + 0.4 * a) * (o.scale ?? 1);
  g.save();
  g.globalAlpha = clamp(a * 2);
  g.translate(x, y);
  g.scale(sc, sc);
  g.rotate(o.tilt ?? -0.06);
  // the seal: a wobbly disc
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const an = (i / 40) * Math.PI * 2, r = 118 + 6 * Math.sin(an * 7 + 1.3) + 3 * Math.sin(an * 13);
    i === 0 ? g.moveTo(Math.cos(an) * r, Math.sin(an) * r) : g.lineTo(Math.cos(an) * r, Math.sin(an) * r);
  }
  g.closePath();
  g.fillStyle = o.fill ?? "#f4e8cc";
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = INK;
  g.stroke();
  circle(g, 0, 0, 96, null, "rgba(75,53,38,0.5)", 3);
  picto(g, kind, t - t0);
  if (o.struck) {
    const u = easeOut((t - t0 - 0.25) / 0.22);
    if (u > 0) {
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-84, -84);
      g.lineTo(-84 + 168 * u, -84 + 168 * u);
      g.lineWidth = 30; g.strokeStyle = INK; g.stroke();
      g.lineWidth = 18; g.strokeStyle = RED; g.stroke();
    }
  }
  g.restore();
}

function picto(g, kind, u) {
  g.lineJoin = "round";
  g.lineCap = "round";
  const stroke = (lw = 7, c = INK) => { g.lineWidth = lw; g.strokeStyle = c; g.stroke(); };
  if (kind === "pump") {
    // a hand pump: a post, a spout and a handle
    g.beginPath(); g.roundRect(-26, -40, 40, 100, 8); g.fillStyle = "#8f9aa3"; g.fill(); stroke(7);
    g.beginPath(); g.moveTo(14, -10); g.lineTo(52, -10); g.lineTo(52, 8); stroke(14); g.strokeStyle = "#8f9aa3"; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.moveTo(-6, -40); g.lineTo(-50, -74); stroke(12);
    circle(g, -6, -40, 8, INK, null);
    g.beginPath(); g.moveTo(-46, 60); g.lineTo(34, 60); stroke(9);
  } else if (kind === "gear") {
    g.save();
    g.rotate(u * 1.5);
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, r = i % 2 ? 46 : 62;
      g.lineTo(Math.cos(a0 - 0.12) * r, Math.sin(a0 - 0.12) * r);
      g.lineTo(Math.cos(a0 + 0.12) * r, Math.sin(a0 + 0.12) * r);
    }
    g.closePath();
    g.fillStyle = "#8f9aa3"; g.fill(); stroke(7);
    circle(g, 0, 0, 18, "#f4e8cc", INK, 6);
    g.restore();
  } else if (kind === "drop") {
    // a drop of water and a heavy arrow straight down: gravity
    const dy = 10 * Math.sin(u * 6);
    g.beginPath();
    g.moveTo(-20, -78 + dy);
    g.bezierCurveTo(-8, -58 + dy, 6, -44 + dy, 6, -30 + dy);
    g.arc(-20, -30 + dy, 26, 0, Math.PI);
    g.bezierCurveTo(-46, -44 + dy, -32, -58 + dy, -20, -78 + dy);
    g.closePath();
    g.fillStyle = WATER; g.fill(); stroke(6);
    g.beginPath(); g.moveTo(30, -60); g.lineTo(30, 40); stroke(26); g.strokeStyle = TERRA; g.lineWidth = 14; g.stroke();
    g.beginPath(); g.moveTo(6, 30); g.lineTo(30, 70); g.lineTo(54, 30); g.closePath(); g.fillStyle = TERRA; g.fill(); stroke(6);
  } else if (kind === "jug") {
    // an empty clay jug, tipped up
    g.save();
    g.rotate(0.5 + 0.08 * Math.sin(u * 9));
    g.beginPath();
    g.moveTo(-18, -66); g.lineTo(18, -66); g.lineTo(14, -44);
    g.bezierCurveTo(56, -30, 56, 50, 22, 66); g.lineTo(-22, 66); g.bezierCurveTo(-56, 50, -56, -30, -14, -44);
    g.closePath();
    g.fillStyle = TERRA; g.fill(); stroke(7);
    g.beginPath(); g.moveTo(20, -40); g.bezierCurveTo(70, -40, 70, 10, 40, 14); stroke(9);
    g.restore();
  } else if (kind === "day") {
    // a sun that sets and a moon that rises: a day passing
    const k = (u * 0.8) % 1;
    const sx = Math.cos(Math.PI * (1 - k)) * 56, sy = -Math.sin(Math.PI * k) * 50 + 20;
    g.save();
    g.beginPath(); g.rect(-90, -90, 180, 110); g.clip();
    circle(g, sx, sy, 24, "#f2b84b", INK, 6);
    const mx = Math.cos(Math.PI * (1 - ((k + 0.5) % 1))) * 56, my = -Math.sin(Math.PI * ((k + 0.5) % 1)) * 50 + 20;
    circle(g, mx, my, 20, "#e9e1cf", INK, 6);
    g.restore();
    g.beginPath(); g.moveTo(-80, 22); g.lineTo(80, 22); stroke(8);
  }
}

// A floating label with its number and unit, on a parchment pill.
export function drawLabel(g, text, x, y, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3) * (0.4 + 0.6 * a);
  const size = o.size ?? 56;
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.font = `900 ${size}px "${SERIF}"`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const w = g.measureText(text).width + size * 0.9;
  const h = size * 1.45;
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, h * 0.3);
  g.fillStyle = o.bg ?? "#f6ecd4";
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = o.color ?? INK;
  g.fillText(text, 0, size * 0.02);
  if (o.pointer) {
    g.beginPath();
    g.moveTo(-14, h / 2 - 2);
    g.lineTo(0, h / 2 + 22);
    g.lineTo(14, h / 2 - 2);
    g.fillStyle = o.bg ?? "#f6ecd4";
    g.fill();
    g.stroke();
  }
  g.restore();
}

// A question mark, an exclamation or a cross over a place.
export function drawMark(g, kind, x, y, t, t0, t1) {
  if (t < t0 || t > t1) return;
  const sc = backOut((t - t0) / 0.25) * (1 + 0.06 * Math.sin((t - t0) * 14));
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (kind === "?") outlined(g, "?", 0, 0, 110, CREAM, INK, 16);
  else if (kind === "!") outlined(g, "!", 0, 0, 120, "#d9573a", INK, 16);
  else if (kind === "x") {
    g.lineCap = "round";
    for (const [lw, c] of [[34, INK], [20, "#c4452c"]]) {
      g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, 40); g.moveTo(40, -40); g.lineTo(-40, 40);
      g.lineWidth = lw; g.strokeStyle = c; g.stroke();
    }
  }
  g.restore();
}

// An olive-green tick for "done".
export function drawTick(g, x, y, t, t0, t1, s = 1) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3, 3) * a * s;
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(-30, 0);
  g.lineTo(-8, 24);
  g.lineTo(34, -26);
  g.lineWidth = 30; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 17; g.strokeStyle = OLIVE; g.stroke();
  g.restore();
}

// A dimension: a line with end bars that draws out from its middle, and its number beside it.
export function drawDim(g, x0, y0, x1, y1, text, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = easeOut((t - t0) / 0.4);
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  const xa = lerp(xm, x0, u), ya = lerp(ym, y0, u), xb = lerp(xm, x1, u), yb = lerp(ym, y1, u);
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  const bar = o.bar ?? 24;
  g.save();
  g.globalAlpha = a;
  g.lineCap = "round";
  for (const [lw, c] of [[16, INK], [8, o.color ?? "#e0a93e"]]) {
    g.lineWidth = lw; g.strokeStyle = c;
    g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
    g.beginPath();
    g.moveTo(xa - nx * bar, ya - ny * bar); g.lineTo(xa + nx * bar, ya + ny * bar);
    g.moveTo(xb - nx * bar, yb - ny * bar); g.lineTo(xb + nx * bar, yb + ny * bar);
    g.stroke();
  }
  g.restore();
  if (text) drawLabel(g, text, o.lx ?? xm + (o.dx ?? 0), o.ly ?? ym + (o.dy ?? 0), t, t0 + 0.15, t1, { size: o.size ?? 56, color: o.labelColor });
}

// A dashed line between projected points (a sight line, a level, the crow's straight line).
export function drawDashed(g, pts, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2 || pts.length < 2) return;
  pts = pts.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p));
  if (pts.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = o.grow === false ? 1 : easeOut((t - t0) / (o.dur ?? 0.45));
  // total length, to draw it out from the start
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const want = L * u;
  g.save();
  g.globalAlpha = a * (o.alpha ?? 1);
  g.lineCap = "round";
  g.setLineDash(o.dash ?? [26, 20]);
  g.lineDashOffset = o.flow ? -t * o.flow : 0;
  for (const [lw, c] of [[(o.width ?? 9) + 8, INK], [o.width ?? 9, o.color ?? CREAM]]) {
    g.beginPath();
    let acc = 0;
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (acc + d >= want) {
        const v = d > 0 ? (want - acc) / d : 0;
        g.lineTo(lerp(pts[i - 1].x, pts[i].x, v), lerp(pts[i - 1].y, pts[i].y, v));
        break;
      }
      g.lineTo(pts[i].x, pts[i].y);
      acc += d;
    }
    g.lineWidth = lw; g.strokeStyle = c; g.stroke();
  }
  g.restore();
}

// A straight fat arrow that draws itself out.
export function drawArrow(g, x0, y0, x1, y1, color, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = easeOut((t - t0) / 0.35);
  const bx = lerp(x0, x1, u), by = lerp(y0, y1, u);
  const len = Math.hypot(bx - x0, by - y0);
  if (len < 2) return;
  const dx = (bx - x0) / len, dy = (by - y0) / len, nx = -dy, ny = dx;
  const w = o.width ?? 13, hw = w * 2.4, hl = w * 2.8;
  g.save();
  g.globalAlpha = a;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(bx - dx * hl * 0.6, by - dy * hl * 0.6);
  g.lineWidth = w + 12; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = color; g.stroke();
  g.beginPath();
  g.moveTo(bx + dx * hl * 0.35, by + dy * hl * 0.35);
  g.lineTo(bx - dx * hl * 0.65 + nx * hw, by - dy * hl * 0.65 + ny * hw);
  g.lineTo(bx - dx * hl * 0.65 - nx * hw, by - dy * hl * 0.65 - ny * hw);
  g.closePath();
  g.fillStyle = color; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.restore();
}

// The ink wipe: a sweep of sepia ink crosses the frame (u: 0 -> 1). At u = 0.5 the frame is covered, which is
// where the picture changes underneath. A few drops fly off its edge.
export function drawWipe(g, u, seed = 1) {
  if (u <= 0 || u >= 1) return;
  const lead = lerp(-0.6 * W, 1.55 * W, Math.min(1, u * 1.9));
  const trail = u < 0.5 ? null : lerp(-0.45 * W, 1.45 * W, (u - 0.5) / 0.5);
  const edge = (x0, y, s) => x0 + 70 * Math.sin(y * 0.006 + s) + 34 * Math.sin(y * 0.021 + s * 2.3) + 14 * Math.sin(y * 0.07 + s * 5.1) - (y - H / 2) * 0.28;
  g.save();
  g.beginPath();
  const step = 24;
  for (let y = -40; y <= H + 40; y += step) g.lineTo(edge(lead, y, seed), y);
  for (let y = H + 40; y >= -40; y -= step) g.lineTo(trail === null ? -W : edge(trail, y, seed + 4), y);
  g.closePath();
  g.fillStyle = "#4b3526";
  g.fill();
  // dry-brush streaks along the sweep
  g.clip();
  for (let i = 0; i < 22; i++) {
    const y = hash(seed * 11 + i) * H;
    g.beginPath();
    g.moveTo(-W, y);
    g.lineTo(2 * W, y - 0.28 * W * 3);
    g.lineWidth = 6 + 18 * hash(seed * 7 + i);
    g.strokeStyle = `rgba(${hash(i) > 0.5 ? "96,70,50" : "58,40,28"},0.55)`;
    g.stroke();
  }
  g.restore();
  // drops ahead of the leading edge
  g.save();
  g.fillStyle = "#4b3526";
  for (let i = 0; i < 16; i++) {
    const y = hash(seed * 3.1 + i * 1.7) * H;
    const off = 30 + 150 * hash(seed * 5.3 + i);
    const r = 5 + 16 * hash(seed * 2.2 + i * 0.7);
    const x = edge(lead, y, seed) + off * Math.min(1, u * 4);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// A small note in the corner, for honesty about a drawing ("height not to scale").
export function drawNote(g, text, x, y, t, t0, t1) {
  if (t < t0 || t > t1) return;
  const a = clamp((t - t0) / 0.3) * clamp((t1 - t) / 0.2);
  g.save();
  g.globalAlpha = a * 0.9;
  g.font = `italic 700 34px "${SERIF}"`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = INK;
  g.fillText(text, x, y);
  g.restore();
}
