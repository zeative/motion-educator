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
  const COLS = { white: 0xffffff, dust: 0xcfa577, water: 0xbfe8fa, spark: 0xfff07a, smoke: 0xf2f2ef };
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
const INK = "#3a2a1f";            // Wild Inside: warm dark brown, the same as the 3D ink
export const CREAM = "#fff6e5";
export const TEAL = "#5ce1e6";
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

// Captions: one to three words, lowercase, cream with a brown outline, just below the middle.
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
  const size = 74;
  g.font = `800 ${size}px ${FONT}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  const space = size * 0.34;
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
      outlined(g, w, -widths[i] / 2, 0, size, CREAM, INK, 16);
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
    circle(g, lerp(hx, bx, u * 0.9), lerp(hy - 30, by + 130, u * 0.9), (10 + i * 7) * ts, CREAM, INK, 5);
  }
  g.translate(bx, by);
  g.scale(sc, sc);
  circle(g, 0, 0, 140, CREAM, INK, 8);
  drawPicto(g, picto, t - t0);
  g.restore();
}

function drawPicto(g, kind, u) {
  g.lineJoin = "round";
  g.lineCap = "round";
  const stroke = (lw = 6) => { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  if (kind === "tank") {
    // the myth: a camel whose hump is a water tank with a tap
    g.save();
    g.translate(-6, 18);
    for (const lx of [-46, -24, 26, 46]) { g.beginPath(); g.moveTo(lx, 30); g.lineTo(lx + (lx < 0 ? -4 : 4), 96); stroke(13); g.strokeStyle = "#c4834a"; g.lineWidth = 7; g.stroke(); }
    g.beginPath(); g.ellipse(0, 22, 74, 36, 0, 0, Math.PI * 2); g.fillStyle = "#c4834a"; g.fill(); stroke(6);
    g.beginPath(); g.moveTo(58, 10); g.quadraticCurveTo(70, -40, 88, -54); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 15; g.strokeStyle = "#c4834a"; g.stroke();
    g.beginPath(); g.ellipse(100, -58, 28, 18, 0.25, 0, Math.PI * 2); g.fillStyle = "#c4834a"; g.fill(); stroke(6);
    // the tank
    g.beginPath(); g.roundRect(-46, -74, 86, 70, 26); g.fillStyle = "#e9f7fb"; g.fill();
    g.save(); g.clip();
    g.beginPath(); g.moveTo(-50, -36);
    for (let i = 0; i <= 12; i++) g.lineTo(-50 + i * 8, -40 + Math.sin(i * 1.1 + u * 7) * 4);
    g.lineTo(46, 0); g.lineTo(-50, 0); g.closePath(); g.fillStyle = "#4fb4dc"; g.fill();
    g.restore();
    g.beginPath(); g.roundRect(-46, -74, 86, 70, 26); stroke(6);
    // the tap and a drip
    g.beginPath(); g.moveTo(-46, -24); g.lineTo(-66, -24); g.lineTo(-66, -12); stroke(9);
    const dy = ((u * 1.6) % 1) * 40;
    g.beginPath(); g.arc(-66, -2 + dy, 6, 0, Math.PI * 2); g.fillStyle = "#4fb4dc"; g.fill(); stroke(3);
    g.restore();
  } else if (kind === "burst") {
    // most animals: a round red cell takes on water fast and bursts
    const sw = clamp(u / 0.7);
    const r = 44 * (1 + 0.45 * smooth(sw));
    if (u < 0.75) {
      circle(g, 0, 0, r, "#e63946", INK, 7);
      circle(g, 0, 0, r * 0.45, "#f07c86", null);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + u * 2, d = r + 26 + 10 * Math.sin(u * 9 + i);
        g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + Math.PI / 2);
        g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(9, 4, 0, 10); g.quadraticCurveTo(-9, 4, 0, -10);
        g.fillStyle = "#4fb4dc"; g.fill(); stroke(3); g.restore();
      }
    } else {
      const k = clamp((u - 0.75) / 0.35);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.4, d = 30 + 70 * easeOut(k);
        g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a * 2.1);
        g.beginPath(); g.moveTo(-16, -8); g.lineTo(12, -12); g.lineTo(16, 8); g.lineTo(-10, 12); g.closePath();
        g.fillStyle = "#e63946"; g.fill(); stroke(5); g.restore();
      }
      g.font = `800 52px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
      outlined(g, "POP", 0, 0, 52 * (0.6 + 0.4 * backOut(k)), CREAM, INK, 12);
    }
  } else if (kind === "sweat") {
    // a person sweating to cool off: the instinct
    circle(g, 0, 0, 66, "#f2c9a0", INK, 7);
    g.beginPath(); g.arc(-22, -8, 6, 0, Math.PI * 2); g.arc(22, -8, 6, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(0, 26, 16, 0.15 * Math.PI, 0.85 * Math.PI); stroke(6);
    for (let i = 0; i < 3; i++) {
      const x = [-86, 84, 70][i], y = [-20 + ((u * 50) % 30), 10 + ((u * 40 + 12) % 30), -60 + ((u * 45 + 20) % 30)][i];
      g.beginPath(); g.moveTo(x, y - 18); g.quadraticCurveTo(x + 13, y + 4, x, y + 12); g.quadraticCurveTo(x - 13, y + 4, x, y - 18);
      g.fillStyle = "#7fd0ec"; g.fill(); stroke(4);
    }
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
  g.fillStyle = o.bg ?? CREAM;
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
    g.fillStyle = o.bg ?? CREAM;
    g.fill();
    g.stroke();
  }
  g.restore();
}

