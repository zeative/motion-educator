// Puffs (3D white balls with ink lines), and the 2D overlay: captions, name tags, thought bubbles with
// pictograms, number labels, marks over the head, ticks, arrows and the time-jump label.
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
    const m = mesh(new THREE.SphereGeometry(1, 18, 12), toon(0xffffff));
    m.visible = false;
    scene.add(m);
    balls.push(m);
  }
  const COLS = { white: 0xffffff, sand: 0xe4c48a, water: 0xcdeffa, smoke: 0xf2f2ef };
  return {
    // list: [{ t0, p:[x,y,z], size, n, seed, kind, dur }]
    update(list, st, t) {
      let k = 0;
      for (const f of list) {
        const dur = f.dur ?? 0.7;
        const u = ((f.real ? t : st) - f.t0) / dur;
        if (u < 0 || u >= 1) continue;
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
const INK = "#1d1e22";
export const FONT = "Poppins";

function outlined(g, text, x, y, size, fill, stroke = INK, lw = size * 0.2, weight = 800) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.lineJoin = "round";
  g.miterLimit = 2;
  g.lineWidth = lw;
  g.strokeStyle = stroke;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

// Captions: one to three words, lowercase, white with a dark outline, just below the middle.
// Each word pops in as it is spoken.
const WEAK = new Set(["a", "the", "to", "of", "and", "its", "in", "into", "with", "so", "it", "your", "an", "on", "for", "at", "is", "can", "but", "then"]);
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
  const size = 74;
  g.font = `800 ${size}px ${FONT}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  const space = size * 0.28;
  const words = grp.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'’°%-]/g, ""));
  const widths = words.map((w) => g.measureText(w).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  let x = W / 2 - total / 2;
  const y = H * 0.615;
  words.forEach((w, i) => {
    const t0 = grp[i].s - 0.03;
    if (t >= t0) {
      const sc = backOut((t - t0) / 0.16, 2.6);
      g.save();
      g.translate(x + widths[i] / 2, y);
      g.scale(sc, sc);
      outlined(g, w, -widths[i] / 2, 0, size, "#ffffff", INK, 16);
      g.restore();
    }
    x += widths[i] + space;
  });
}

// Name tag: the item's name in a bright colour, typed on letter by letter.
export function drawTag(g, text, x, y, color, t, t0, t1) {
  if (t < t0) return;
  const typeDur = Math.max(0.35, Math.min(0.9, (t1 - t0) * 0.7));
  const n = Math.ceil(text.length * clamp((t - t0) / typeDur));
  const shown = text.slice(0, n);
  const size = 70;
  g.font = `800 ${size}px ${FONT}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  const full = g.measureText(text).width;
  let px = clamp(x - full / 2, 40, W - 40 - full);
  // the letter that just arrived pops
  const last = text.length * clamp((t - t0) / typeDur) - (n - 1);
  const done = g.measureText(shown.slice(0, -1)).width;
  outlined(g, shown.slice(0, -1), px, y, size, color, INK, 15);
  const ch = shown.slice(-1);
  if (ch) {
    const sc = n >= text.length && t - t0 > typeDur ? 1 : 0.6 + 0.4 * backOut(clamp(last), 3);
    g.save();
    const cw = g.measureText(ch).width;
    g.translate(px + done + cw / 2, y);
    g.scale(sc, sc);
    outlined(g, ch, -cw / 2, 0, size, color, INK, 15);
    g.restore();
  }
}

function circle(g, x, y, r, fill, stroke = INK, lw = 6) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}

// Thought bubble with a pictogram, rising from (hx, hy).
export function drawBubble(g, hx, hy, picto, t, t0, t1) {
  if (t < t0 || t > t1 + 0.25) return;
  const a = t > t1 ? 1 - (t - t1) / 0.25 : 1;
  const sc = backOut((t - t0) / 0.35) * a;
  const bx = clamp(hx + 60, 190, W - 190), by = clamp(hy - 300, 200, H - 400);
  g.save();
  g.globalAlpha = clamp(a * 3);
  // the trail of small circles
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) / 4;
    const ts = backOut((t - t0 - i * 0.05) / 0.25);
    circle(g, lerp(hx, bx, u * 0.9), lerp(hy - 30, by + 130, u * 0.9), (10 + i * 7) * ts, "#ffffff", INK, 5);
  }
  g.translate(bx, by);
  g.scale(sc, sc);
  circle(g, 0, 0, 140, "#ffffff", INK, 8);
  drawPicto(g, picto, t - t0);
  g.restore();
}

