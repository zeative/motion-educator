// The shot list and everything that happens in it. Every time here comes from src/cues.js: no second is typed
// by hand. Format (Wild Inside, "X-ray"): a threat, "Look inside", the skin turns to ghost and the part that
// answers the threat lights up and works, then it gets its name.
import * as THREE from "three";
import { C, W as WORD, S, E, CUT, END } from "./cues.js";
import { W as FW, H as FH, shared, glow, mesh } from "./core.js";
import { groundY, BUSH, POOL } from "./world.js";
import { STOP, GAIT } from "./camel.js";
import {
  clamp, lerp, smooth, easeInOut, easeOut, span, hash, pop,
  drawCaption, drawTag, drawBubble, drawLabel, drawMark, drawTick, drawWavyArrow, drawTimeLabel,
  drawThermo, drawDrop, drawStamp, drawSand, drawScan, drawStars, drawPing, TEAL, CREAM,
} from "./fx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const HEADING = -Math.PI / 2;     // the camel walks toward −x: its +z is the world's −x, its +x (left) is the world's +z

// ---------------- when things happen ----------------
export const T = {};
// the walks: [t0, t1, d0, d1]; every stop is a moment with all four feet down
T.walks = [
  [1.15, C.wind + 0.35, 0, STOP(7)],
  [C.daysGo - 0.05, CUT(15) - 0.3, STOP(7), STOP(9)],
  [C.last - 0.15, C.water + 0.45, STOP(9), STOP(10)],
  [C.exactly - 0.25, END + 2.5, STOP(10), STOP(10) + 14],
];
export const X0 = 2.6 + STOP(7);   // where the camel starts, so that the first stop is at x = 2.6
T.back0 = CUT(30);                 // "Look again": the X-ray scans back over the instinct shot
T.back1 = CUT(31);
T.gust = E(36) + 0.12;             // the last gust of sand wipes the set clean
T.reset = T.gust + 0.42;           // under the gust the set is the first frame again
T.wallIn = CUT(4) + 0.1;
T.wallHit = C.sand + 0.35;

export function sceneTime(t) {
  return t >= T.reset ? 0 : t;
}

// ---------------- keyframed numbers ----------------
function keys(list) {
  return (st) => {
    if (st <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
      if (st <= list[i][0]) {
        const [t0, v0] = list[i - 1], [t1, v1] = list[i];
        return t1 > t0 ? lerp(v0, v1, smooth((st - t0) / (t1 - t0))) : v1;
      }
    }
    return list[list.length - 1][1];
  };
}

// ---------------- the camel's path ----------------
function walkD(st, [t0, t1, d0, d1], acc = 0.7) {
  const TT = t1 - t0, a = Math.min(acc, TT / 2), v = (d1 - d0) / (TT - a);
  const u = clamp(st - t0, 0, TT);
  let d;
  if (u < a) d = (0.5 * v / a) * u * u;
  else if (u < TT - a) d = 0.5 * v * a + v * (u - a);
  else { const r = TT - u; d = d1 - d0 - (0.5 * v / a) * r * r; }
  return d0 + d;
}
export function distAt(st) {
  let d = 0;
  for (const w of T.walks) { if (st < w[0]) break; d = walkD(st, w); }
  return d;
}
const Xc = (st) => X0 - distAt(st);
const cl = (lx, ly, lz, st) => [Xc(st) - lz, ly, lx];

// the head: x y z (camel space), pitch, yaw, roll
const HEADS = {
  rest: [0, 2.16, 1.42, 0.12, 0, 0],
  storm: [0, 1.98, 1.48, 0.32, 0, 0],
  bush: [-0.5, 1.08, 1.48, 0.62, -0.5, 0],
  look: [0.05, 2.2, 1.38, 0.05, 0.45, 0.04],
  drink: [-0.6, 0.38, 1.5, 1.12, -0.42, 0],
  proud: [0, 2.26, 1.34, -0.06, 0.14, 0],
  chew: [-0.05, 1.66, 1.5, 0.36, -0.12, 0],
};
const HEADK = [
  [0, "rest"], [C.wind + 0.1, "rest"], [C.wind + 1.0, "storm"], [C.passes - 0.1, "storm"], [C.lunch - 0.2, "rest"], [C.thorn + 0.45, "bush"],
  [C.shred + 0.1, "bush"], [C.shred + 0.75, "chew"], [CUT(14) - 0.1, "chew"], [C.daysGo + 0.45, "rest"], [C.heard - 0.1, "rest"], [C.heard + 0.45, "look"], [C.look3 - 0.3, "look"], [C.look3 + 0.25, "rest"],
  [C.finds - 0.25, "rest"], [C.water + 0.6, "drink"], [CUT(22) + 0.35, "drink"], [CUT(22) + 1.3, "rest"],
  [C.built - 0.1, "rest"], [C.built + 0.5, "proud"], [CUT(27) + 0.4, "proud"], [CUT(27) + 1.1, "rest"],
];
function headAt(st) {
  if (st <= HEADK[0][0]) return HEADS[HEADK[0][1]];
  for (let i = 1; i < HEADK.length; i++) {
    if (st <= HEADK[i][0]) {
      const [t0, a] = HEADK[i - 1], [t1, b] = HEADK[i];
      const u = smooth((st - t0) / Math.max(1e-6, t1 - t0));
      return HEADS[a].map((v, k) => lerp(v, HEADS[b][k], u));
    }
  }
  return HEADS[HEADK[HEADK.length - 1][1]];
}
const eul = new THREE.Euler();
// a point in head space → world (without the walking bob, so the camera stays calm)
function hw(st, ox = 0, oy = 0, oz = 0) {
  const h = headAt(st);
  const v = V(ox, oy, oz).applyEuler(eul.set(h[3], h[4], h[5], "YXZ")).add(V(h[0], h[1], h[2]));
  return cl(v.x, v.y, v.z, st);
}

// blinks: every three or four seconds, and one on "blink"
const BLINKS = (() => {
  const L = [C.blink + 0.05];
  for (let t = 1.7, i = 0; t < END; t += 2.7 + 1.6 * hash(i * 3.3), i++) if (Math.abs(t - C.blink) > 1) L.push(t);
  return L;
})();
function blinkAt(st) {
  let b = 0;
  for (const t0 of BLINKS) { const u = (st - t0) / 0.2; if (u >= 0 && u < 1) b = Math.max(b, Math.sin(Math.PI * u)); }
  return b;
}
const NOSTRIL = keys([[0, 0], [C.breath - 0.1, 0], [C.breath + 0.15, -0.7], [C.breath + 0.7, 0], [C.squeeze - 0.05, 0], [C.shut, 1], [C.passes, 1], [C.passes + 0.5, 0]]);
const DROOP = keys([[0, 0.3], [C.wind, 0.3], [C.wind + 0.8, 0.62], [C.passes, 0.62], [C.passes + 0.5, 0.3], [C.night, 0.3], [C.night + 0.6, 0.6], [CUT(34), 0.6], [CUT(34) + 0.5, 0.3]]);
const EARS = keys([[0, 0], [C.wind, 0], [C.wind + 0.6, 1], [C.passes, 1], [C.passes + 0.6, 0]]);
const CHEW = keys([[0, 0], [C.thorn + 0.55, 0], [C.thorn + 0.85, 1], [CUT(14) - 0.2, 1], [CUT(14) + 0.2, 0], [C.reading - 0.2, 0], [C.reading + 0.2, 0.7], [CUT(28) + 0.3, 0.7], [CUT(28) + 0.7, 0]]);
const FAT = keys([[0, 1], [C.burns - 0.1, 1], [C.sags + 0.3, 0.42]]);
const SAG = keys([[0, 0], [C.sags - 0.15, 0], [C.sags + 0.45, 1]]);
const SWELL = keys([[0, 0], [C.swell, 0], [C.twice + 0.35, 1], [CUT(26) + 0.6, 1], [CUT(26) + 1.4, 0]]);
const SQUEEZE = keys([[0, 0], [C.slip - 0.1, 0], [C.slip + 0.4, 1], [C.swell - 0.3, 1], [C.swell + 0.1, 0]]);
const SWEAT = keys([[0, 0], [C.sweat - 0.35, 0], [C.sweat + 0.35, 1], [T.back0, 1], [T.back0 + 0.25, 0]]);
// body temperature, °C
const TEMP = keys([
  [0, 37], [CUT(27), 38.6], [C.wrong, 39.6], [C.past, 39.8], [C.forty + 0.5, 41], [CUT(31), 41], [C.day - 0.1, 41], [C.day + 0.4, 34],
  [C.t34 + 0.25, 34], [C.t41 + 0.35, 41], [C.night - 0.1, 41], [C.free + 0.2, 34], [CUT(35), 34], [C.hot - 0.2, 38], [C.hot + 0.4, 41],
]);
const heatOf = (st) => clamp((TEMP(st) - 34) / 7);