// A dial with a needle: v from 0 to 1, the last fifth in red.
export function drawGauge(g, x, y, v, text, t, t0, t1, color = INK) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3) * a;
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  circle(g, 0, 0, 92, "#ffffff", INK, 8);
  const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2;
  for (const [u0, u1, c] of [[0, 0.6, "#38c96b"], [0.6, 0.8, "#ffd23f"], [0.8, 1, "#e63946"]]) {
    g.beginPath(); g.arc(0, 0, 70, lerp(A0, A1, u0), lerp(A0, A1, u1)); g.lineWidth = 16; g.strokeStyle = c; g.stroke();
  }
  const an = lerp(A0, A1, clamp(v));
  g.lineCap = "round";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * 64, Math.sin(an) * 64); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  circle(g, 0, 0, 10, INK, null);
  g.restore();
  drawLabel(g, text, x, y + 140, t, t0 + 0.1, t1, { size: 54, color });
}

// A horizontal dimension with its number underneath.
export function drawHDim(g, x0, x1, y, text, t, t0, t1) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = easeOut((t - t0) / 0.4);
  const xm = (x0 + x1) / 2;
  const xa = lerp(xm, x0, u), xb = lerp(xm, x1, u);
  g.save();
  g.globalAlpha = a;
  g.lineCap = "round";
  for (const [lw, c] of [[18, INK], [9, "#ffd23f"]]) {
    g.lineWidth = lw; g.strokeStyle = c;
    g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke();
    g.beginPath(); g.moveTo(xa, y - 26); g.lineTo(xa, y + 26); g.moveTo(xb, y - 26); g.lineTo(xb, y + 26); g.stroke();
  }
  g.restore();
  drawLabel(g, text, xm, y + 95, t, t0 + 0.15, t1, { size: 60 });
}

// Rain: slanted streaks, placed by the frame number so a frame always looks the same.
export function drawRain(g, t, amt, slant = 0.35) {
  if (amt <= 0) return;
  const f = Math.floor(t * 30);
  g.save();
  g.lineCap = "round";
  g.strokeStyle = `rgba(225,238,255,${0.55 * amt})`;
  g.lineWidth = 4;
  g.beginPath();
  const n = Math.round(150 * amt);
  for (let i = 0; i < n; i++) {
    const x = hash(i * 7.31 + f * 0.917) * (W + 400) - 200, y = hash(i * 3.17 + f * 1.31) * (H + 200) - 100;
    const len = 60 + hash(i * 1.9) * 70;
    g.moveTo(x, y);
    g.lineTo(x - slant * len, y + len);
  }
  g.stroke();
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
  if (kind === "?") outlined(g, "?", 0, 0, 110, CREAM, INK, 16);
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

// A teal tick for "done".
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
  g.lineWidth = 17; g.strokeStyle = TEAL; g.stroke();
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
  g.fillStyle = TEAL;
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = INK;
  g.fillText(label, 0, 4);
  g.restore();
}

