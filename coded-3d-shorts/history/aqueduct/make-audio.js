// Sound: every effect is synthesized here (no samples, no music) and placed on the cue the timeline gives it,
// then mixed under the voice. Before Engines adds stone, wood and ink: chisel, clack, creak, brush, and the sting.
//   node make-audio.js            -> audio/sfx.wav, audio/mix.wav
// The event list comes from the film page itself (window.FILM.tl.sfx), so a cue moved in src/ moves its sound too.
import fs from "node:fs";
import path from "node:path";
import { openFilm } from "./tools/page.js";

const SR = 48000;
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "audio");

// ---------------- read the voice ----------------
function readWav(file) {
  const b = fs.readFileSync(file);
  let o = 12, fmt = null, data = null;
  while (o < b.length) {
    const id = b.toString("ascii", o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === "fmt ") fmt = { ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) };
    if (id === "data") data = b.subarray(o + 8, o + 8 + n);
    o += 8 + n + (n & 1);
  }
  if (!fmt || fmt.bits !== 16 || fmt.sr !== SR) throw new Error(`${file}: expected 16-bit ${SR} Hz`);
  const frames = data.length / 2 / fmt.ch, out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let c = 0; c < fmt.ch; c++) s += data.readInt16LE((i * fmt.ch + c) * 2);
    out[i] = s / fmt.ch / 32768;
  }
  return out;
}
function writeWav(file, x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, b);
}

// ---------------- building blocks ----------------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const N = (sec) => Math.max(1, Math.round(sec * SR));
// a state-variable filter whose cutoff and Q can move every sample; returns the band-pass (or low/high) output
function svf(input, fc, q = 1, mode = "band") {
  const out = new Float32Array(input.length);
  let low = 0, band = 0;
  for (let i = 0; i < input.length; i++) {
    const f = 2 * Math.sin(Math.PI * Math.min(0.45, (typeof fc === "function" ? fc(i / SR) : fc) / SR));
    const qq = typeof q === "function" ? q(i / SR) : q;
    const high = input[i] - low - band / qq;
    band += f * high;
    low += f * band;
    out[i] = mode === "band" ? band : mode === "low" ? low : high;
  }
  return out;
}
function noise(n, seed) {
  const r = rng(seed), x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = r() * 2 - 1;
  return x;
}
function peakTo(x, p) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= p / m;
  return x;
}

