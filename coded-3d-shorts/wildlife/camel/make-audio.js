// Sound: every effect is synthesized here (no samples, no music) and placed on the cue the timeline gives it,
// then mixed under the voice.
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

// ---------------- Wild Inside: the channel's own sounds ----------------
// a soft pluck (a thumb piano's tine): a sine with a quick bright partial, and a slow decay
function pluck(x, i0, f, amp, decay = 0.5) {
  for (let i = 0; i0 + i < x.length; i++) {
    const t = i / SR;
    if (t > decay * 7) break;
    const a = (1 - Math.exp(-t / 0.002)) * Math.exp(-t / decay);
    x[i0 + i] += amp * a * (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.05)
      + 0.12 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.02));
  }
}
// sting: the channel's signature, three warm plucks climbing, then a breath of shimmer (about a second)
function sting({ seed = 43 }) {
  const n = N(1.5), x = new Float32Array(n);
  [[0.0, 220.0, 0.9], [0.13, 261.63, 0.8], [0.26, 329.63, 0.85], [0.26, 164.81, 0.35]].forEach(([t0, f, a]) => pluck(x, N(t0), f, a, 0.32));
  const sh = svf(noise(n, seed), (t) => 5200 + 2600 * Math.min(1, t / 0.9), 3.5);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = t < 0.22 ? 0 : Math.min(1, (t - 0.22) / 0.25) * Math.exp(-Math.max(0, t - 0.5) / 0.3);
    x[i] += 1.6 * sh[i] * env * (0.6 + 0.4 * Math.sin(t * 60));
  }
  return peakTo(x, 1);
}
// scan: the X-ray passing, a glassy chord gliding up through a band of air (rev: it climbs from low, slower;
// down: it falls away)
function scan({ dur = 0.8, rev = false, down = false, seed = 47 }) {
  const n = N(dur + 0.25), x = new Float32Array(n);
  const air = svf(noise(n, seed), (t) => { const u = Math.min(1, t / dur); return down ? 4800 - 3200 * u : (rev ? 900 : 1600) + 4200 * u * u; }, 4);
  const ph = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = Math.min(1, t / dur);
    const base = down ? 1320 - 560 * u : rev ? 330 + 760 * Math.pow(u, 1.4) : 660 + 660 * u;
    [1, 1.5, 2.01].forEach((k, j) => { ph[j] += (2 * Math.PI * base * k) / SR; x[i] += (0.32 / (j + 1)) * Math.sin(ph[j]); });
    const env = Math.min(1, t / 0.05) * Math.min(1, Math.max(0, (dur + 0.25 - t) / 0.25)) * (0.85 + 0.15 * Math.sin(t * 90));
    x[i] = env * (x[i] + 1.5 * air[i]);
  }
  return peakTo(x, 1);
}
// heart: a soft lub-dub
function heart({ seed = 53 }) {
  const n = N(0.5), x = new Float32Array(n), nz = svf(noise(n, seed), 140, 0.9, "low");
  for (const [t0, a] of [[0, 1], [0.17, 0.7]]) {
    let ph = 0;
    for (let i = N(t0); i < n; i++) {
      const t = i / SR - t0;
      ph += (2 * Math.PI * (48 + 26 * Math.exp(-t / 0.02))) / SR;
      x[i] += a * (1 - Math.exp(-t / 0.004)) * Math.exp(-t / 0.07) * (Math.sin(ph) + 2.2 * nz[i]);
    }
  }
  return peakTo(x, 1);
}
// step: a soft foot pressing into sand
function step({ seed = 59 }) {
  const n = N(0.16), r = rng(seed), x = noise(n, seed);
  for (let i = 0; i < n; i++) { const t = i / SR; x[i] *= (r() < 0.25 ? 1.8 : 1) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.045); }
  const y = svf(x, 900 + 500 * r(), 0.7, "low");
  return peakTo(y, 1);
}
// sandhiss: sand running over sand, in gusts
function sandhiss({ dur = 3, seed = 61 }) {
  const g = pour({ dur, seed });
  const hi = svf(noise(g.length, seed + 2), 6500, 0.8);
  const y = new Float32Array(g.length);
  for (let i = 0; i < y.length; i++) {
    const t = i / SR;
    const gust = 0.6 + 0.4 * Math.sin(t * 1.9 + 0.5) * Math.sin(t * 0.8);
    y[i] = gust * (0.7 * g[i] + 0.9 * hi[i]) * Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (dur + 0.3 - t) / 0.6));
  }
  return peakTo(y, 1);
}
// squish: something soft pressing shut (a nostril closing; low: the hump slumping)
function squish({ low = false, seed = 67 }) {
  const n = N(low ? 0.5 : 0.28), x = noise(n, seed);
  const y = svf(x, (t) => (low ? 700 : 1600) * Math.exp(-t / (low ? 0.2 : 0.09)) + (low ? 90 : 300), 3);
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= (1 - Math.exp(-t / 0.01)) * Math.exp(-t / (low ? 0.15 : 0.07)); }
  return peakTo(y, 1);
}
// wipe: a soft swipe (the third eyelid)
function wipe({ seed = 71 }) {
  const n = N(0.3), y = svf(noise(n, seed), (t) => 2200 + 3600 * (t / 0.3), 1.8);
  for (let i = 0; i < n; i++) y[i] *= Math.pow(Math.sin(Math.PI * (i / n)), 2);
  return peakTo(y, 1);
}
// crunch: a bite through dry twigs: a cluster of cracks
function crunch({ seed = 73 }) {
  const n = N(0.22), x = new Float32Array(n), r = rng(seed);
  for (let k = 0; k < 9; k++) {
    const i0 = Math.floor(Math.pow(r(), 1.5) * N(0.16)), len = N(0.004 + 0.01 * r()), a = 0.4 + 0.6 * r();
    for (let i = 0; i < len && i0 + i < n; i++) x[i0 + i] += a * (r() * 2 - 1) * (1 - i / len);
  }
  return peakTo(svf(x, 2600, 0.8), 1);
}
// slide: something hard sliding down a tube
function slide({ dur = 1.5, seed = 79 }) {
  const n = N(dur), y = svf(noise(n, seed), (t) => 2400 - 1700 * Math.min(1, t / dur), 6);
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= Math.min(1, t / 0.08) * Math.min(1, Math.max(0, (dur - t) / 0.3)) * (0.7 + 0.3 * Math.sin(t * 40)); }
  return peakTo(y, 1);
}
// gulp: a swallow, a low bubble that drops
function gulp({ seed = 83 }) {
  const n = N(0.3), x = new Float32Array(n), r = rng(seed);
  let ph = 0;
  const p = 0.9 + 0.2 * r();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * (210 - 120 * Math.min(1, t / 0.12)) * p) / SR;
    x[i] = (1 - Math.exp(-t / 0.008)) * Math.exp(-t / 0.07) * Math.sin(ph);
  }
  const w = pour({ dur: 0.12, water: true, seed });
  for (let i = 0; i < w.length && i < n; i++) x[i] += 0.25 * w[i];
  return peakTo(x, 1);
}
// sizzle: heat, a faint crackle in high air
function sizzle({ dur = 1.2, seed = 89 }) {
  const n = N(dur), r = rng(seed), x = svf(noise(n, seed), 7000, 1.2);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    x[i] *= (0.5 + (r() < 0.004 ? 6 : 0)) * Math.min(1, t / 0.2) * Math.min(1, Math.max(0, (dur - t) / 0.4));
  }
  return peakTo(x, 1);
}
// drip: sweat, a few drops
function drip({ dur = 1.5, seed = 97 }) {
  const n = N(dur + 0.1), x = new Float32Array(n), r = rng(seed);
  for (let k = 0, cnt = Math.max(2, Math.round(dur * 2.2)); k < cnt; k++) {
    const i0 = Math.floor(r() * N(dur)), f0 = 900 + 700 * r(), len = N(0.06);
    for (let i = 0; i < len && i0 + i < n; i++) {
      const t = i / SR;
      x[i0 + i] += Math.sin(2 * Math.PI * f0 * (1 + 9 * t) * t) * Math.exp(-t / 0.018);
    }
  }
  return peakTo(x, 1);
}

const SYNTH = { pop, tick, whoosh, thump, hiss, pour, splash, scratch, wind, sting, scan, heart, step, sandhiss, squish, wipe, crunch, slide, gulp, sizzle, drip };
// how loud each kind sits under the voice (before the per-event gain)
const LEVEL = { pop: 0.28, tick: 0.18, whoosh: 0.22, thump: 0.42, hiss: 0.07, pour: 0.2, splash: 0.22, scratch: 0.08, wind: 0.13,
  sting: 0.42, scan: 0.17, heart: 0.3, step: 0.1, sandhiss: 0.09, squish: 0.16, wipe: 0.08, crunch: 0.17, slide: 0.08, gulp: 0.26, sizzle: 0.06, drip: 0.12 };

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