// A straight fat arrow (or a double-headed one) that draws itself out from its middle.
export function drawArrow(g, x0, y0, x1, y1, color, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const u = easeOut((t - t0) / 0.35);
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  const ax = lerp(o.double ? xm : x0, x0, o.double ? u : 1), ay = lerp(o.double ? ym : y0, y0, o.double ? u : 1);
  const bx = lerp(o.double ? xm : x0, x1, u), by = lerp(o.double ? ym : y0, y1, u);
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 2) return;
  const dx = (bx - ax) / len, dy = (by - ay) / len, nx = -dy, ny = dx;
  const w = o.width ?? 13, hw = w * 2.4, hl = w * 2.8;
  const head = (px, py, sx, sy) => {
    g.moveTo(px + sx * hl * 0.35, py + sy * hl * 0.35);
    g.lineTo(px - sx * hl * 0.65 + nx * hw, py - sy * hl * 0.65 + ny * hw);
    g.lineTo(px - sx * hl * 0.65 - nx * hw, py - sy * hl * 0.65 - ny * hw);
    g.closePath();
  };
  g.save();
  g.globalAlpha = a;
  g.lineCap = "round";
  g.lineJoin = "round";
  const sa = o.double ? hl * 0.6 : 0;
  g.beginPath(); g.moveTo(ax + dx * sa, ay + dy * sa); g.lineTo(bx - dx * hl * 0.6, by - dy * hl * 0.6);
  g.lineWidth = w + 12; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = color; g.stroke();
  g.beginPath(); head(bx, by, dx, dy); if (o.double) head(ax, ay, -dx, -dy);
  g.fillStyle = color; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.restore();
  if (o.label) drawLabel(g, o.label, o.lx ?? xm, o.ly ?? ym - 80, t, t0 + 0.15, t1, { size: 50, color: o.labelColor ?? INK });
}