// ---------------- the effects ----------------
// pop: a round "bloop" that drops in pitch, with a tiny click on the attack
function pop({ pitch = 1, seed = 1 }) {
  const n = N(0.16), x = new Float32Array(n), r = rng(seed);
  let ph = 0, ph2 = 0;
  const p = pitch * (0.92 + 0.16 * r());
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = (420 + 980 * Math.exp(-t / 0.014)) * p;
    ph += (2 * Math.PI * f) / SR;
    ph2 += (2 * Math.PI * f * 2.02) / SR;
    const env = (1 - Math.exp(-t / 0.0015)) * Math.exp(-t / 0.04);
    x[i] = env * (Math.sin(ph) + 0.25 * Math.sin(ph2) * Math.exp(-t / 0.015));
    if (t < 0.003) x[i] += (r() * 2 - 1) * 0.3 * (1 - t / 0.003);
  }
  return peakTo(x, 1);
}
// tick: a short bright ding
function tick({ pitch = 1 }) {
  const n = N(0.3), x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = 1760 * pitch;
    const a = (1 - Math.exp(-t / 0.001));
    x[i] = a * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.09) + 0.45 * Math.sin(2 * Math.PI * f * 1.5 * t) * Math.exp(-t / 0.05)
      + 0.25 * Math.sin(2 * Math.PI * f * 3.01 * t) * Math.exp(-t / 0.018));
  }
  return peakTo(x, 1);
}
// whoosh: band-passed noise whose band sweeps across the burst
function whoosh({ dur = 0.5, up = false, seed = 7 }) {
  const n = N(dur), src = noise(n, seed);
  const fc = (t) => { const u = t / dur; return up ? 300 + 2600 * u * u : 350 + 2300 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 1.5); };
  const y = svf(src, fc, 1.6);
  for (let i = 0; i < n; i++) { const u = i / n; y[i] *= Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 2); }
  return peakTo(y, 1);
}
// thump: a low knock that falls in pitch
function thump({ seed = 3 }) {
  const n = N(0.45), x = new Float32Array(n), nz = svf(noise(n, seed), 260, 0.8, "low");
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * (46 + 110 * Math.exp(-t / 0.025))) / SR;
    x[i] = (1 - Math.exp(-t / 0.0015)) * (Math.sin(ph) * Math.exp(-t / 0.13) + 1.4 * nz[i] * Math.exp(-t / 0.035));
  }
  return peakTo(x, 1);
}
// hiss: soft high noise (warmth rising off the mat)
function hiss({ dur = 1.5, seed = 9 }) {
  const n = N(dur), y = svf(noise(n, seed), (t) => 5200 + 900 * Math.sin(t * 7), 0.7, "band");
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    y[i] *= Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.6) * (0.8 + 0.2 * Math.sin(t * 23));
  }
  return peakTo(y, 1);
}
// pour: sand is a rain of tiny grains over a low rumble; water is bubbles over a wash
function pour({ dur = 1, water = false, seed = 11 }) {
  const n = N(dur + 0.3), x = new Float32Array(n), r = rng(seed);
  const rate = water ? 55 : 1100;
  for (let k = 0, cnt = Math.round(rate * dur); k < cnt; k++) {
    const i0 = Math.floor(r() * N(dur));
    if (water) {
      const len = N(0.025 + 0.03 * r()), f0 = 500 + 900 * r(), a = 0.4 + 0.6 * r();
      for (let i = 0; i < len && i0 + i < n; i++) {
        const t = i / SR;
        x[i0 + i] += a * Math.sin(2 * Math.PI * f0 * (1 + 6 * t) * t) * Math.sin((Math.PI * i) / len);
      }
    } else {
      const len = N(0.003 + 0.004 * r()), a = 0.3 + 0.7 * r() * r(), rr = rng(seed * 977 + k);
      for (let i = 0; i < len && i0 + i < n; i++) x[i0 + i] += a * (rr() * 2 - 1) * (1 - i / len);
    }
  }
  const grains = svf(x, water ? 1200 : 3800, water ? 0.9 : 0.6, water ? "low" : "band");
  const bed = svf(noise(n, seed + 5), water ? 1600 : 380, 0.7, water ? "band" : "low");
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = Math.min(1, t / 0.12) * Math.min(1, Math.max(0, (dur + 0.3 - t) / 0.35));
    y[i] = env * (grains[i] * (water ? 1 : 2.2) + bed[i] * (water ? 0.35 : 1.6));
  }
  return peakTo(y, 1);
}
// splash: a wash of mid noise with a few bubbles
function splash({ seed = 13 }) {
  const n = N(0.6), y = svf(noise(n, seed), (t) => 2600 - 1800 * Math.min(1, t / 0.4), 0.8);
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 0.16); }
  const b = pour({ dur: 0.35, water: true, seed: seed + 1 });
  for (let i = 0; i < b.length && i < n; i++) y[i] += 0.12 * b[i];
  return peakTo(y, 1);
}
// scratch: a short dig in the sand
function scratch({ seed = 17 }) {
  const n = N(0.11), r = rng(seed), y = svf(noise(n, seed), 1800 + 1600 * r(), 1.2);
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= Math.sin(Math.PI * Math.min(1, t / 0.11)) * (0.6 + 0.4 * Math.sin(t * 260)); }
  return peakTo(y, 1);
}
// rewind: tape spun backwards, a warbling whine that climbs, with chatter
function rewind({ dur = 0.7, seed = 19 }) {
  const n = N(dur + 0.08), x = new Float32Array(n), nz = svf(noise(n, seed), 2400, 1.4);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = Math.min(1, t / dur);
    const f = (260 + 1500 * Math.pow(u, 1.3)) * (1 + 0.12 * Math.sin(2 * Math.PI * 13 * t));
    ph += f / SR;
    const saw = 2 * (ph - Math.floor(ph)) - 1;
    const chatter = 0.6 + 0.4 * Math.sign(Math.sin(2 * Math.PI * 24 * t));
    const env = Math.min(1, t / 0.04) * Math.min(1, Math.max(0, (dur + 0.08 - t) / 0.1));
    x[i] = env * chatter * (0.55 * saw + 0.8 * nz[i]);
  }
  return peakTo(svf(x, 3200, 0.7, "low"), 1);
}