function drawPicto(g, kind, u) {
  g.lineJoin = "round";
  g.lineCap = "round";
  const stroke = (lw = 6) => { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  if (kind === "tropic") {
    circle(g, 48, -45, 34, "#ffc93c", INK, 6);
    g.beginPath(); g.moveTo(-30, 90); g.quadraticCurveTo(-10, 10, -40, -30); stroke(14);
    g.beginPath(); g.moveTo(-30, 90); g.quadraticCurveTo(-10, 10, -40, -30); g.lineWidth = 8; g.strokeStyle = "#a0703f"; g.stroke();
    for (const a of [-2.7, -2.0, -1.2, -0.4]) {
      g.save(); g.translate(-40, -30); g.rotate(a);
      g.beginPath(); g.ellipse(36, 0, 40, 13, 0, 0, Math.PI * 2); g.fillStyle = "#4caf50"; g.fill(); stroke(5); g.restore();
    }
    g.beginPath(); g.moveTo(-95, 95); g.quadraticCurveTo(0, 70, 95, 95); g.fillStyle = "#f2d39a"; g.fill(); stroke(5);
  } else if (kind === "shellwater") {
    g.save(); g.translate(-10, 20);
    g.beginPath(); g.ellipse(0, 0, 70, 52, -0.3, 0, Math.PI * 2); g.fillStyle = "#f1dcbc"; g.fill(); stroke(6);
    g.beginPath(); g.arc(-8, -4, 34, 0.2, Math.PI * 1.6); stroke(5);
    g.beginPath(); g.arc(-8, -4, 16, 0.2, Math.PI * 1.7); stroke(5);
    g.beginPath(); g.ellipse(46, 26, 26, 20, 0.4, 0, Math.PI * 2); g.fillStyle = "#4fb4dc"; g.fill(); stroke(5);
    g.restore();
    for (let i = 0; i < 3; i++) {
      const y = -80 + ((u * 120 + i * 40) % 120) * 0.5;
      const x = 40 + i * 26;
      g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + 13, y, x, y + 10); g.quadraticCurveTo(x - 13, y, x, y - 18);
      g.fillStyle = "#4fb4dc"; g.fill(); stroke(4);
    }
  } else if (kind === "snail") {
    g.save(); g.translate(0, 18);
    g.beginPath(); g.ellipse(0, 0, 80, 62, 0, 0, Math.PI * 2); g.fillStyle = "#f3e3c8"; g.fill(); stroke(6);
    g.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.1) { const r = 58 - a * 3.7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    g.strokeStyle = "#c07a48"; g.lineWidth = 9; g.stroke();
    g.restore();
    g.font = `800 54px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    outlined(g, "?", 82, -78, 54, "#ffffff", INK, 10);
  } else if (kind === "burrow") {
    g.save();
    g.beginPath(); g.arc(0, 0, 134, 0, Math.PI * 2); g.clip();
    g.fillStyle = "#cfe9f2"; g.fillRect(-140, -140, 280, 120);
    g.fillStyle = "#d9b37a"; g.fillRect(-140, -20, 280, 170);
    g.beginPath(); g.moveTo(-140, -20); g.lineTo(140, -20); stroke(6);
    g.beginPath(); g.ellipse(10, 55, 58, 36, 0, 0, Math.PI * 2); g.fillStyle = "#8d6437"; g.fill(); stroke(5);
    g.beginPath(); g.ellipse(18, 52, 30, 22, -0.3, 0, Math.PI * 2); g.fillStyle = "#f1dcbc"; g.fill(); stroke(5);
    g.beginPath(); g.ellipse(-12, 62, 16, 11, 0, 0, Math.PI * 2); g.fillStyle = "#d2552f"; g.fill(); stroke(4);
    g.restore();
    // a moon: safe in the dark
    g.beginPath(); g.arc(-60, -78, 26, 0, Math.PI * 2); g.fillStyle = "#ffe08a"; g.fill(); stroke(5);
    g.beginPath(); g.arc(-48, -86, 22, 0, Math.PI * 2); g.fillStyle = "#cfe9f2"; g.fill();
  } else if (kind === "tree") {
    g.fillStyle = "#8a6a4a"; g.fillRect(-14, -10, 28, 100); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-14, -10, 28, 100);
    g.beginPath();
    for (const [x, y, r] of [[0, -50, 58], [-45, -20, 40], [45, -20, 40]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
    g.fillStyle = "#5daa5a"; g.fill(); stroke(6);
    for (const [x, y] of [[-30, -40], [28, -64], [10, -10]]) circle(g, x, y, 9, "#ff6b6b", INK, 4);
    g.save(); g.translate(16, 40);
    g.beginPath(); g.ellipse(0, 0, 18, 13, -1.2, 0, Math.PI * 2); g.fillStyle = "#f1dcbc"; g.fill(); stroke(4);
    g.restore();
  } else if (kind === "nodig") {
    g.save(); g.translate(0, 10);
    g.beginPath(); g.ellipse(0, 10, 46, 56, 0, 0, Math.PI * 2); g.fillStyle = "#f2c2a0"; g.fill(); stroke(6);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-30 + i * 20, -52, 9, 26, 0, 0, Math.PI * 2); g.fill(); stroke(5); }
    g.restore();
    circle(g, 0, 0, 112, null, "#e63946", 18);
    g.beginPath(); g.moveTo(-79, -79); g.lineTo(79, 79); g.lineWidth = 18; g.strokeStyle = "#e63946"; g.stroke();
  }
}

// A floating label with its number and unit, in a white pill.
export function drawLabel(g, text, x, y, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3) * (0.4 + 0.6 * a);
  const size = o.size ?? 56;
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const w = g.measureText(text).width + size * 0.9;
  const h = size * 1.45;
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, h / 2);
  g.fillStyle = o.bg ?? "#ffffff";
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = o.color ?? INK;
  g.fillText(text, 0, size * 0.04);
  if (o.pointer) {
    g.beginPath();
    g.moveTo(-14, h / 2 - 2);
    g.lineTo(0, h / 2 + 22);
    g.lineTo(14, h / 2 - 2);
    g.fillStyle = o.bg ?? "#ffffff";
    g.fill();
    g.stroke();
  }
  g.restore();
}

// A question mark, an exclamation or an anger mark over the head.
export function drawMark(g, kind, x, y, t, t0, t1) {
  if (t < t0 || t > t1) return;
  const sc = backOut((t - t0) / 0.25) * (1 + 0.06 * Math.sin((t - t0) * 14));
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (kind === "?") outlined(g, "?", 0, 0, 110, "#ffffff", INK, 16);
  else if (kind === "!") outlined(g, "!", 0, 0, 120, "#ff4d4d", INK, 16);
  else if (kind === "anger") {
    g.lineCap = "round";
    // four curved corners pointing at a gap in the middle (the cartoon anger vein)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i * Math.PI) / 2);
        g.beginPath();
        g.moveTo(14, -44);
        g.quadraticCurveTo(14, -14, 44, -14);
        g.lineWidth = pass ? 13 : 25; g.strokeStyle = pass ? "#ff4d4d" : INK; g.stroke();
        g.restore();
      }
    }
  } else if (kind === "cold") {
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      const ox = (i - 1) * 36;
      g.moveTo(ox, -40);
      for (let k = 0; k < 5; k++) g.lineTo(ox + (k % 2 ? 10 : -10), -40 + k * 20);
      g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
      g.lineWidth = 7; g.strokeStyle = "#7cc8ff"; g.stroke();
    }
  }
  g.restore();
}

// Green tick for "done".
export function drawTick(g, x, y, t, t0, t1) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3, 3) * a;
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
  g.lineWidth = 17; g.strokeStyle = "#38c96b"; g.stroke();
  g.restore();
}

// A wavy arrow for what moves but cannot be seen (heat, damp air). u runs 0..1 along its life.
export function drawWavyArrow(g, x0, y0, x1, y1, color, u, alpha = 1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const dx = (x1 - x0) / len, dy = (y1 - y0) / len;
  const nx = -dy, ny = dx;
  const head = clamp(u * 1.3);
  g.save();
  g.globalAlpha = alpha * (u > 0.8 ? (1 - u) / 0.2 : 1);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  const steps = 30;
  let ex = x0, ey = y0;
  for (let i = 0; i <= steps * head; i++) {
    const s = i / steps;
    const w = Math.sin(s * Math.PI * 3 + u * 6) * 12;
    ex = x0 + dx * len * s + nx * w;
    ey = y0 + dy * len * s + ny * w;
    i === 0 ? g.moveTo(ex, ey) : g.lineTo(ex, ey);
  }
  g.lineWidth = 20; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 10; g.strokeStyle = color; g.stroke();
  // head
  g.beginPath();
  g.moveTo(ex + dx * 20, ey + dy * 20);
  g.lineTo(ex - dx * 8 + nx * 18, ey - dy * 8 + ny * 18);
  g.lineTo(ex - dx * 8 - nx * 18, ey - dy * 8 - ny * 18);
  g.closePath();
  g.fillStyle = color; g.fill();
  g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.restore();
}

// A dimension arrow with its number.
export function drawDimension(g, x, y0, y1, text, t, t0, t1) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = easeOut((t - t0) / 0.4);
  const ym = (y0 + y1) / 2;
  const ya = lerp(ym, y0, u), yb = lerp(ym, y1, u);
  g.save();
  g.globalAlpha = a;
  g.lineCap = "round";
  for (const [lw, c] of [[18, INK], [9, "#ffd23f"]]) {
    g.lineWidth = lw; g.strokeStyle = c;
    g.beginPath(); g.moveTo(x, ya); g.lineTo(x, yb); g.stroke();
    g.beginPath(); g.moveTo(x - 26, ya); g.lineTo(x + 26, ya); g.moveTo(x - 26, yb); g.lineTo(x + 26, yb); g.stroke();
  }
  g.restore();
  drawLabel(g, text, x + 150, ym, t, t0 + 0.15, t1, { size: 60 });
}

// The time-jump label at the top.
export function drawTimeLabel(g, text, t, t0, t1, icon = "") {
  if (t < t0 || t > t1) return;
  const a = clamp((t1 - t) / 0.25);
  const sc = backOut((t - t0) / 0.3);
  g.save();
  g.globalAlpha = a;
  g.translate(W / 2, 250);
  g.scale(sc, sc);
  const size = 60;
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const label = icon ? `${icon} ${text}` : text;
  const w = g.measureText(label).width + 70;
  g.beginPath();
  g.roundRect(-w / 2, -50, w, 100, 50);
  g.fillStyle = "#ffd23f";
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = INK;
  g.fillText(label, 0, 4);
  g.restore();
}