// ---------------- the X-ray ----------------
// A look inside sweeps a plane across part of the camel (scanned where dot(n, p) < w); only `show` lights up.
// It scans back out the same way. `cont` hands straight on to the next look without scanning out.
const AX = { x: [1, 0, 0], down: [0, -1, 0], up: [0, 1, 0] };
const XR = [
  { a: C.look1 - 0.02, dur: 0.75, b: CUT(9) - 0.5, ax: "x", from: (st) => Xc(st) - 2.0, to: (st) => Xc(st) - 1.0, show: { shields: 1 } },
  { a: C.look2 - 0.02, dur: 0.75, b: CUT(14) - 0.5, ax: "x", from: (st) => Xc(st) - 2.2, to: (st) => Xc(st) - 0.4, show: { spikes: 1 } },
  { a: C.look3 - 0.02, dur: 0.75, b: CUT(20) - 0.45, ax: "down", from: () => -2.75, to: () => -0.95, show: { fuel: 1 } },
  { a: C.look4 - 0.02, dur: 0.75, b: CUT(26), cont: true, ax: "x", from: (st) => Xc(st) - 1.95, to: (st) => Xc(st) - 0.4, show: { blood: 1 } },
  { a: CUT(26), dur: 0.9, b: C.built + 0.05, ax: "x", from: (st) => Xc(st) - 0.4, to: (st) => Xc(st) + 1.25, back: (st) => Xc(st) - 2.0, show: { shields: 1, spikes: 1, fuel: 1, blood: 1 }, cont0: true },
  { a: C.afternoon + 0.25, dur: 0.6, b: C.instinct - 0.45, ax: "down", from: () => -2.75, to: () => -0.95, show: { heat: 1 } },
  // "Look again": the scan runs back the other way, up from the feet, and the X-ray stays on through the day and the night
  { a: T.back0, dur: T.back1 - T.back0 - 0.05, b: CUT(34) + 0.05, ax: "up", from: () => -0.15, to: () => 3.4, show: { heat: 1 }, screen: true },
  { a: C.runs - 0.05, dur: 0.35, b: C.hotEnd - 0.25, ax: "x", from: (st) => Xc(st) - 2.0, to: (st) => Xc(st) + 1.3, show: { heat: 1 } },
];
const OUT = 0.42;
function xrayAt(st) {
  let s = null;
  for (const x of XR) if (st >= x.a && st < x.b + (x.cont ? 0 : OUT)) s = x;
  if (!s) return null;
  const into = easeInOut(span(st, s.a, s.a + s.dur));
  const out = s.cont ? 0 : easeInOut(span(st, s.b, s.b + OUT));
  const w0 = s.from(st), w1 = s.to(st), wb = s.back ? s.back(st) : w0;
  const w = out > 0 ? lerp(w1, wb, out) : lerp(w0, w1, into);
  const band = Math.max(1 - smooth(span(st, s.a + s.dur, s.a + s.dur + 0.35)), out > 0 && out < 1 ? 1 : 0);
  const wash = (s.cont0 || s.screen ? 1 : smooth(span(st, s.a, s.a + 0.3))) * (1 - smooth(span(st, s.b + 0.1, s.b + OUT)));
  // a screen-swept look: the wash comes in below the scan bar, not all at once
  const sweep = s.screen && st < s.a + s.dur + 0.02 ? into : -1;
  return { s, n: AX[s.ax], w, band, wash, show: s.show, sweep };
}

// ---------------- the shots ----------------
// A camera is { look:[x,y,z], yaw, pitch (degrees), dist }: it orbits its look point. yaw 0 looks at the camel's
// left side; negative yaw comes round to its face.
const cam = (look, yaw, pitch, dist) => ({ look, yaw, pitch, dist });
export const OPEN = cam([10.2, 2.5, -3], 0, 3, 24);

const SHOTS = [];
function shot(t0, t1, from, to, extra = {}) { SHOTS.push({ t0, t1, from, to, ...extra }); }
const fn = (t0, t1, f, extra = {}) => shot(t0, t1, null, null, { fn: f, ...extra });
const U = (st, a, b) => easeInOut(span(st, a, b));