// thunder: a sharp crack, then a long low rumble that rolls
function thunder({ dur = 2.4, seed = 23 }) {
  const n = N(dur), r = rng(seed);
  const crack = svf(noise(n, seed), 3200, 0.6, "high");
  const rumble = svf(noise(n, seed + 1), (t) => 90 + 60 * Math.exp(-t / 0.5), 0.8, "low");
  const y = new Float32Array(n);
  const rolls = [0.05, 0.35 + 0.2 * r(), 0.8 + 0.3 * r(), 1.3 + 0.3 * r()];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let roll = 0;
    for (const t0 of rolls) if (t > t0) roll += Math.exp(-(t - t0) / 0.35) * (1 - Math.exp(-(t - t0) / 0.04));
    y[i] = crack[i] * 1.6 * Math.exp(-t / 0.05) * (1 - Math.exp(-t / 0.0008)) + rumble[i] * 9 * roll * Math.min(1, (dur - t) / 0.5);
  }
  return peakTo(y, 1);
}
// wind: band noise whose band wanders, in gusts
function wind({ dur = 3, seed = 29, strong = false }) {
  const n = N(dur), r = rng(seed), g1 = 0.7 + r(), g2 = 1.9 + r();
  const y = svf(noise(n, seed), (t) => (strong ? 520 : 380) + 260 * Math.sin(t * g1) + 140 * Math.sin(t * g2 + 1), 2.2);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const gust = 0.55 + 0.45 * Math.sin(t * (strong ? 2.3 : 1.3) + r() * 0.02) * Math.sin(t * 0.7 + 2);
    y[i] *= gust * Math.min(1, t / 0.8) * Math.min(1, Math.max(0, (dur - t) / 0.9));
  }
  return peakTo(y, 1);
}
// rain: a wash of tiny ticks over soft hiss
function rain({ dur = 3, seed = 31 }) {
  const n = N(dur), x = new Float32Array(n), r = rng(seed);
  for (let k = 0, cnt = Math.round(900 * dur); k < cnt; k++) {
    const i0 = Math.floor(r() * n), len = N(0.002 + 0.002 * r()), a = 0.2 + 0.8 * r() * r();
    for (let i = 0; i < len && i0 + i < n; i++) x[i0 + i] += a * (1 - i / len) * (i % 2 ? 1 : -1);
  }
  const drops = svf(x, 4200, 0.7);
  const bed = svf(noise(n, seed + 3), 6000, 0.6);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    y[i] = (drops[i] * 1.5 + bed[i] * 0.5) * Math.min(1, t / 0.6) * Math.min(1, Math.max(0, (dur - t) / 0.8));
  }
  return peakTo(y, 1);
}
// zap: the strike running down the cable, a crackling buzz that falls
function zap({ dur = 1.0, seed = 37 }) {
  const n = N(dur), x = new Float32Array(n), r = rng(seed);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / dur;
    ph += (180 - 90 * u) / SR;
    const saw = 2 * (ph - Math.floor(ph)) - 1;
    const crackle = r() < 0.02 ? (r() * 2 - 1) * 2 : 0;
    x[i] = (0.6 * saw + crackle + 0.3 * (r() * 2 - 1)) * Math.min(1, t / 0.01) * Math.pow(1 - u, 1.4);
  }
  return peakTo(svf(x, 2600, 0.6, "band"), 1);
}
// groan: steel and concrete straining, a low wobbling creak
function groan({ dur = 1.4, seed = 41 }) {
  const n = N(dur), x = new Float32Array(n), r = rng(seed);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / dur;
    ph += (62 + 18 * Math.sin(t * 5.3) + 10 * Math.sin(t * 13.1)) / SR;
    const saw = 2 * (ph - Math.floor(ph)) - 1;
    x[i] = (saw + 0.2 * (r() * 2 - 1)) * Math.sin(Math.PI * Math.min(1, u)) * (0.7 + 0.3 * Math.sin(t * 31));
  }
  return peakTo(svf(x, 420, 1.8, "band"), 1);
}