// ---------------- Wild Inside ----------------
function mixHex(a, b, u) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (p, k) => (p >> k) & 255;
  const c = [16, 8, 0].map((k) => Math.round(lerp(ch(pa, k), ch(pb, k), clamp(u))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// A thermometer: the red column stands at the temperature, the reading in a pill under it.
export function drawThermo(g, x, y, temp, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3) * a * (o.scale ?? 1);
  const lo = o.lo ?? 20, hi = o.hi ?? 55;
  const u = clamp((temp - lo) / (hi - lo));
  const col = mixHex("#ffb347", "#ff3d2e", clamp((temp - 34) / 10));
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.rotate(o.rot ?? 0);
  g.lineJoin = "round";
  // glass
  g.beginPath(); g.roundRect(-30, -170, 60, 270, 30); g.arc(0, 118, 48, 0, Math.PI * 2);
  g.fillStyle = CREAM; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.roundRect(-30, -170, 60, 270, 30); g.fillStyle = CREAM; g.fill();
  // column and bulb
  const top = lerp(96, -150, u);
  g.fillStyle = col;
  g.beginPath(); g.roundRect(-14, top, 28, 118 - top, 14); g.fill();
  g.beginPath(); g.arc(0, 118, 34, 0, Math.PI * 2); g.fill();
  // marks
  g.lineCap = "round";
  for (let k = 0; k <= 6; k++) { const yy = lerp(96, -150, k / 6); g.beginPath(); g.moveTo(30, yy); g.lineTo(k % 3 ? 44 : 54, yy); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  g.restore();
  if (o.text !== false) drawLabel(g, o.text ?? `${Math.round(temp)}°C`, x, y + 230 * (o.scale ?? 1), t, t0 + 0.08, t1, { size: o.size ?? 58, color: o.color ?? INK });
}

// A water drop that empties or fills: level 0..1, with a label under it.
export function drawDrop(g, x, y, level, text, t, t0, t1, o = {}) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const sc = backOut((t - t0) / 0.3) * a * (o.scale ?? 1);
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  const shape = () => {
    g.beginPath();
    g.moveTo(0, -120);
    g.bezierCurveTo(26, -76, 80, -24, 80, 30);
    g.arc(0, 30, 80, 0, Math.PI, false);
    g.bezierCurveTo(-80, -24, -26, -76, 0, -120);
    g.closePath();
  };
  shape(); g.fillStyle = CREAM; g.fill();
  g.save(); shape(); g.clip();
  const yl = lerp(110, -120, clamp(level));
  g.beginPath(); g.moveTo(-90, yl);
  for (let i = 0; i <= 18; i++) g.lineTo(-90 + i * 10, yl + Math.sin(i * 0.9 + t * 6) * 5);
  g.lineTo(90, 120); g.lineTo(-90, 120); g.closePath();
  g.fillStyle = o.color ?? "#4fb4dc"; g.fill();
  g.restore();
  shape(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  // a highlight
  g.beginPath(); g.arc(-34, 36, 20, Math.PI * 0.9, Math.PI * 1.4); g.lineWidth = 9; g.strokeStyle = "rgba(255,255,255,0.8)"; g.stroke();
  g.restore();
  if (text) drawLabel(g, text, x, y + 200 * (o.scale ?? 1), t, t0 + 0.08, t1, { size: o.size ?? 56, color: o.labelColor ?? INK });
}

// A rubber stamp that slams down: "MYTH".
export function drawStamp(g, text, x, y, t, t0, t1, rot = -0.22) {
  if (t < t0 || t > t1 + 0.2) return;
  const a = t > t1 ? 1 - (t - t1) / 0.2 : 1;
  const k = clamp((t - t0) / 0.14);
  const sc = lerp(2.4, 1, easeOut(k)) * (1 + 0.05 * Math.exp(-(t - t0 - 0.14) * 20) * (k >= 1 ? 1 : 0));
  g.save();
  g.globalAlpha = a * clamp(k * 2);
  g.translate(x, y);
  g.rotate(rot);
  g.scale(sc, sc);
  const size = 96;
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const w = g.measureText(text).width + 70, h = size * 1.35;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 18);
  g.lineWidth = 26; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 14; g.strokeStyle = "#e63946"; g.stroke();
  outlined(g, text, 0, 6, size, "#e63946", INK, 14);
  g.restore();
}

// Blowing sand: fast streaks and grains across the frame, placed by the frame number.
export function drawSand(g, t, amt, dir = -1) {
  if (amt <= 0.01) return;
  const f = Math.floor(t * 30);
  g.save();
  g.lineCap = "round";
  const n = Math.round(110 * amt);
  for (let pass = 0; pass < 2; pass++) {
    g.beginPath();
    for (let i = pass; i < n; i += 2) {
      const x = hash(i * 7.31 + f * 0.917) * (W + 600) - 300, y = hash(i * 3.17 + f * 1.31) * H;
      const len = 90 + hash(i * 1.9) * 160;
      g.moveTo(x, y);
      g.lineTo(x - dir * len, y + len * 0.12);
    }
    g.strokeStyle = pass ? `rgba(196,140,84,${0.5 * amt})` : `rgba(246,226,186,${0.6 * amt})`;
    g.lineWidth = pass ? 5 : 7;
    g.stroke();
  }
  g.fillStyle = `rgba(150,104,62,${0.75 * amt})`;
  for (let i = 0; i < n * 2; i++) {
    const x = hash(i * 5.7 + f * 0.37) * W, y = hash(i * 2.9 + f * 0.71) * H;
    g.fillRect(x, y, 5, 5);
  }
  g.restore();
}

// The scan line: a bright cyan bar across the frame at height y (it glows a little above and below).
export function drawScan(g, y, amt = 1) {
  if (amt <= 0.01) return;
  g.save();
  const grd = g.createLinearGradient(0, y - 70, 0, y + 70);
  grd.addColorStop(0, "rgba(92,225,230,0)");
  grd.addColorStop(0.5, `rgba(92,225,230,${0.45 * amt})`);
  grd.addColorStop(1, "rgba(92,225,230,0)");
  g.fillStyle = grd;
  g.fillRect(0, y - 70, W, 140);
  g.fillStyle = `rgba(220,255,255,${0.95 * amt})`;
  g.fillRect(0, y - 4, W, 8);
  g.restore();
}

// Stars, for the night.
export function drawStars(g, amt) {
  if (amt <= 0.01) return;
  g.save();
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 3.1) * W, y = hash(i * 7.7) * H * 0.42;
    const r = 1.5 + 2.5 * hash(i * 1.3);
    g.globalAlpha = amt * (0.5 + 0.5 * hash(i * 5.3));
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "#fff6e5"; g.fill();
  }
  g.restore();
}

// A name tag's little X-ray tick-box marker: a teal ring that pings out from a point (what is being named).
export function drawPing(g, x, y, t, t0, t1) {
  if (t < t0 || t > t1) return;
  const u = ((t - t0) / 0.9) % 1;
  g.save();
  g.globalAlpha = (1 - u) * clamp((t1 - t) / 0.2);
  g.beginPath(); g.arc(x, y, 20 + 70 * easeOut(u), 0, Math.PI * 2);
  g.lineWidth = 8; g.strokeStyle = TEAL; g.stroke();
  g.restore();
  g.save();
  g.beginPath(); g.arc(x, y, 12 * backOut(clamp((t - t0) / 0.25)), 0, Math.PI * 2);
  g.fillStyle = TEAL; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  g.restore();
}