// hook
shot(0, CUT(2), OPEN, cam([8.6, 2.2, -1.5], -4, 3, 19));
fn(CUT(2), CUT(3), (st) => { const u = span(st, CUT(2), CUT(3)); return cam([lerp(7.6, 4.4, u), 1.75, 0], -50, 3, lerp(12.5, 10.5, u)); });
fn(CUT(3), CUT(4), (st) => { const u = U(st, CUT(3), CUT(4)); return cam(cl(0, 1.75, 0.55, st), lerp(-64, -50, u), 2, lerp(6.4, 5.9, u)); });
// loop 1: sand
fn(CUT(4), CUT(5), (st) => { const u = U(st, CUT(4), CUT(5)); return cam([lerp(1.2, 1.6, u), 3.0, 0], 12, 3, lerp(21, 17, u)); });
fn(CUT(5), CUT(6), (st) => { const u = U(st, CUT(5), CUT(6)); return cam(hw(st, 0, 0, 0.12), lerp(-22, -16, u), 4, lerp(1.95, 1.7, u)); });
fn(CUT(6), CUT(7), (st) => { const u = U(st, CUT(6), CUT(7)); return cam(hw(st, 0, 0, 0.1), lerp(-14, -6, u), 4, lerp(1.6, 1.35, u)); });
fn(CUT(7), C.lashes - 0.3, (st) => { const u = U(st, CUT(7), C.lashes - 0.3); return cam(hw(st, 0.01, -0.01, 0.32), lerp(-42, -34, u), lerp(24, 20, u), lerp(0.9, 0.78, u)); });
fn(C.lashes - 0.3, C.clear - 0.25, (st) => { const u = U(st, C.lashes - 0.3, C.clear - 0.25); return cam(hw(st, 0.11, 0.06, 0.08), lerp(-26, -20, u), 8, lerp(0.78, 0.66, u)); });
fn(C.clear - 0.25, CUT(8), (st) => { const u = U(st, C.clear - 0.25, CUT(8)); return cam(hw(st, 0.115, 0.05, 0.07), lerp(-16, -10, u), 6, lerp(0.56, 0.5, u)); });
fn(CUT(8), CUT(9), (st) => { const u = U(st, CUT(8), CUT(9)); return cam(hw(st, 0, 0, 0.12), lerp(-22, -18, u), 4, lerp(1.45, 1.6, u)); });
// loop 2: thorns
fn(CUT(9), CUT(10), (st) => { const u = U(st, CUT(9), CUT(10)); return cam([lerp(1.4, 1.2, u), 1.55, 0], -22, 6, lerp(9.5, 8.2, u)); });
fn(CUT(10), CUT(11), (st) => { const u = U(st, CUT(10), CUT(11)); return cam(hw(st, 0, -0.08, 0.24), lerp(-78, -70, u), 12, lerp(1.45, 1.25, u)); });
fn(CUT(11), CUT(12), (st) => { const u = U(st, CUT(11), CUT(12)); return cam(hw(st, 0, -0.02, 0.12), lerp(-8, -2, u), 6, lerp(1.55, 1.3, u)); });
fn(CUT(12), C.point - 0.2, (st) => { const u = U(st, CUT(12), C.point - 0.2); return cam(hw(st, 0.02, -0.06, 0.18), lerp(-4, 2, u), 4, lerp(0.95, 0.85, u)); });
fn(C.point - 0.2, C.lips - 0.25, (st, ctx) => {
  const u = U(st, C.point - 0.05, C.throat + 0.7);
  const a = V(...hw(st, 0.02, -0.06, 0.18)), b = ctx.neck(0.5);
  return cam(a.lerp(b, u).toArray(), 2, 4, lerp(0.95, 1.55, u));
});
fn(C.lips - 0.25, CUT(13), (st) => { const u = U(st, C.lips - 0.25, CUT(13)); return cam(hw(st, 0, -0.06, 0.26), lerp(-44, -36, u), 8, lerp(1.15, 1.02, u)); });
fn(CUT(13), CUT(14), (st) => { const u = U(st, CUT(13), CUT(14)); return cam(hw(st, 0, -0.02, 0.15), lerp(-16, -12, u), 6, lerp(1.9, 2.1, u)); });
// loop 3: the hump
fn(CUT(14), CUT(15), () => cam([1.2, 3.1, 0], 0, 4, 19));
fn(CUT(15), CUT(16), (st) => { const u = U(st, CUT(15), CUT(16)); return cam(cl(0, 1.85, 0.55, st), lerp(18, 14, u), 6, lerp(6.8, 6.3, u)); });
fn(CUT(16), CUT(17), (st) => { const u = U(st, CUT(16), CUT(17)); return cam(cl(0, 2.0, 0.1, st), 15, 9, lerp(4.9, 4.4, u)); });
fn(CUT(17), C.lean - 0.3, (st) => { const u = U(st, CUT(17), C.lean - 0.3); return cam(cl(0, 2.02, -0.04, st), lerp(12, 6, u), 13, lerp(3.0, 2.6, u)); });
fn(C.lean - 0.3, CUT(18), (st) => { const u = U(st, C.lean - 0.3, CUT(18)); return cam(cl(0, 1.5, 0.4, st), 2, 3, lerp(8.2, 7.7, u)); });
fn(CUT(18), CUT(19), (st) => { const u = U(st, CUT(18), CUT(19)); return cam(cl(0, 1.95, -0.04, st), lerp(6, 3, u), 8, lerp(3.3, 3.6, u)); });
fn(CUT(19), CUT(20), (st) => { const u = U(st, CUT(19), CUT(20)); return cam(cl(0, 1.8, 0.3, st), lerp(12, 8, u), 5, lerp(5.6, 5.3, u)); });
// loop 4: water and blood
fn(CUT(20), CUT(21), (st) => { const u = U(st, CUT(20), CUT(21)); return cam([lerp(-1.4, -1.9, u), 1.15, -0.7], lerp(-22, -28, u), 8, lerp(10, 9, u)); });
fn(CUT(21), CUT(22), (st) => { const u = U(st, CUT(21), CUT(22)); return cam(cl(-0.3, 0.95, 1.15, st), lerp(-42, -36, u), 6, lerp(3.7, 3.3, u)); });
fn(CUT(22), CUT(23), (st) => { const u = U(st, CUT(22), CUT(23)); return cam(cl(0, 1.7, 0.95, st), lerp(-14, -8, u), 4, lerp(3.3, 3.0, u)); });
fn(CUT(23), CUT(24), (st) => { const u = U(st, CUT(23), CUT(24)); return cam(cl(0, 1.8, 1.0, st), lerp(-8, -3, u), 4, lerp(3.1, 2.6, u)); });
fn(CUT(24), CUT(25), (st, ctx) => {
  const u = U(st, CUT(24), CUT(25));
  const p = ctx.neck(lerp(0.34, 0.56, u)).add(V(0, 0, 0.1));
  return cam(p.toArray(), lerp(-3, 3, u), 3, lerp(0.74, 0.64, u));
});
fn(CUT(25), CUT(26), (st) => { const u = U(st, CUT(25), CUT(26)); return cam(cl(0, 1.85, 0.95, st), lerp(-8, -4, u), 4, lerp(2.4, 2.6, u)); });
// the false ending
fn(CUT(26), CUT(27), (st) => { const u = U(st, CUT(26), CUT(27)); return cam(cl(0, 1.2, 0.35, st), lerp(0, 4, u), 3, lerp(8.2, 9.2, u)); });
fn(CUT(27), CUT(28), (st) => { const u = U(st, CUT(27), CUT(28)); return cam(cl(0, 1.85, 0.6, st), lerp(-30, -26, u), 4, lerp(6.0, 5.6, u)); });
// the twist
fn(CUT(28), CUT(29), (st) => { const u = U(st, CUT(28), CUT(29)); return cam(cl(0, 1.3, 0.3, st), lerp(0, 6, u), 3, lerp(9.0, 8.4, u)); });
fn(CUT(29), CUT(30), (st) => { const u = U(st, CUT(29), CUT(30)); return cam(cl(0, 1.75, 0.75, st), lerp(8, 4, u), 5, lerp(6.2, 5.8, u)); });
fn(CUT(30), CUT(31), (st) => { const u = U(st, CUT(30), CUT(31)); return cam(cl(0, 1.75, 0.75, st), lerp(4, 2, u), 5, lerp(5.8, 5.5, u)); });
fn(CUT(31), CUT(32), () => cam(cl(0, 2.7, 0.3, CUT(31)), 0, 4, 12.5));
fn(CUT(32), CUT(33), (st) => { const u = U(st, CUT(32), CUT(33)); return cam(cl(0, 1.7, 0.7, st), lerp(-12, -8, u), 4, lerp(7.2, 6.6, u)); });
fn(CUT(33), CUT(34), (st) => { const u = U(st, CUT(33), CUT(34)); return cam(cl(0, 2.3, 0.3, CUT(33)), lerp(6, 2, u), 5, lerp(10, 9.2, u)); });
fn(CUT(34), CUT(35), (st) => { const u = U(st, CUT(34), CUT(35)); return cam([lerp(-1.0, -1.6, u), 2.6, 0], lerp(-18, -12, u), 4, lerp(8.6, 8.0, u)); });
// the rule
fn(CUT(35), CUT(36), (st) => { const u = U(st, CUT(35), CUT(36)); return cam([lerp(-3.4, -4.4, u), 2.3, 0], lerp(2, -4, u), 4, 14); });
fn(CUT(36), T.reset, (st) => { const u = U(st, CUT(36), T.reset); return cam(cl(0, 1.7, 0.4, st), lerp(-6, -12, u), 4, lerp(9.5, 8.6, u)); });
shot(T.reset, END + 1, OPEN, OPEN);

function shotAt(st) {
  for (const s of SHOTS) if (st >= s.t0 && st < s.t1) return s;
  return SHOTS[0];
}
function camAt(st, ctx) {
  const s = shotAt(st);
  let k;
  if (s.fn) k = s.fn(st, ctx);
  else {
    const u = (s.ease ?? easeInOut)(span(st, s.t0, s.t1));
    k = { look: [0, 1, 2].map((i) => lerp(s.from.look[i], s.to.look[i], u)), yaw: lerp(s.from.yaw, s.to.yaw, u), pitch: lerp(s.from.pitch, s.to.pitch, u), dist: lerp(s.from.dist, s.to.dist, u) };
  }
  const look = V(...k.look), yaw = k.yaw * D2R, pitch = k.pitch * D2R;
  const pos = look.clone().add(V(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)).multiplyScalar(k.dist));
  return { pos, look, dist: k.dist, shot: s };
}