// ---------------- Before Engines: stone, wood, water, a drum and a horn ----------------
// chisel: an iron point struck into limestone: a bright tick, a short ring, a small knock of stone
function chisel({ pitch = 1, seed = 43 }) {
  const n = N(0.12), r = rng(seed), hi = svf(noise(n, seed), 5200 * pitch, 1.4), lo = svf(noise(n, seed + 1), 760 * pitch, 2.2);
  const f = 2900 * pitch * (0.95 + 0.1 * r()), x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    x[i] = 1.4 * hi[i] * Math.exp(-t / 0.004) + 0.35 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.03) + 1.2 * lo[i] * Math.exp(-t / 0.012);
  }
  return peakTo(x, 1);
}
// clack: one dressed block set down on another: a dry knock and a low thud
function clack({ pitch = 1, seed = 47 }) {
  const n = N(0.3), knock = svf(noise(n, seed), 1250 * pitch, 2.5), thud = svf(noise(n, seed + 2), 180 * pitch, 1.2, "low");
  const x = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * (95 + 60 * Math.exp(-t / 0.02)) * pitch) / SR;
    const second = t > 0.045 ? 0.45 * Math.exp(-(t - 0.045) / 0.01) : 0;
    x[i] = (1 - Math.exp(-t / 0.0007)) * (knock[i] * (1.6 * Math.exp(-t / 0.014) + second) + 0.9 * Math.sin(ph) * Math.exp(-t / 0.07) + 1.2 * thud[i] * Math.exp(-t / 0.05));
  }
  return peakTo(x, 1);
}
// creak: wood and rope under load: stick-slip pulses through a wooden resonance
function creak({ dur = 1.2, seed = 53 }) {
  const n = N(dur), r = rng(seed), x = new Float32Array(n);
  let next = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i >= next) {
      x[i] = 0.6 + 0.4 * r();
      const rate = 38 + 22 * Math.sin(t * 2.1 + r() * 0.3) + 12 * Math.sin(t * 7.3);
      next = i + Math.round(SR / Math.max(12, rate));
    }
  }
  const y = svf(svf(x, (t) => 640 + 180 * Math.sin(t * 1.7), 7, "band"), 1500, 3, "band");
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / dur;
    y[i] *= Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.6) * (0.45 + 0.55 * Math.pow(Math.abs(Math.sin(t * 1.9 + 0.4)), 1.5));
  }
  return peakTo(y, 1);
}
// brush: a loaded brush of ink dragged across paper: a dry swell of bristles
function brush({ dur = 0.75, seed = 59 }) {
  const n = N(dur), r = rng(seed), src = noise(n, seed);
  for (let i = 0; i < n; i++) src[i] *= 0.4 + 0.6 * (r() < 0.3 ? 1 : 0.25);
  const y = svf(src, (t) => 900 + 2200 * Math.sin(Math.PI * Math.min(1, t / dur)), 0.9);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    y[i] *= Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.4);
  }
  return peakTo(y, 1);
}
// sting: the channel's signature. Two strokes of a low drum, then a short call on a bronze horn (a fifth).
function sting({ seed = 61 }) {
  const n = N(2.6), x = new Float32Array(n), r = rng(seed);
  const skin = svf(noise(n, seed), 240, 0.9, "low");
  for (const [t0, a] of [[0, 1], [0.2, 0.75]]) {
    let ph = 0;
    for (let i = Math.round(t0 * SR); i < n; i++) {
      const t = i / SR - t0;
      if (t > 1.2) break;
      ph += (2 * Math.PI * (58 + 50 * Math.exp(-t / 0.03))) / SR;
      x[i] += a * (1 - Math.exp(-t / 0.002)) * (Math.sin(ph) * Math.exp(-t / 0.32) + 1.3 * skin[i] * Math.exp(-t / 0.04));
    }
  }
  // the horn: a buzzing saw through a soft body, rising from G to D, with a little vibrato
  const horn = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (t < 0.38) continue;
    const u = t - 0.38;
    const f = (u < 0.42 ? 196 : 293.7) * (1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * u) * Math.min(1, u / 0.4)) * (u < 0.05 ? 0.97 + 0.6 * u : 1);
    ph += f / SR;
    const saw = 2 * (ph - Math.floor(ph)) - 1;
    const env = Math.min(1, u / 0.07) * (u < 0.42 ? 0.8 : 1) * Math.min(1, Math.max(0, (1.95 - u) / 0.7));
    horn[i] = env * (saw + 0.05 * (r() * 2 - 1));
  }
  const body = svf(svf(horn, (t) => 900 + 700 * Math.min(1, Math.max(0, t - 0.38) / 0.3), 0.8, "low"), 1100, 1.5, "band");
  for (let i = 0; i < n; i++) x[i] += 1.1 * body[i];
  return peakTo(x, 1);
}

const SYNTH = { pop, tick, whoosh, thump, hiss, pour, splash, scratch, rewind, thunder, wind, rain, zap, groan, chisel, clack, creak, brush, sting };
// how loud each kind sits under the voice (before the per-event gain)
const LEVEL = { pop: 0.32, tick: 0.2, whoosh: 0.22, thump: 0.5, hiss: 0.07, pour: 0.2, splash: 0.2, scratch: 0.1, rewind: 0.3,
  thunder: 0.5, wind: 0.12, rain: 0.07, zap: 0.22, groan: 0.2, chisel: 0.14, clack: 0.42, creak: 0.11, brush: 0.3, sting: 0.5 };

// ---------------- place, duck, mix ----------------
const film = await openFilm({ quiet: true });
const { events, total } = await film.page.evaluate(() => ({ events: window.FILM.tl.sfx, total: window.FILM.duration }));
await film.close();

const vo = readWav(path.join(OUT, "vo.wav"));
const len = Math.max(vo.length, N(total));
const fx = new Float32Array(len);
const count = {};
events.forEach((e, k) => {
  const s = SYNTH[e.type]({ ...e, seed: 101 + k * 7 });
  const g = (e.gain ?? 1) * LEVEL[e.type];
  const i0 = Math.round(e.t * SR);
  for (let i = 0; i < s.length && i0 + i < len; i++) if (i0 + i >= 0) fx[i0 + i] += g * s[i];
  count[e.type] = (count[e.type] ?? 0) + 1;
});

// effects dip a little while the voice talks, so every word stays clear
const env = new Float32Array(len);
let e0 = 0;
for (let i = 0; i < len; i++) {
  const a = Math.abs(vo[i] ?? 0);
  e0 = a > e0 ? e0 + (a - e0) * 0.01 : e0 * 0.99985;
  env[i] = e0;
}
const mix = new Float32Array(len);
for (let i = 0; i < len; i++) {
  const duck = 1 - 0.35 * Math.min(1, env[i] / 0.08);
  mix[i] = (vo[i] ?? 0) + fx[i] * duck;
}
// a gentle peak limit to -1 dBFS
let peak = 0;
for (const v of mix) peak = Math.max(peak, Math.abs(v));
const lim = 0.891 / Math.max(peak, 0.891);
for (let i = 0; i < len; i++) mix[i] *= lim;

writeWav(path.join(OUT, "sfx.wav"), fx);
writeWav(path.join(OUT, "mix.wav"), mix);
console.log(`${events.length} sounds (${Object.entries(count).map(([k, v]) => `${v} ${k}`).join(", ")}) -> audio/mix.wav, ${(len / SR).toFixed(2)} s, peak scaled by ${lim.toFixed(2)}`);