// a hit gets a quarter second of camera shake
const SHAKES = [
  { t: T.wallHit, a: 0.5 },
  { t: C.thorn, a: 0.25 },
  { t: C.fat + 0.12, a: 0.35 },
  { t: C.sags + 0.4, a: 0.3 },
  { t: C.water, a: 0.3 },
];
function shake(st, dist) {
  const v = V(0, 0, 0);
  for (const s of SHAKES) {
    const u = (st - s.t) / 0.25;
    if (u < 0 || u > 1) continue;
    const k = s.a * (1 - u) * (dist / 40);
    v.x += k * Math.sin(st * 97.0 + 1.3);
    v.y += k * Math.sin(st * 83.0 + 2.1);
  }
  return v;
}

// ---------------- the timeline ----------------
export function buildTimeline({ scene, camera, world, camel, puffs, core, opts }) {
  const VO = window.VO;
  const proj = new THREE.Vector3();
  const project = (p) => {
    proj.copy(p).project(camera);
    return { x: (proj.x * 0.5 + 0.5) * FW, y: (0.5 - proj.y * 0.5) * FH, z: proj.z };
  };
  const ctx = { neck: (u) => camel.neckWorld(u) };
  const post = { tintMul: [1, 1, 1], tintAdd: [0, 0, 0], tintAmt: 0, glitch: 0, seed: 0 };
  const sunNow = { dir: null, on: false };
  let scanBar = null;

  // sand grains that blow at the eye and stick in the lashes (they show inside the X-ray)
  const grainM = glow(0xffd98a);
  const grains = Array.from({ length: 16 }, () => {
    const m = mesh(new THREE.SphereGeometry(0.0075, 8, 6), grainM);
    m.visible = false;
    scene.add(m);
    return m;
  });

  // footprints: every landing of every foot, with the distance walked when it lands
  const LEGS = [{ hx: 0.2, hz: 0.56, phi: 0 }, { hx: -0.2, hz: 0.56, phi: 0.5 }, { hx: 0.2, hz: -0.6, phi: 0 }, { hx: -0.2, hz: -0.6, phi: 0.5 }];
  const dMax = T.walks[3][3];
  const PRINTS = [];
  for (const L of LEGS) for (let n = -1; n < 40; n++) {
    const dl = (n - L.phi) * GAIT.S;
    if (dl > dMax) continue;
    const P = (n + 0.3 - L.phi) * GAIT.S + L.hz;
    PRINTS.push({ dl, x: X0 - P, z: L.hx * 1.02, left: L.hx > 0 });
  }
  const dWall = distAt(T.wallIn);

  // ---- puffs ----
  function puffList() {
    const L = [];
    L.push({ t0: C.thorn - 0.06, p: [BUSH.x, 0.5, BUSH.z + 0.3], size: 0.7, n: 12, seed: 1, kind: "dust" });
    L.push({ t0: C.daysGo - 0.02, p: [BUSH.x, 0.35, BUSH.z], size: 0.6, n: 10, seed: 2, kind: "dust" });
    L.push({ t0: C.water - 0.06, p: [POOL.x, 0.15, POOL.z], size: 0.85, n: 10, seed: 3, kind: "water", rise: 0.1 });
    L.push({ t0: C.water - 0.02, p: [POOL.x + 1.2, 0.1, POOL.z + 0.7], size: 0.8, n: 8, seed: 4, kind: "dust" });
    // grit hits the face in the storm
    for (let i = 0; i < 9; i++) {
      const tk = CUT(5) + 0.1 + i * 0.25;
      L.push({ t0: tk, p: hw(tk, 0.06 * (hash(i) - 0.5), 0.02 + 0.08 * hash(i + 3), 0.18 + 0.2 * hash(i + 7)), size: 0.07, n: 5, seed: 10 + i, kind: "dust", dur: 0.45, rise: 0 });
    }
    // dust at each stop and kicked up by the storm
    L.push({ t0: T.wallHit - 0.15, p: [Xc(T.wallHit) - 2.5, 0.6, 1.2], size: 1.4, n: 12, seed: 30, kind: "dust", dur: 0.9 });
    // the closing gust: the whole set goes behind a cloud of sand
    {
      const k = camAt(T.reset - 0.01, ctx);
      const f = k.look.clone().sub(k.pos).normalize(), r = V(0, 1, 0).cross(f).normalize().negate(), up = r.clone().cross(f);
      [[-1.2, -1.9], [0.2, -2.1], [1.3, -1.6], [-1.0, 0], [0.9, 0.2], [-1.2, 1.9], [0.4, 2.1], [0, -0.6], [0, 1.0]].forEach(([dx, dy], i) => {
        const p = k.pos.clone().addScaledVector(f, 6.5 + 0.4 * hash(i)).addScaledVector(r, dx).addScaledVector(up, dy);
        L.push({ t0: T.gust - 0.03 * i, p: p.toArray(), size: 2.0, n: 14, seed: 200 + i, dur: 1.0, rise: 0.05, ballScale: 1.3, real: true, kind: "dust" });
      });
    }
    [[8.4, 1.2, 13, 2.4], [10.2, 1.0, 13.5, 2.6], [12, 1.4, 12.5, 2.4], [8.8, 3.2, 12.5, 2.6], [11.4, 3.4, 13, 2.6], [9.2, 5.3, 12.5, 2.5], [11.2, 5.6, 12, 2.5], [10.2, 7.0, 12, 2.4], [10.4, 2.4, 14.5, 2.2]].forEach(([x, y, z, size], i) =>
      L.push({ t0: T.reset - 0.28 - 0.02 * i, p: [x, y, z], size, n: 14, seed: 220 + i, dur: 1.05, rise: 0.05, ballScale: 1.25, real: true, kind: "dust" }));
    return L;
  }
  const PUFFS = puffList();

  // ---- the pose of the camel at scene time st ----
  function poseAt(st, xr) {
    const d = distAt(st);
    const v = (distAt(st + 0.05) - distAt(st - 0.05)) / 0.1;
    const h = headAt(st);
    const wipes = [C.sweeps, C.wiper].reduce((w, t0) => { const u = (st - t0) / 0.55; return u >= 0 && u < 1 ? Math.max(w, Math.sin(Math.PI * u)) : w; }, 0);
    const gulpT = st - (C.gulps - 0.15);
    const gulping = st >= C.gulps - 0.15 && st < CUT(22) + 0.2;
    const thornK = st >= C.lined - 0.3 && st < C.throat + 0.9 ? smooth(span(st, C.point - 0.05, C.throat + 0.75)) : -1;
    return {
      t: st, x: X0 - d, y: 0, z: 0, heading: HEADING, dist: d, walk: clamp(v / 1.1),
      head: { pos: [h[0], h[1], h[2]], pitch: h[3], yaw: h[4], roll: h[5] },
      blink: Math.max(blinkAt(st), st > C.night + 0.4 && st < CUT(34) ? 0.55 : 0),
      droop: DROOP(st), nostril: NOSTRIL(st), earsBack: EARS(st), wipe: wipes,
      chew: CHEW(st), jawOpen: 0.22 * Math.exp(-Math.pow((st - (C.thorn + 0.5)) / 0.15, 2)) + (gulping ? 0.06 * (0.5 + 0.5 * Math.sin(gulpT * 11.4)) : 0),
      fat: FAT(st), sag: SAG(st) + (st > C.sags + 0.45 ? 0.12 * Math.exp(-(st - C.sags - 0.45) * 3.5) * Math.sin((st - C.sags - 0.45) * 16) : 0),
      heat: heatOf(st), heatPulse: 1, sweat: SWEAT(st),
      flow: st * 0.09, swell: SWELL(st), squeeze: SQUEEZE(st),
      gulp: gulping ? (gulpT / 0.55) % 1 : -1,
      thorn: thornK,
      show: xr ? xr.show : {},
    };
  }

  // ---- the sun (and the time of day) ----
  // sky: how the light and the sun move; returns the wash, the sun's screen-relative place and the night amount
  const sunFixed = V(0.18, 0.3, -1).normalize();
  function skyAt(st) {
    // time-lapse days: three quick sun arcs
    if (st >= CUT(14) && st < CUT(15)) {
      const u = 0.12 + 2.76 * span(st, CUT(14) + 0.05, CUT(15) - 0.05);
      const k = u % 1;
      return { arc: k, night: 0.85 * clamp(1 - Math.min(k, 1 - k) / 0.1), day: Math.floor(u) + 2 };
    }
    if (st >= CUT(31) && st < CUT(33)) return { arc: lerp(0.08, 0.78, smooth(span(st, C.day - 0.2, C.t41 + 0.5))), night: 0, golden: smooth(span(st, C.t41 - 0.6, C.t41 + 0.6)) * 0.8 };
    if (st >= CUT(33) && st < CUT(34)) return { arc: -1, night: smooth(span(st, CUT(33), CUT(33) + 0.6)) };
    if (st >= CUT(34) && st < CUT(35)) return { arc: -1, night: 1 - smooth(span(st, CUT(34), CUT(34) + 0.9)), dawn: 1 - smooth(span(st, CUT(34) + 1.5, CUT(35))) };
    if (st >= CUT(27) && st < T.back1) return { arc: 0.86, night: 0, golden: smooth(span(st, CUT(27), CUT(28) + 0.5)) };
    return { arc: -1, night: 0 };
  }

  // ---- per frame ----
  function apply(t) {
    const st = sceneTime(t);
    const xr = xrayAt(st);
    const pose = poseAt(st, xr);
    camel.setPose(pose);

    // ---- camera ----
    const c = camAt(st, ctx);
    camera.position.copy(c.pos).add(shake(st, c.dist));
    camera.lookAt(c.look);
    camera.near = clamp(c.dist * 0.04, 0.02, 1.0);
    camera.far = c.dist + 1600;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ---- X-ray ----
    if (xr) {
      shared.uXray.value = 1;
      shared.uScan.value.set(xr.n[0], xr.n[1], xr.n[2], xr.w);
      shared.uScanBand.value = xr.band;
    } else {
      shared.uXray.value = 0;
      shared.uScan.value.set(0, 0, 1, -1e6);
      shared.uScanBand.value = 0;
    }
    const xw = xr ? xr.wash : 0;

    // ---- the sun ----
    const sky = skyAt(st);
    const sun = world.sun;
    let sunDir = sunFixed.clone();
    if (sky.arc >= 0) {
      // the arc is drawn across the frame: from low left (morning) over the top to low right (evening)
      const fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion);
      const th = Math.tan(20 * D2R), tw = th * (FW / FH);
      const sx = lerp(-1.15, 1.15, sky.arc) * tw, sy = lerp(-0.12, 0.78, Math.sin(Math.PI * sky.arc)) * th;
      sunDir = fwd.clone().add(right.multiplyScalar(sx)).add(up.multiplyScalar(sy)).normalize();
    }
    sun.position.copy(camera.position).addScaledVector(sunDir, 1200);
    sun.lookAt(camera.position);
    sun.visible = sky.night < 0.5;
    sunNow.dir = sunDir; sunNow.on = sun.visible;
    const golden = sky.golden ?? 0;
    world.sunDisc.material.uniforms.uColor.value.setHex(0xfff4d6).lerp(new THREE.Color(0xffc27a), golden);
    world.sunHalo.material.uniforms.uColor.value.setHex(0xfde4ad).lerp(new THREE.Color(0xffb36b), golden);

    // ---- the sand storm ----
    {
      const s = world.storm;
      const u = span(st, T.wallIn, T.wallHit);
      s.group.visible = u > 0 && u < 1;
      if (s.group.visible) {
        const front = lerp(-42, Xc(st) - 1.6, easeOut(u));
        s.balls.forEach((m, i) => {
          const d = m.userData;
          const roll = st * 1.3 + d.ph;
          m.position.set(front + d.x + 1.2 * Math.sin(roll), d.y + 0.6 * Math.sin(roll * 1.3), d.z);
          m.scale.setScalar(d.r * (1 + 0.08 * Math.sin(roll * 2)));
        });
      }
    }
    const STORM = keys([[0, 0], [T.wallHit - 0.6, 0], [T.wallHit, 1], [C.passes - 0.1, 1], [C.lunch, 0]])(st);

    // ---- props ----
    {
      const b = world.bush;
      const s = pop(st, C.thorn, 0.45) * (1 - 0.3 * smooth(span(st, C.thorn + 0.8, CUT(14)))) * (1 - smooth(span(st, C.daysGo - 0.05, C.daysGo + 0.2)));
      b.group.visible = s > 0.001;
      b.group.scale.setScalar(Math.max(1e-3, s * 1.3));
      // the twigs shiver as the camel pulls at them
      b.group.rotation.z = CHEW(st) * 0.03 * Math.sin(st * 10);
      const p = world.pool;
      const ps = pop(st, C.water, 0.5) * (1 - smooth(span(st, T.gust + 0.05, T.gust + 0.4)));
      p.group.visible = ps > 0.001 && st > 0;
      p.group.scale.set(Math.max(1e-3, ps), Math.max(1e-3, ps), Math.max(1e-3, ps));
      const drunk = smooth(span(st, C.gulps, CUT(22)));
      p.water.scale.set(1 - 0.22 * drunk, 0.7 * (1 - 0.22 * drunk), 1);
      p.ripples.forEach((r, i) => {
        const k = ((st * 0.8 + i * 0.5) % 1);
        r.scale.set((0.6 + 0.6 * k) * (1 - 0.22 * drunk), (0.6 + 0.6 * k) * 0.7 * (1 - 0.22 * drunk), 1);
        r.visible = st > C.gulps - 0.2 && st < CUT(23);
      });
    }

    // ---- footprints ----
    {
      const d = distAt(st);
      const dStorm = st >= T.wallHit - 0.3 ? 1 - smooth(span(st, T.wallHit - 0.3, T.wallHit + 0.4)) : 1;
      const gone = 1 - smooth(span(st, T.gust + 0.05, T.gust + 0.4));
      let k = 0;
      for (const p of PRINTS) {
        if (d < p.dl || k >= world.prints.length) continue;
        const fade = (p.dl < dWall ? dStorm : 1) * gone;
        if (fade < 0.02) continue;
        const m = world.prints[k++];
        m.visible = true;
        m.position.set(p.x + 0.04, groundY(p.x, p.z) + 0.012, p.z);
        m.scale.set(1.25 * fade, 0.9 * fade, 1);
      }
      for (; k < world.prints.length; k++) world.prints[k].visible = false;
    }

    // ---- sand grains caught by the lashes ----
    {
      const eye = camel.eyeWorld(1);
      grains.forEach((m, i) => {
        const t0 = C.lashes + 0.05 + i * 0.075;
        const u = (st - t0) / 0.32;
        m.visible = !!(xr && xr.show.shields) && u >= 0 && st < CUT(9) - 0.5;
        if (!m.visible) return;
        const off = V(-0.035 + 0.02 * hash(i), 0.03 + 0.05 * hash(i + 1), 0.03 + 0.04 * hash(i + 2));
        const start = eye.clone().add(V(-0.7, 0.1 * (hash(i + 4) - 0.3), 0.05 + 0.1 * hash(i + 5)));
        const stop = eye.clone().add(off);
        const p = start.lerp(stop, easeOut(Math.min(1, u)));
        const fall = Math.max(0, st - t0 - 0.9);
        p.y -= 0.4 * fall * fall;
        m.position.copy(p);
      });
    }

    // ---- puffs ----
    puffs.update(PUFFS, st, t);

    // ---- the wash: time of day, storm, X-ray ----
    let M = [1, 1, 1], A = [0, 0, 0];
    const wash = (m, a, k) => { M = M.map((v, i) => lerp(v, m[i], k)); A = A.map((v, i) => lerp(v, a[i], k)); };
    // the noon glare of the hook
    wash([1.04, 1.0, 0.9], [0.05, 0.03, 0.0], 0.8 * (1 - smooth(span(st, CUT(3) - 0.5, CUT(3) + 0.5))) * (st < CUT(4) ? 1 : 0));
    wash([0.86, 0.76, 0.62], [0.09, 0.06, 0.02], STORM * (1 - 0.6 * xw));
    wash([1.08, 0.9, 0.72], [0.05, 0.015, 0.0], golden * 0.85);
    wash([1.06, 0.88, 0.86], [0.05, 0.02, 0.04], (sky.dawn ?? 0) * 0.8);
    wash([0.26, 0.31, 0.58], [0.0, 0.01, 0.07], sky.night);
    const XM = [0.06, 0.13, 0.15], XA = [0.02, 0.09, 0.12];
    post.washY = -1;
    if (xr && xr.sweep >= 0) {
      // the X-ray wash only below the scan bar; the bar sits at the scan height, seen at the camel
      const bar = project(V(Xc(st), xr.w, 0)).y;
      post.washY = 1 - bar / FH;
      post.tint2Mul = XM.map((v, i) => v * M[i]); post.tint2Add = XA.map((v, i) => v + A[i] * XM[i]);
      scanBar = bar;
    } else {
      wash(XM, XA, xw);
      scanBar = null;
    }
    post.tintMul = M; post.tintAdd = A; post.tintAmt = 1;
    post.glitch = 0;
    post.seed = Math.floor(t * 30) * 0.731;
    post.time = st;
    post.shimmer = (1 - STORM) * (1 - sky.night) * (1 - xw) * (c.dist > 6 ? 1 : 0);
    post.shimmerZ = 28;
    post.fogAmt = STORM * 0.78 * (1 - 0.65 * xw);
    post.fogDist = 12;
    post.fogCol = 0xd8b07c;

    // ---- overlay ----
    const g = core.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, FW, FH);
    drawOverlay(g, t, st, c, sky, STORM, xr);
  }

  function drawOverlay(g, t, st, c, sky, storm, xr) {
    const P = (p) => project(p.isVector3 ? p : V(...p));
    const HW = (x, y, z) => P(camel.headWorld(x, y, z));
    const CW = (x, y, z) => P(camel.toWorld(x, y, z));

    // weather and sky
    drawSand(g, t, storm * (xr ? 0.35 : 1), -1);
    if (xr && xr.show.heat && xr.wash > 0.02 && sunNow.on) {
      const s = P(camera.position.clone().addScaledVector(sunNow.dir, 900));
      if (s.z < 1 && s.x > -150 && s.x < FW + 150 && s.y > -150 && s.y < FH + 150 && (scanBar === null || s.y > scanBar)) {
        g.save(); g.globalAlpha = xr.wash;
        g.beginPath(); g.arc(s.x, s.y, 120, 0, Math.PI * 2); g.fillStyle = "rgba(255,170,90,0.22)"; g.fill();
        g.beginPath(); g.arc(s.x, s.y, 74, 0, Math.PI * 2); g.fillStyle = "#ffb35c"; g.fill();
        g.lineWidth = 8; g.strokeStyle = "#3a2a1f"; g.stroke();
        g.restore();
      }
    }
    drawStars(g, sky.night);
    if (sky.night > 0.01) {
      g.save(); g.globalAlpha = sky.night;
      g.beginPath(); g.arc(FW * 0.78, FH * 0.14, 46, 0, Math.PI * 2); g.fillStyle = "#f4ecd8"; g.fill();
      g.beginPath(); g.arc(FW * 0.78 + 22, FH * 0.14 - 12, 40, 0, Math.PI * 2); g.fillStyle = "rgba(40,48,92,0.9)"; g.fill();
      g.restore();
    }

    // ---- hook ----
    {
      const k = span(st, C.fifty - 0.02, C.fifty + 0.6);
      drawThermo(g, 870, 520, lerp(22, 50, easeOut(k)), st, C.fifty - 0.05, CUT(2) - 0.1, { text: "50°C", hi: 55 });
    }
    if (st >= C.water0 - 0.1 && st < CUT(4)) {
      const lv = 1 - 0.25 * smooth(span(st, C.quarter, C.weight + 0.4));
      drawDrop(g, 200, 560, lv, st >= C.quarter ? "−25%" : null, st, C.water0 - 0.05, CUT(4) - 0.15, { scale: 0.85 });
    }

    // ---- loop 1: sand ----
    if (st >= C.grit && st < CUT(6)) { const e = P(camel.eyeWorld(1)); drawMark(g, "!", e.x + 40, e.y - 190, st, C.grit, CUT(6) - 0.05); }
    if (st >= C.squeeze - 0.1 && st < C.lashes - 0.3) { const n = HW(0.042, -0.005, 0.36); drawPing(g, n.x, n.y, st, C.squeeze - 0.05, C.lashes - 0.35); }
    if (st >= C.lashes && st < C.clear - 0.25) { const e = HW(0.13, 0.1, 0.1); drawPing(g, e.x, e.y, st, C.lashes, C.clear - 0.3); }
    if (st >= C.third && st < CUT(8)) { const e = HW(0.13, 0.05, 0.08); drawPing(g, e.x, e.y, st, C.third, CUT(8) - 0.1); }

    // ---- loop 2: thorns ----
    if (st >= C.shred && st < CUT(11)) { const b = P([BUSH.x, 1.15, BUSH.z]); drawMark(g, "!", b.x + 150, b.y - 120, st, C.shred, CUT(11) - 0.05); }
    if (st >= C.cone - 0.1 && st < C.point - 0.2) { const p = HW(0.06, -0.06, 0.2); drawPing(g, p.x, p.y, st, C.cone - 0.1, C.point - 0.25); }
    if (st >= C.leather - 0.1 && st < CUT(13)) {
      const p = HW(0, -0.09, 0.34);
      drawLabel(g, "leather", clamp(p.x, 200, FW - 200), p.y - 230, st, C.leather - 0.05, CUT(13) - 0.1, { size: 54, pointer: true });
    }

    // ---- loop 3: the hump ----
    if (sky.day && st >= CUT(14) && st < CUT(15)) drawTimeLabel(g, `day ${sky.day}`, st, CUT(14) + 0.05, CUT(15) - 0.05);
    if (st >= C.heard - 0.1 && st < C.kilos) {
      const h = P(camel.humpWorld());
      drawBubble(g, h.x - 40, h.y - 40, "tank", st, C.heard + 0.1, C.kilos - 0.25);
      const bx = clamp(h.x + 20, 190, FW - 190), by = clamp(h.y - 340, 200, FH - 400);
      drawStamp(g, "MYTH", bx, by, st, C.fat, C.kilos - 0.25);
    }
    if (st >= C.kilos && st < C.lean - 0.3) {
      const h = P(camel.humpWorld());
      drawLabel(g, "36 kg of fat", clamp(h.x, 260, FW - 260), h.y - 300, st, C.kilos - 0.05, C.lean - 0.35, { size: 58, pointer: true });
    }
    if (st >= C.loses - 0.15 && st < CUT(18)) {
      const u0 = span(st, C.loses - 0.15, CUT(18));
      [[0.36, 1.35, 0.2, 0.9, 0], [0.3, 0.6, 0.6, 1.0, -0.2], [0.3, 0.6, -0.6, 1.0, 0.1], [0.1, 1.9, 1.0, 0.6, -0.6]].forEach(([x, y, z, dy, dx], i) => {
        const a = CW(x, y, z), b = CW(x + 0.4, y + dy, z + dx);
        drawWavyArrow(g, a.x, a.y, b.x, b.y, "#ff8a3d", (u0 * 1.7 + i * 0.27) % 1);
      });
    }

    // ---- loop 4: water and blood ----
    if (st >= C.gulps - 0.2 && st < CUT(22)) {
      const lv = 0.75 + 0.25 * smooth(span(st, C.gulps, C.ten + 0.6));
      drawDrop(g, 200, 520, lv, "100 L", st, C.hundred - 0.1, CUT(22) - 0.15, { scale: 0.8, size: 54 });
      drawLabel(g, "in 10 min", 760, 470, st, C.ten - 0.05, CUT(22) - 0.15, { size: 58 });
    }
    if (st >= C.much && st < CUT(23)) { const n = P(camel.neckWorld(0.6)); drawBubble(g, n.x, n.y - 40, "burst", st, C.much + 0.1, CUT(23) - 0.15); }
    if (st >= C.oval - 0.1 && st < C.slip) { const n = P(camel.neckWorld(0.45).add(V(0, 0, 0.12))); drawPing(g, n.x, n.y, st, C.oval - 0.05, C.slip - 0.05); }
    if (st >= C.twice - 0.1 && st < CUT(25)) {
      drawLabel(g, "×2", FW * 0.5, FH * 0.24, st, C.twice, CUT(25) - 0.1, { size: 96 });
      drawTick(g, FW * 0.5 + 170, FH * 0.24, st, C.without + 0.1, CUT(25) - 0.1);
    }

    // ---- the false ending: a tick on every part ----
    if (st >= C.shields - 0.1 && st < C.built + 0.5) {
      const marks = [HW(0.14, 0.12, 0.1), HW(0, -0.16, 0.3), P(camel.humpWorld()), P(camel.neckWorld(0.45))];
      const at = [C.shields, C.spikes, C.fuel, C.blood];
      marks.forEach((p, i) => drawTick(g, p.x + (i === 2 ? 0 : 60), p.y - (i === 2 ? 120 : 30), st, at[i] - 0.05, C.built + 0.3));
    }
    if (st >= C.reading - 0.1 && st < CUT(28)) {
      drawThermo(g, 870, 500, TEMP(st), st, C.reading - 0.05, CUT(28) - 0.1, { scale: 0.85 });
      drawMark(g, "?", 760, 330, st, C.wrong, CUT(28) - 0.05);
    }

    // ---- the twist ----
    if (st >= CUT(28) && st < CUT(29)) drawThermo(g, 870, 500, TEMP(st), st, CUT(28) + 0.05, CUT(29) - 0.1, { scale: 0.85, text: `${TEMP(st).toFixed(0)}°C` });
    if (st >= C.overheating - 0.1 && st < T.back0 + 0.5) {
      const lv = 1 - 0.45 * smooth(span(st, C.sweat, C.cool + 0.5));
      drawDrop(g, 200, 540, lv, "−5 L", st, C.overheating, T.back0 + 0.5, { scale: 0.8, labelColor: "#e63946" });
      const h = CW(0.1, 2.3, 1.4);
      drawBubble(g, h.x, h.y, "sweat", st, C.likeWe - 0.05, T.back0 + 0.5);
    }
    if (scanBar !== null) drawScan(g, scanBar, 1);
    if (st >= CUT(31) && st < CUT(32)) {
      const tc = TEMP(st);
      drawThermo(g, 880, 560, tc, st, CUT(31) + 0.05, CUT(32) - 0.1, { scale: 0.8, text: `${tc.toFixed(0)}°C` });
      drawDrop(g, 190, 580, 1, null, st, C.barely - 0.05, CUT(32) - 0.1, { scale: 0.7 });
      drawTick(g, 300, 470, st, C.barely + 0.2, CUT(32) - 0.1);
    }
    if (st >= CUT(32) && st < CUT(33)) {
      drawDrop(g, 200, 520, 1, "5 L kept", st, C.never - 0.1, CUT(33) - 0.1, { scale: 0.8, labelColor: "#2a8f9b" });
      drawLabel(g, "a day", 200, 820, st, C.five + 0.2, CUT(33) - 0.1, { size: 46 });
    }
    if (st >= CUT(33) && st < CUT(34)) {
      const tc = TEMP(st);
      drawThermo(g, 880, 560, tc, st, C.night, CUT(34) - 0.1, { scale: 0.8, text: `${tc.toFixed(0)}°C` });
      const u0 = span(st, C.cold - 0.2, CUT(34));
      if (st > C.cold - 0.2) [[-0.5, 1.95], [0.1, 2.25], [0.6, 1.95], [1.1, 1.9]].forEach(([z, y], i) => {
        const a = CW(0, y, z), b = CW(0, y + 1.1, z + 0.1);
        drawWavyArrow(g, a.x, a.y, b.x, b.y, "#ff8a3d", (u0 * 1.6 + i * 0.25) % 1);
      });
    }
    if (st >= CUT(34) && st < CUT(35)) {
      drawChart(g, st);
      drawLabel(g, "Sahara · 1950s", FW / 2, 1000, st, C.sahara - 0.1, CUT(35) - 0.1, { size: 54 });
      drawTick(g, FW / 2 + 260, 1000, st, C.exactly, CUT(35) - 0.1);
    }

    // name tags: typed on in teal, above what they name; each stays up until the cut (about a second, as in the
    // skyscraper), even after the X-ray has scanned out
    if (opts.tags) {
      const tag = (text, p, t0, t1, ping = true) => {
        if (st < t0 - 0.05 || st > t1) return;
        if (ping) drawPing(g, p.x, p.y, st, t0, t1 - 0.05);
        drawTag(g, text, p.x, clamp(p.y - 170, 250, 900), TEAL, st, t0, t1);
      };
      tag("sand shields", HW(0.12, 0.07, 0.08), C.shieldsTag - 0.12, CUT(9) - 0.05);
      tag("mouth papillae", HW(0.04, -0.07, 0.22), C.papTag - 0.12, CUT(14) - 0.05);
      tag("fat store", P(camel.humpWorld()), C.fatTag - 0.12, CUT(20) - 0.05);
      tag("oval blood cells", P(camel.neckWorld(0.5).add(V(0, 0, 0.1))), C.bloodTag - 0.12, CUT(26) - 0.05);
    }

    // captions
    if (opts.captions) drawCaption(g, VO, t, E(36) + 0.5);
  }

  // A day and a night of body temperature: 34° at dawn, 41° by late afternoon, back down by morning.
  function drawChart(g, st) {
    const t0 = CUT(34) + 0.1, t1 = CUT(35) - 0.1;
    if (st < t0 || st > t1 + 0.2) return;
    const a = st > t1 ? 1 - (st - t1) / 0.2 : 1;
    const sc = easeOut((st - t0) / 0.3);
    const x0 = 150, y0 = 330, w = 780, h = 330;
    g.save();
    g.globalAlpha = a;
    g.translate(FW / 2, y0 + h / 2);
    g.scale(sc, sc);
    g.translate(-FW / 2, -(y0 + h / 2));
    g.beginPath(); g.roundRect(x0, y0, w, h, 34); g.fillStyle = CREAM; g.fill(); g.lineWidth = 7; g.strokeStyle = "#3a2a1f"; g.stroke();
    // night bands
    g.fillStyle = "rgba(58,74,140,0.18)";
    g.fillRect(x0 + w * 0.62, y0 + 18, w * 0.3, h - 36);
    const px = (u) => x0 + 70 + (w - 110) * u, py = (c) => y0 + h - 60 - (h - 110) * ((c - 33) / 9);
    g.font = "800 34px Poppins"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#3a2a1f";
    g.fillText("41°", x0 + 62, py(41)); g.fillText("34°", x0 + 62, py(34));
    g.setLineDash([10, 12]); g.lineWidth = 4; g.strokeStyle = "rgba(58,42,31,0.35)";
    for (const cc of [34, 41]) { g.beginPath(); g.moveTo(px(0), py(cc)); g.lineTo(px(1), py(cc)); g.stroke(); }
    g.setLineDash([]);
    // the curve draws itself
    const k = easeInOut(span(st, t0 + 0.2, C.exactly + 0.3));
    const curve = (u) => { const day = u < 0.62 ? smooth(u / 0.55) : 1 - smooth((u - 0.62) / 0.3); return 34 + 7 * clamp(day); };
    g.beginPath();
    for (let i = 0; i <= 60 * k; i++) { const u = i / 60; i === 0 ? g.moveTo(px(u), py(curve(u))) : g.lineTo(px(u), py(curve(u))); }
    g.lineCap = "round"; g.lineJoin = "round";
    g.lineWidth = 16; g.strokeStyle = "#3a2a1f"; g.stroke();
    g.lineWidth = 9; g.strokeStyle = "#ff8a3d"; g.stroke();
    g.font = "800 30px Poppins"; g.textAlign = "center"; g.fillStyle = "#3a2a1f";
    g.fillText("day", px(0.3), y0 + h - 26); g.fillText("night", px(0.77), y0 + h - 26);
    g.restore();
  }

  // ---- sound: every effect sits on the same cue as the picture it belongs to ----
  function sfx() {
    const ev = [];
    const at = (st, type, o = {}) => {
      if (st >= T.reset) return;
      ev.push({ t: st, type, ...o });
    };
    ev.push({ t: 0.0, type: "sting", gain: 1 });
    // footfalls: one soft crunch per landing pair
    {
      const seen = new Set();
      for (const p of PRINTS) {
        if (p.dl < 0) continue;
        const key = `${p.dl.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        // when is p.dl first reached?
        let lo = 0, hi = END;
        if (distAt(hi) < p.dl) continue;
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (distAt(m) >= p.dl) hi = m; else lo = m; }
        const tt = hi;
        const near = tt > CUT(3) && tt < CUT(4) ? 1 : 0.6;
        at(tt, "step", { gain: near, seed: Math.round(p.dl * 100) });
      }
    }
    // the storm
    at(C.wind - 0.2, "wind", { dur: C.lunch - C.wind + 0.6, gain: 1.2, strong: true });
    at(T.wallIn + 0.4, "sandhiss", { dur: C.passes - T.wallIn + 0.4, gain: 1 });
    at(T.wallHit - 0.25, "whoosh", { dur: 0.8, gain: 0.9 });
    for (let i = 0; i < 9; i++) at(CUT(5) + 0.1 + i * 0.25, "scratch", { gain: 0.35 });
    // looks inside: the scan, a soft heartbeat while inside, the scan back out
    XR.forEach((s, i) => {
      if (!s.cont0) at(s.a, "scan", { dur: s.dur + 0.2, gain: s.screen ? 1.15 : i >= 5 ? 0.6 : 1, rev: !!s.screen });
      const endIn = s.b + (s.cont ? 0 : OUT);
      for (let tb = s.a + 0.35; tb < endIn - 0.2; tb += 0.86) at(tb, "heart", { gain: 0.8 });
      if (!s.cont) at(s.b, "scan", { dur: OUT + 0.05, gain: 0.55, down: true });
    });
    // shields
    at(C.squeeze, "squish", { gain: 0.7 });
    at(C.sweeps, "wipe", { gain: 0.6 });
    at(C.wiper, "wipe", { gain: 0.6 });
    for (let i = 0; i < 16; i += 3) at(C.lashes + 0.05 + i * 0.075 + 0.3, "tick", { gain: 0.18, pitch: 1.6 + 0.1 * i });
    // thorns
    at(C.thorn - 0.03, "pop", { gain: 0.6, pitch: 0.9 });
    at(C.thorn + 0.5, "crunch", { gain: 0.9 });
    for (let tc = C.thorn + 0.9; tc < CUT(14) - 0.2; tc += 1 / 1.6) at(tc, "crunch", { gain: 0.45 });
    at(C.point, "slide", { dur: C.throat + 0.75 - C.point, gain: 0.6 });
    at(C.daysGo - 0.02, "pop", { gain: 0.35, pitch: 1.4 });
    // days
    at(CUT(14), "whoosh", { dur: CUT(15) - CUT(14), gain: 0.6, up: true });
    at(CUT(14), "wind", { dur: CUT(15) - CUT(14) + 0.3, gain: 0.6 });
    // hump
    at(C.heard + 0.12, "pop", { gain: 0.35, pitch: 1.9 });
    at(C.fat, "thump", { gain: 0.8 });
    at(C.kilos - 0.02, "tick", { gain: 0.55, pitch: 0.8 });
    at(C.sags + 0.35, "squish", { gain: 0.8, low: true });
    // water
    at(C.water - 0.04, "splash", { gain: 0.9 });
    for (let tg = C.gulps - 0.15; tg < CUT(22) + 0.2; tg += 0.55) at(tg, "gulp", { gain: 0.9 });
    at(C.hundred - 0.08, "tick", { gain: 0.5, pitch: 0.8 });
    at(C.ten - 0.03, "tick", { gain: 0.5, pitch: 0.9 });
    at(C.much + 0.12, "pop", { gain: 0.35, pitch: 1.9 });
    at(C.much + 0.1 + 0.75 * (CUT(23) - 0.15 - C.much - 0.1) * 0 + 1.4, "pop", { gain: 0.5, pitch: 1.3 });
    at(C.twice, "tick", { gain: 0.55, pitch: 0.8 });
    at(C.without + 0.12, "tick", { gain: 0.7 });
    // ticks, tags
    [C.shields, C.spikes, C.fuel, C.blood].forEach((t0, i) => at(t0 + 0.02, "tick", { pitch: 1 + 0.12 * i }));
    [C.shieldsTag, C.papTag, C.fatTag, C.bloodTag].forEach((t0) => at(t0 - 0.1, "tick", { gain: 0.5, pitch: 1.25 }));
    // the twist
    at(C.reading - 0.03, "pop", { gain: 0.4, pitch: 1.5 });
    at(C.wrong, "pop", { gain: 0.3, pitch: 2.0 });
    at(C.forty, "sizzle", { dur: 1.2, gain: 0.6 });
    at(C.sweat, "drip", { dur: T.back0 - C.sweat, gain: 0.7 });
    at(C.likeWe, "pop", { gain: 0.35, pitch: 1.9 });
    at(C.t34, "tick", { gain: 0.4, pitch: 0.8 });
    at(C.t41, "tick", { gain: 0.5, pitch: 1.1 });
    at(C.barely + 0.2, "tick", { gain: 0.6 });
    at(C.five, "tick", { gain: 0.6, pitch: 1.2 });
    at(CUT(33), "wind", { dur: CUT(34) - CUT(33) + 0.4, gain: 0.5 });
    at(C.cold, "hiss", { dur: 2.2, gain: 0.7 });
    at(C.sahara - 0.08, "tick", { gain: 0.5, pitch: 0.8 });
    at(C.exactly, "tick", { gain: 0.7 });
    // the end: heat flashes, then the gust
    at(CUT(35), "wind", { dur: T.gust - CUT(35) + 1.0, gain: 0.7 });
    at(T.gust - 0.25, "whoosh", { dur: 1.1, gain: 1.0 });
    at(T.gust - 0.1, "sandhiss", { dur: 1.2, gain: 0.8 });
    return ev.sort((x, y) => x.t - y.t);
  }

  return { apply, post, sceneTime, SHOTS, T, sfx: sfx() };
}
