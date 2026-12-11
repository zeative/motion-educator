// The shot list and everything that happens in it. One shot per sentence (split at a word when two things happen
// in it). Every time here comes from src/cues.js: no second is typed by hand.
import * as THREE from "three";
import { C, W as WORD, WE, S, E, CUT, END } from "./cues.js";
import { W as FW, H as FH, shared } from "./core.js";
import { FRONT, PILE_DEEP, PILE_X } from "./world.js";
import { ATRIUM, BALL, DESK_FLOORS, ROD, RISER, TANK_Y, ROOF_TANK, TCOL, polyPath } from "./tower.js";
import {
  clamp, lerp, smooth, easeInOut, easeOut, backOut, span, hash, pop, POP,
  drawCaption, drawTag, drawBubble, drawLabel, drawMark, drawTick, drawWavyArrow, drawDimension, drawTimeLabel,
  drawGauge, drawHDim, drawRain, drawArrow,
} from "./fx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const D2R = Math.PI / 180;
const HT = 400;

// ---------------- when things happen ----------------
export const T = {};
T.stack0 = C.tower + 0.05;
T.stack1 = C.high - 0.22;
T.chunk = (k) => lerp(T.stack0, T.stack1, k / 19);
T.crown = T.stack1 + 0.14;
T.notch = C.notch + 0.08;
T.open1 = C.top12 - 0.05;                 // the top of the front opens
T.open2 = C.pushing - 0.3;                // the rest of the front opens
T.strikes = [C.hit + 0.05, C.draw + 0.05, C.empire + 0.25, C.times - 0.3, C.times + 0.2, C.times + 0.55, C.times + 0.85];
T.rodStrike = C.tip - 0.05;
T.glow0 = C.tip + 0.02;
T.glow1 = C.ground + 0.12;
T.glow2 = C.ground + 0.75;
T.burst = C.burst + 0.05;
T.tank = (k) => C.tanks + 0.1 + 0.22 * k;
T.stage = (k) => C.pumps + 0.1 + 0.62 * k;
T.flow = T.stage(3) + 0.62;
T.rewind0 = CUT(33);
T.rewind1 = CUT(34);
T.reset = C.sway + 0.32;
T.flashes = [CUT(30) + 0.5, CUT(30) + 2.0, C.further, C.loose - 0.2, C.heat + 0.2, C.real - 0.3, C.swung + 0.4];

// During "Rewind." the picture plays the instinct shot backwards. After the closing puff the set is the first frame.
export function sceneTime(t) {
  if (t >= T.reset) return 0;
  if (t >= T.rewind0 && t < T.rewind1) {
    const u = (t - T.rewind0) / (T.rewind1 - T.rewind0);
    return lerp(T.rewind0 - 0.001, CUT(32), easeInOut(u));
  }
  return t;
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

// the sway: how far the top moves sideways (metres), across the wind
const PERIOD = 2.4;
function phase(st) {
  const L1 = C.left1, R = C.right, L2 = C.left2, k = (2 * Math.PI) / PERIOD, p1 = Math.PI / 2;
  if (st <= L1) return p1 - k * (L1 - st);
  if (st <= R) return p1 + (Math.PI * (st - L1)) / (R - L1);
  if (st <= L2) return p1 + Math.PI + (Math.PI * (st - R)) / (L2 - R);
  return p1 + 2 * Math.PI + k * (st - L2);
}
const AMP = keys([
  [0, 0], [C.sways - 0.1, 0], [C.sways + 0.9, 9], [C.notch, 9], [C.breakUp, 8.5], [C.forty + 0.4, 5.2], [CUT(12), 4.2],
  [CUT(13), 3.4], [CUT(16), 3.6], [C.leans + 0.3, 5], [C.pulls, 4.4], [E(16) + 0.3, 1.0], [CUT(18), 0],
  [CUT(30), 0], [CUT(30) + 1.3, 8], [C.lock + 0.15, 8], [CUT(33), 15],
  [CUT(34), 8], [E(34), 4.6], [CUT(37), 4.0], [CUT(38), 2.4], [T.reset, 0],
]);
// the ball's swing inside the tower (metres), always against the tower
const BAMP = keys([
  [0, 0], [C.ball, 0], [C.ball + 0.6, 0.3], [CUT(16), 0.3], [C.swings, 0.6], [C.pulls + 0.3, 0.55], [E(16) + 0.4, 0.15], [CUT(18), 0],
  [CUT(30), 0], [CUT(30) + 1.3, 0.75], [C.meter - 0.4, 1.0], [C.lock, 1.0], [C.lock + 0.1, 0], [CUT(33), 0],
  [CUT(34), 1.0], [E(34), 0.8], [CUT(36), 0.8], [C.swung, 1.0], [CUT(37), 0.6], [CUT(38), 0.35], [T.reset, 0],
]);
export const bendAt = (st) => AMP(st) * Math.sin(phase(st));
const ballAt = (st) => -BAMP(st) * Math.sin(phase(st));

// the hook: it sinks and leans, the piles put it back
const SINK = keys([[0, 0], [C.sinking, 0], [C.sinking + 1.5, -6], [C.carry, -6], [C.carry + 0.7, 0.4], [C.carry + 0.95, 0]]);
const LEAN = keys([[0, 0], [C.leaning - 0.15, 0], [C.leaning + 0.9, 3.6], [C.carry, 3.6], [C.carry + 0.8, 0]]);

// weather
const WIND = keys([
  [0, 0], [C.windy - 0.2, 0], [C.windy + 0.6, 1], [CUT(12), 1], [CUT(12) + 0.6, 0.6], [CUT(18), 0.6], [CUT(23), 0.6], [CUT(23) + 0.5, 0],
  [CUT(30), 0], [CUT(30) + 0.6, 2], [CUT(37), 2], [CUT(37) + 0.8, 0.5], [T.reset - 0.4, 0],
]);
const STORM = keys([
  [0, 0], [CUT(18), 0], [CUT(18) + 1.1, 1], [CUT(23) - 0.3, 1], [CUT(23) + 0.6, 0],
  [CUT(30), 0], [CUT(30) + 1.1, 1], [CUT(37), 1], [CUT(37) + 1.3, 0],
]);
const RAIN = keys([[0, 0], [CUT(18) + 0.4, 0], [CUT(18) + 1.4, 0.35], [CUT(23) - 0.3, 0.35], [CUT(23) + 0.3, 0],
  [CUT(30), 0], [CUT(30) + 0.8, 1], [CUT(37), 1], [CUT(37) + 0.9, 0]]);

// ---------------- the shots ----------------
// A camera is { look:[x,y,z], yaw, pitch (degrees), dist }: it orbits its look point. Every shot eases from one to
// the other: the camera never stops.
const cam = (look, yaw, pitch, dist, follow) => ({ look, yaw, pitch, dist, follow });
export const OPEN = cam([0, 28, 0], 0, 14, 480);

const SHOTS = [];
function shot(t0, t1, from, to, extra = {}) { SHOTS.push({ t0, t1, from, to, ...extra }); }
const sh = (n, from, to, extra) => shot(CUT(n), CUT(n + 1), from, to, extra);

// hook: the camera rises with the stack
shot(0, CUT(2), OPEN, OPEN, {
  fn: (st) => {
    const u = smooth(span(st, T.stack0 - 0.2, T.crown + 0.35));
    const drift = span(st, 0, CUT(2));
    return cam([0, 28 + 160 * u, 0], 6 * drift, 14 - 6 * u, 480 + 310 * u);
  },
});
sh(2, cam([0, 188, 0], 6, 8, 790), cam([0, 192, 0], 22, 5, 750));
shot(CUT(3), C.leaning - 0.45, cam([4, 2, 25], 20, 6, 210), cam([4, 0, 25], 16, 6, 196));
shot(C.leaning - 0.45, CUT(4), cam([4, 20, 20], 16, 6, 300), cam([0, 165, 0], 10, 6, 720), { ease: easeOut });
sh(4, cam([0, -22, 25], 6, 4, 150), cam([0, -24, 25], 0, 4, 140));
sh(5, cam([-6, -28, 25], -8, 4, 168), cam([-3, -22, 25], -3, 5, 172));
sh(6, cam([0, 10, 22], 10, 8, 270), cam([0, 30, 18], 16, 8, 330));
// wind
sh(7, cam([0, 232, 0], 16, 22, 650), cam([0, 240, 0], 22, 24, 630));
sh(8, cam([0, 380, 46], -3, 60, 250), cam([0, 384, 50], 3, 63, 232), { follow: 0 });
sh(9, cam([0, 312, 0], 34, 10, 330), cam([0, 318, 0], 40, 12, 312));
sh(10, cam([0, 380, 46], 3, 60, 245), cam([0, 384, 50], -2, 63, 228), { follow: 0 });
sh(11, cam([0, 330, 0], 30, 8, 322), cam([0, 332, 0], 24, 8, 300));
// damper
sh(12, cam([0, 372, 24], -4, 4, 132), cam([2.3, 382, 14], -12, 3, 26), { follow: 0.7 });
sh(13, cam([2.3, 381.9, 14], -16, 3, 13.5), cam([2.3, 381.9, 14], -24, 3, 11.5), { follow: 0.7 });
sh(14, cam([0, 360, 8], 10, 4, 52), cam([0, 360, 8], 4, 4, 45));
sh(15, cam([0, 358, 6], -8, 6, 30), cam([0, 358, 6], -14, 6, 26));
shot(CUT(16), C.swings - 0.1, cam([0, 330, 20], 4, 5, 250), cam([0, 334, 20], 0, 5, 236), { follow: 0 });
shot(C.swings - 0.1, CUT(17), cam([0, 360, 8], 0, 4, 42), cam([0, 360, 8], -6, 4, 37));
sh(17, cam([0, 368, 12], 12, 5, 84), cam([0, 370, 12], 18, 5, 76));
// lightning
sh(18, cam([0, 285, 0], -10, 8, 930), cam([0, 285, 0], -4, 8, 880));
sh(19, cam([0, 330, 0], 8, 10, 640), cam([0, 330, 0], 14, 10, 600));
sh(20, cam([0, 428, 10], -14, 10, 112), cam([0, 430, 10], -8, 10, 100));
shot(CUT(21), T.glow0, cam([0, 438, 10], -6, 8, 112), cam([0, 440, 10], -3, 8, 106));
shot(T.glow0, T.glow2 + 0.1, null, null, { fn: (st, ctx) => {
  const h = ctx.glowHead(st);
  return cam([h.x * 0.85, h.y, h.z], lerp(10, 32, smooth(span(st, T.glow0, T.glow1))), 4, lerp(96, 120, span(st, T.glow0, T.glow2)));
} });
shot(T.glow2 + 0.1, CUT(22), cam([20, -12, 24], 18, 4, 130), cam([0, 215, 0], 10, 6, 770), { ease: easeInOut });
sh(22, cam([0, 215, 0], 10, 6, 770), cam([0, 222, 0], 4, 6, 745));
// everything
sh(23, cam([0, 205, 0], 0, 8, 810), cam([0, 208, 0], -6, 8, 790));
sh(24, cam([0, 270, 10], -6, 6, 430), cam([-5, 397, 18], -10, 4, 62), { ease: easeInOut });
// water
sh(25, cam([-7.0, 397.6, 14], -14, 9, 9.8), cam([-7.0, 397.6, 14], -20, 9, 8.6));
shot(CUT(26), C.pressure - 0.1, cam([0, 205, 0], 0, 4, 720), cam([0, 190, 0], -4, 4, 690));
shot(C.pressure - 0.1, CUT(27), cam([-12, 40, 20], -6, 4, 170), cam([-15, 12, 20], -10, 4, 86));
sh(27, cam([-6, 248, 0], 8, 4, 440), cam([-6, 254, 0], 14, 4, 420), { follow: 0 });
shot(CUT(28), CUT(29), null, null, { fn: (st) => {
  // the camera rides up with the water, stage by stage, then steps back to see every tank feeding the floors below
  const up = smooth(span(st, T.stage(0) - 0.1, T.stage(3) + 0.45));
  const back = smooth(span(st, C.feeds - 0.45, C.feeds + 0.35));
  const near = cam([-12, lerp(97, 401, up), 10], 20, 1.5, 150);
  const far = cam([0, 214, 0], lerp(4, -4, span(st, C.feeds, CUT(29))), 4, 640);
  return cam([0, 1, 2].map((i) => lerp(near.look[i], far.look[i], back)), lerp(near.yaw, far.yaw, back), 4, lerp(near.dist, far.dist, back), 0);
} });
sh(29, cam([-11, 392, 10], -12, 6, 92), cam([-11, 394, 10], -18, 6, 82));
// twist
sh(30, cam([0, 262, 0], -14, 8, 790), cam([0, 262, 0], -8, 8, 750));
sh(31, cam([0, 358, 8], 0, 5, 30), cam([0, 358, 8], 6, 5, 27));
sh(32, cam([0, 369, 12], 10, 5, 72), cam([0, 369, 12], 4, 5, 64));
// (33 is the rewind: the picture is shot 32 played backwards)
sh(34, cam([0, 354.5, 8], 22, 16, 24), cam([0, 354.5, 8], 30, 16, 21));
sh(35, cam([0, 332, 12], -8, 5, 205), cam([0, 336, 12], -2, 5, 188));
sh(36, cam([0, 358, 8], -8, 4, 34), cam([0, 358, 8], -14, 4, 30));
// rule
sh(37, cam([0, 222, 0], 12, 8, 770), cam([0, 222, 0], 6, 8, 745));
shot(CUT(38), T.reset, cam([0, 205, 0], 4, 8, 760), OPEN, { ease: smooth });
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
  // close up, the camera rides with the floor it looks at (the tower bends under it); far away it stands still,
  // so the sway shows against the ground
  const follow = k.follow ?? s.follow ?? 1 - smooth(span(k.dist, 110, 300));
  if (follow > 0) {
    const dx = bendAt(st) * Math.pow(Math.max(look.y, 0) / HT, 2) * follow;
    look.x += dx;
    pos.x += dx;
  }
  return { pos, look, dist: k.dist, pitch: k.pitch, shot: s };
}

// A hit gets a quarter second of camera shake.
const SHAKES = [
  { t: C.carry + 0.7, a: 0.6 },
  ...T.strikes.map((t, i) => ({ t, a: i === 0 ? 1.2 : 0.5 })),
  { t: T.rodStrike, a: 0.7 },
  { t: T.burst, a: 1.0 },
  { t: C.lock + 0.05, a: 1.0 },
  { t: C.tonnesEnd, a: 0.5 },
];
function shake(st, dist) {
  const v = V(0, 0, 0);
  for (const s of SHAKES) {
    const u = (st - s.t) / 0.25;
    if (u < 0 || u > 1) continue;
    const k = s.a * (1 - u) * (dist / 60);
    v.x += k * Math.sin(st * 97.0 + 1.3);
    v.y += k * Math.sin(st * 83.0 + 2.1);
  }
  // the locked tower shudders
  if (st > C.lock + 0.3 && st < CUT(33)) {
    const k = 0.25 * smooth(span(st, C.lock + 0.3, CUT(33))) * (dist / 60);
    v.x += k * Math.sin(st * 61.0);
    v.y += k * Math.sin(st * 47.0 + 1);
  }
  return v;
}

// the swirls the wind sheds: big ones off alternate corners of the square tower, little broken ones off the notches
const SWIRLS = (() => {
  const L = [];
  let last = phase(C.sways);
  for (let st = C.sways; st < T.notch; st += 1 / 120) {
    const p = phase(st);
    const k0 = Math.floor((last - Math.PI / 2) / Math.PI), k1 = Math.floor((p - Math.PI / 2) / Math.PI);
    if (k1 > k0) {
      const side = k1 % 2 === 0 ? -1 : 1; // sin = +1 (shoved to +x): the swirl leaves the left corner
      L.push({ t0: st - 0.35, side, x: side * 26, y: 396, z: 22, size: 1.45, life: 2.6, seed: k1 });
      L.push({ t0: st - 0.3, side, x: side * 26, y: 335, z: 22, size: 1.3, life: 2.6, seed: k1 + 0.5 });
    }
    last = p;
  }
  for (let st = T.notch + 0.25, i = 0; st < CUT(12); st += 0.17, i++) {
    const side = hash(i * 3.7) > 0.5 ? 1 : -1;
    L.push({ t0: st, side, x: side * (21 + 5 * hash(i * 1.3)), y: 396 - 90 * hash(i * 2.1), z: 19 + 6 * hash(i * 4.1), size: 0.42 + 0.16 * hash(i), life: 1.15, seed: i });
  }
  return L;
})();

// ---------------- the timeline ----------------
export function buildTimeline({ scene, camera, world, tower, weather, puffs, core, opts }) {
  const VO = window.VO;
  const R = tower;
  const proj = new THREE.Vector3();
  const project = (p) => {
    proj.copy(p).project(camera);
    return { x: (proj.x * 0.5 + 0.5) * FW, y: (0.5 - proj.y * 0.5) * FH, z: proj.z };
  };
  // a point fixed to the tower, where it is at scene time st (sunk, leaning, bent)
  const towerPt = (x, y, z, st) => {
    const v = V(x, y, z).applyAxisAngle(V(0, 0, 1), -LEAN(st) * D2R);
    v.y += SINK(st);
    const h = Math.max(v.y, 0) / HT;
    v.x += bendAt(st) * h * h;
    return v;
  };
  const bendWorld = (st) => (y) => bendAt(st) * Math.pow(Math.max(y, 0) / HT, 2);

  // bolts: one per strike before the rod, one into the rod
  const CROWN_TOP = [0, 418.5, 0];
  const bolts = T.strikes.map((t, i) => {
    const from = [-150 + 300 * hash(i * 5.1), 590, -60 + 50 * hash(i * 2.3)];
    const to = i % 3 === 1 ? [8, 418.5, 8] : i % 3 === 2 ? [-8, 418.5, 6] : CROWN_TOP;
    return { t, m: weather.makeBolt(from, to, 17 + i * 13), to };
  });
  const rodBolt = { t: T.rodStrike, m: weather.makeBolt([70, 600, -30], [0, ROD.tip + 0.5, 0], 211), to: [0, ROD.tip, 0] };
  const allBolts = [...bolts, rodBolt];

  // the path of the strike below the tower: across the ground and down the cut face to the copper plate
  const earthPts = [[24.3, 0.6, 18.3], [33, 0.6, 24.4], [33, -1.5, FRONT + 0.45], [33, -18, FRONT + 0.45]];
  const earthPath = polyPath(earthPts);
  world.earthCable.geometry.dispose();
  world.earthCable.geometry = new THREE.TubeGeometry(earthPath, 60, 0.32, 8, false);
  const earthGlow = new THREE.Mesh(new THREE.TubeGeometry(earthPath, 60, 0.75, 8, false), R.glow.material);
  earthGlow.frustumCulled = false;
  earthGlow.visible = false;
  scene.add(earthGlow);
  // where the head of the glowing strike is, in the world
  const glowHead = (st) => {
    if (st < T.glow1) {
      const u = smooth(span(st, T.glow0, T.glow1));
      const p = R.glowPath.getPointAt(u);
      return towerPt(p.x, p.y, p.z, st);
    }
    return earthPath.getPointAt(smooth(span(st, T.glow1, T.glow2)));
  };
  const ctx = { glowHead };

  const post = { tintMul: [1, 1, 1], tintAdd: [0, 0, 0], tintAmt: 0, glitch: 0, seed: 0 };

  // ---- puffs: items arrive behind a burst of white balls ----
  function puffList() {
    const tp = (x, y, z, t0) => towerPt(x, y, z, t0).toArray();
    const L = [];
    for (let k = 0; k < 20; k++) L.push({ t0: T.chunk(k) - 0.03, p: [k % 2 ? 25 : -25, k * 20 + 12, 25], size: 9, n: 6, seed: 100 + k, dur: 0.55 });
    L.push({ t0: T.crown - 0.04, p: [0, 414, 4], size: 16, n: 12, seed: 1 });
    L.push({ t0: C.sinking + 0.1, p: [-22, 2, 26], size: 9, n: 10, seed: 2, kind: "dust" });
    L.push({ t0: C.sinking + 0.35, p: [22, 2, 26], size: 9, n: 10, seed: 3, kind: "dust" });
    L.push({ t0: C.leaning, p: [24, 2, 24], size: 8, n: 8, seed: 4, kind: "dust" });
    L.push({ t0: C.piles - 0.06, p: [0, -2, FRONT + 1], size: 12, n: 12, seed: 5 });
    PILE_X.forEach((x, i) => L.push({ t0: C.piles - 0.02 + i * 0.05, p: [x, -7, FRONT + 1.4], size: 5, n: 7, seed: 6 + i }));
    L.push({ t0: C.carry + 0.65, p: [-22, 2, 26], size: 8, n: 8, seed: 12, kind: "dust" });
    L.push({ t0: C.carry + 0.7, p: [22, 2, 26], size: 8, n: 8, seed: 13, kind: "dust" });
    // notching: the corners puff away
    let s = 20;
    for (const [x, z] of [[24, 24], [-24, 24], [24, -24]]) for (const y of [210, 270, 330, 392]) {
      L.push({ t0: C.notch - 0.05 + (y - 210) * 0.0006, p: tp(x, y, z, C.notch), size: 11, n: 6, seed: s++ });
    }
    // the top of the front opens
    [[-14, 350], [12, 362], [-6, 378], [14, 392]].forEach(([x, y], i) => L.push({ t0: T.open1 - 0.04 + i * 0.05, p: tp(x, y, 25, T.open1), size: 14, n: 9, seed: 40 + i }));
    L.push({ t0: C.ball - 0.05, p: tp(BALL.x, BALL.y, BALL.z + 2, C.ball), size: 6, n: 12, seed: 50 });
    // lightning
    T.strikes.forEach((t, i) => L.push({ t0: t, p: bolts[i].to, size: i === 0 ? 7 : 4.5, n: i === 0 ? 12 : 7, seed: 60 + i, kind: "spark", dur: 0.5 }));
    L.push({ t0: C.rod - 0.05, p: [0, 436, 2], size: 7, n: 10, seed: 70 });
    L.push({ t0: T.rodStrike, p: [0, ROD.tip, 0], size: 4, n: 8, seed: 71, kind: "spark", dur: 0.5 });
    L.push({ t0: T.glow2 - 0.05, p: [33, -19.5, FRONT + 1.2], size: 5, n: 10, seed: 72, kind: "spark", dur: 0.6 });
    // sparks ride the head of the strike all the way down
    for (let tk = T.glow0 + 0.04, i = 0; tk < T.glow2 - 0.05; tk += 0.07, i++) {
      L.push({ t0: tk, p: glowHead(tk).toArray(), size: 2.4, n: 4, seed: 300 + i, kind: "spark", dur: 0.3, rise: 0 });
    }
    // the rest of the front opens, from the bottom up
    for (let i = 0; i < 8; i++) L.push({ t0: T.open2 + i * 0.045, p: [i % 2 ? 12 : -12, 22 + i * 42, 26], size: 17, n: 8, seed: 80 + i });
    L.push({ t0: T.burst, p: [RISER.x, 8, RISER.z + 2], size: 7, n: 14, seed: 90, kind: "water" });
    L.push({ t0: T.burst + 0.22, p: [RISER.x + 2, 6, RISER.z + 3], size: 5, n: 10, seed: 91, kind: "water" });
    [...TANK_Y.map((y) => [-13, y + 1.5, RISER.z + 2]), [ROOF_TANK.x + 2.5, ROOF_TANK.y + 2.3, ROOF_TANK.z + 2]].forEach((p, k) =>
      L.push({ t0: T.tank(k) - 0.04, p, size: 6, n: 8, seed: 95 + k, dur: 0.55 }));
    L.push({ t0: C.lock - 0.04, p: tp(BALL.x, BALL.y - 1, BALL.z + 3, C.lock), size: 6, n: 10, seed: 99 });
    // the closing puff: the whole tower goes up in one cloud
    [[0, 40, 20, 70], [0, 140, 18, 66], [0, 240, 18, 66], [0, 340, 18, 62], [0, 425, 10, 46], [-70, 20, 10, 40], [70, 24, 6, 40]].forEach(([x, y, z, size], i) =>
      L.push({ t0: C.sway - 0.06 - i * 0.02, p: [x, y, z], size, n: 16, seed: 200 + i, dur: 1.35, rise: 0.08, ballScale: 1.15, real: true }));
    return L;
  }
  const PUFFS = puffList();

  // ---- per frame ----
  function apply(t) {
    const st = sceneTime(t);

    // ---- camera ----
    const c = camAt(st, ctx);
    camera.position.copy(c.pos).add(shake(st, c.dist));
    camera.lookAt(c.look);
    camera.near = Math.max(0.12, c.dist * 0.012);
    camera.far = c.dist + 1600;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ---- the tower as a whole: sink, lean, bend ----
    const bx = bendAt(st);
    shared.uBend.value.set(bx, 0, HT);
    R.group.position.y = SINK(st);
    R.group.rotation.z = -LEAN(st) * D2R;

    // ---- stacking (hook) and the square skin ----
    const notched = st >= T.notch;
    R.chunks.forEach((m, k) => {
      const s = pop(st, T.chunk(k), 0.3);
      m.visible = !notched && s > 0.001;
      m.scale.set(Math.max(1e-4, s), Math.max(1e-4, s), Math.max(1e-4, s));
    });
    const sc = pop(st, T.crown, 0.36);
    const popAbout = (o, py, s) => { o.visible = s > 0.001; o.scale.setScalar(Math.max(1e-4, s)); o.position.set(0, py * (1 - s), 0); };
    popAbout(R.roofSquare, 400, sc);
    R.roofSquare.visible = sc > 0.001 && !notched;
    R.crown.forEach((m) => popAbout(m, 400, sc));
    R.notched.visible = notched;
    R.frontHigh.forEach((m) => (m.visible = st < T.open1));
    R.frontLow.forEach((m) => (m.visible = st < T.open2));
    R.streaksFront.forEach((m) => (m.visible = sc > 0.5 && st < T.open2));
    R.streaksSide.forEach((m) => (m.visible = sc > 0.5));
    const opened = st >= T.open1;
    R.slabs.visible = R.core.visible = R.clutter.visible = opened;
    R.bodies.visible = R.heads.visible = R.hairs.visible = R.desks.visible = R.screens.visible = opened;

    // ---- the piles ----
    const pg = pop(st, C.piles, 0.36);
    world.cap.visible = pg > 0.001;
    world.cap.scale.set(1, Math.max(1e-4, pg), 1);
    const grow = lerp(4, -PILE_DEEP - 3.2, smooth(span(st, C.deep - 0.1, C.fifteen + 0.6)));
    world.piles.forEach((m, i) => {
      m.visible = pg > 0.001;
      const s = Math.max(1e-4, pg);
      m.scale.set(s, grow * s, s);
      world.pileTips[i].visible = m.visible;
      world.pileTips[i].scale.setScalar(s);
      world.pileTips[i].position.set(m.position.x, m.position.y - grow * s - 0.9 * s, FRONT);
    });

    // ---- people: green when the sway gets to them ----
    const sick = Math.max(
      smooth(span(st, C.seasick, C.seasick + 0.45)) * (1 - smooth(span(st, C.damperTag - 0.3, C.damperTag + 0.3))),
      st >= C.lock + 0.25 && st < CUT(33) ? smooth(span(st, C.lock + 0.25, C.lock + 0.7)) : 0,
    );
    R.headM.uniforms.uColor.value.setHex(TCOL.skin).lerp(new THREE.Color(TCOL.sick), sick);

    // ---- the tap on the top floor ----
    {
      const [x, y, z] = R.tapAt;
      const du = span(st, C.taps + 0.1, C.taps + 0.65);
      R.drop.visible = du > 0 && du < 1;
      R.drop.position.set(x, y - 0.75 * du * du, z);
      R.stream.visible = st >= T.flow;
      R.stream.scale.set(1, 0.68 * smooth(span(st, T.flow, T.flow + 0.2)) + 1e-4, 1);
    }

    // ---- the damper ----
    {
      const s = pop(st, C.ball, 0.45);
      R.damper.visible = s > 0.001;
      R.damper.scale.setScalar(Math.max(1e-4, s));
      R.damper.position.set(BALL.x * (1 - s), BALL.y * (1 - s), BALL.z * (1 - s));
      const off = ballAt(st);
      const bp = V(BALL.x + off, BALL.y + (off * off) / 14, BALL.z);
      R.ball.position.copy(bp);
      R.ball.rotation.z = -off * 0.05;
      const stretch = (m, a, b) => {
        const d = b.clone().sub(a), len = d.length();
        m.position.copy(a);
        m.quaternion.setFromUnitVectors(UP, d.normalize());
        m.scale.set(1, Math.max(1e-4, len), 1);
      };
      R.cables.forEach((m) => {
        const a = m.userData.ang;
        stretch(m, bp.clone().add(V(Math.cos(a) * 1.5, BALL.r * 0.86, Math.sin(a) * 1.5)), V(...m.userData.top));
      });
      R.pistons.forEach((p) => {
        const foot = V(...p.foot);
        const end = bp.clone().add(V(Math.cos(p.a) * BALL.r * 0.74, -BALL.r * 0.6, Math.sin(p.a) * BALL.r * 0.74));
        const dir = end.clone().sub(foot);
        const len = dir.length();
        stretch(p.rod, foot, end);
        stretch(p.barrel, foot, foot.clone().add(dir.multiplyScalar(Math.min(0.62, 2.4 / len))));
      });
      // shock absorbers glow with the speed of the swing
      const on = st >= CUT(34) && st < CUT(37) ? smooth(span(st, C.working, C.absorbers + 0.2)) : 0;
      const heat = on * (0.35 + 0.65 * Math.abs(Math.cos(phase(st))));
      R.barrelM.uniforms.uColor.value.setHex(TCOL.barrel).lerp(new THREE.Color(TCOL.hot), heat);
      R.barrelM.uniforms.uLift.value = 0.3 * heat;
      const cs = st >= C.lock && st < CUT(33) ? pop(st, C.lock, 0.3) : 0;
      R.clamps.forEach((m) => {
        m.visible = cs > 0.001;
        m.scale.setScalar(Math.max(1e-4, cs));
      });
    }

    // ---- the lightning rod and the path of the strike ----
    {
      const s = pop(st, C.rod, 0.4);
      R.rod.visible = s > 0.001;
      R.rod.scale.setScalar(Math.max(1e-4, s));
      R.rod.position.set(0, ROD.base * (1 - s), 0);
      // the cable draws itself down the corner, then along the ground and down to the plate
      const draw = smooth(span(st, C.rod + 0.15, C.rod + 0.85));
      const cIdx = R.cable.geometry.index.count;
      R.cable.visible = draw > 0;
      R.cable.geometry.setDrawRange(0, Math.floor(cIdx * draw / 48) * 48);
      const draw2 = smooth(span(st, C.rod + 0.8, C.rod + 1.05));
      world.earthCable.visible = draw2 > 0;
      world.earthCable.geometry.setDrawRange(0, Math.floor(world.earthCable.geometry.index.count * draw2 / 48) * 48);
      world.earthPlate.visible = draw2 > 0.99;
      // the glowing head of the strike
      const per = 48;
      const head = span(st, T.glow0, T.glow1), tail = Math.max(0, smooth(head) - 0.14);
      R.glow.visible = st >= T.glow0 && st < T.glow1 + 0.15;
      if (R.glow.visible) {
        const segs = R.glowSegs, a = Math.floor(tail * segs), b = Math.max(a + 1, Math.floor(smooth(head) * segs));
        R.glow.geometry.setDrawRange(a * per, (b - a) * per);
      }
      const h2 = span(st, T.glow1, T.glow2);
      earthGlow.visible = st >= T.glow1 && st < T.glow2 + 0.25;
      if (earthGlow.visible) {
        const a = Math.floor(Math.max(0, smooth(h2) - 0.35) * 60), b = Math.max(a + 1, Math.floor(smooth(h2) * 60));
        earthGlow.geometry.setDrawRange(a * per, (b - a) * per);
      }
      world.earthPlate.material.uniforms.uLift.value = st > T.glow2 - 0.05 ? 0.35 * Math.exp(-(st - T.glow2) / 0.4) : 0;
    }
    // bolts flicker
    let flash = 0;
    for (const b of allBolts) {
      const a = st - b.t;
      b.m.visible = (a >= 0 && a < 0.07) || (a >= 0.1 && a < 0.2);
      if (a >= 0) flash = Math.max(flash, Math.exp(-a / 0.13));
    }
    for (const f of T.flashes) { const a = st - f; if (a >= 0) flash = Math.max(flash, 0.55 * Math.exp(-a / 0.1)); }
    // while the strike runs down the path the whole night flickers
    if (st >= T.glow0 && st < T.glow2 + 0.2) flash = Math.max(flash, (0.42 + 0.18 * Math.sin(st * 53)) * (1 - span(st, T.glow2, T.glow2 + 0.2)));

    // ---- water ----
    {
      let level = 0;
      if (st >= C.pushing && st < T.stage(0)) {
        level = st < T.burst ? 235 * easeOut(span(st, C.pushing, C.pressure + 0.35)) : 235 * (1 - smooth(span(st, T.burst + 0.05, T.burst + 0.75)));
      }
      R.fill.forEach((m, k) => {
        const h = st >= T.stage(0) ? 100 * smooth(span(st, T.stage(k), T.stage(k) + 0.38)) : clamp(level - 100 * k, 0, 100);
        m.visible = h > 0.05;
        m.scale.set(1, Math.max(1e-4, h), 1);
      });
      R.tanks.forEach((g, k) => {
        const s = pop(st, T.tank(k), 0.36);
        const [x, y, z] = g.userData.base;
        g.visible = s > 0.001;
        g.scale.setScalar(Math.max(1e-4, s));
        g.position.set(x, y, z);
        const f = R.tankFill[k];
        const fu = smooth(span(st, T.stage(k) + 0.3, T.stage(k) + 0.58));
        f.visible = fu > 0.01;
        f.scale.set(1, Math.max(1e-4, fu * f.userData.h), 1);
      });
    }

    // ---- weather ----
    const closeUp = c.dist < 160;
    weather.update({
      st,
      wind: closeUp ? 0 : WIND(st),
      swirls: closeUp ? [] : SWIRLS,
      storm: STORM(st),
      bend: bendWorld(st),
    });

    // ---- puffs ----
    puffs.update(PUFFS, st, t);

    // ---- wash, flash and glitch ----
    post.glitch = 0;
    post.seed = Math.floor(t * 30) * 0.731;
    const STORMW = { m: [0.56, 0.62, 0.8], a: [0.02, 0.025, 0.06] };
    const DAWN = { m: [1.1, 0.9, 0.78], a: [0.05, 0.02, 0.0] };
    let m = [1, 1, 1], a = [0, 0, 0], amt = 0;
    const storm = STORM(st);
    if (storm > 0) { m = STORMW.m; a = STORMW.a; amt = storm * (st > CUT(29) ? 1 : 0.9); }
    if (st >= CUT(37) && st < T.reset) {
      const d = smooth(span(st, CUT(37), CUT(37) + 1.2)) * (1 - smooth(span(st, CUT(38), T.reset)));
      m = m.map((v, i) => lerp(v, DAWN.m[i], d * (1 - storm)));
      a = a.map((v, i) => lerp(v, DAWN.a[i], d * (1 - storm)));
      amt = Math.max(amt, d);
    }
    if (flash > 0.01) {
      m = m.map((v) => lerp(v, 1.25, flash));
      a = a.map((v) => lerp(v, 0.22, flash));
      amt = Math.max(amt, flash);
    }
    post.tintMul = m; post.tintAdd = a; post.tintAmt = amt;
    for (const j of [CUT(7), CUT(18), CUT(30)]) if (st >= j && st < j + 0.35) post.glitch = Math.max(post.glitch, 1 - (st - j) / 0.35);
    if (t >= T.rewind0 && t < T.rewind1) post.glitch = Math.max(post.glitch, 0.55 + 0.45 * Math.abs(Math.sin(t * 9)));

    // ---- overlay ----
    const g = core.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, FW, FH);
    drawOverlay(g, t, st, c);
  }

  function drawOverlay(g, t, st, c) {
    const P = (x, y, z) => project(V(x, y, z));
    const TP = (x, y, z) => project(towerPt(x, y, z, st));

    drawRain(g, t, RAIN(st));
    // time jumps
    drawTimeLabel(g, "a windy day", st, CUT(7), CUT(7) + 1.7);
    drawTimeLabel(g, "a stormy night", st, CUT(18), CUT(18) + 1.8);
    drawTimeLabel(g, "years later", st, CUT(30), CUT(30) + 1.8);
    drawTimeLabel(g, "rewind", t, T.rewind0, T.rewind1 + 0.1, "◀◀");

    // hook: soft ground, the piles' depth, the weight going down
    if (st >= CUT(3) && st < C.leaning - 0.45) {
      const p = P(-30, -14, FRONT);
      drawLabel(g, "soft clay", p.x, p.y, st, C.soft, C.leaning - 0.5);
      const hd = TP(0, 60, 24);
      drawMark(g, "!", hd.x + 170, hd.y - 120, st, C.sinking + 0.5, C.leaning - 0.45);
    }
    if (st >= CUT(5) && st < CUT(6)) {
      const a = P(-29, -3.2, FRONT + 1), b = P(-29, PILE_DEEP, FRONT + 1);
      drawDimension(g, a.x, a.y, b.y, "45 m", st, C.fifteen - 0.1, CUT(6) - 0.1);
      drawLabel(g, "= 15 floors", a.x + 190, (a.y + b.y) / 2 - 120, st, C.fifteen + 0.35, CUT(6) - 0.1, { size: 44 });
      const u0 = span(st, C.weight - 0.1, CUT(6));
      if (u0 > 0) for (let i = 0; i < 3; i++) {
        const x = [-12, 4, 20][i];
        const u = (u0 * 1.4 + i * 0.3) % 1;
        const top = P(x + 4, 6, FRONT + 1.5), bot = P(x + 4, PILE_DEEP + 4, FRONT + 1.5);
        drawWavyArrow(g, top.x, top.y, bot.x, bot.y, "#ff8a3d", u);
      }
    }
    // wind: the wind comes at you, the tower moves across it
    if (st >= CUT(7) && st < CUT(8)) {
      const w0 = P(-62, 380, -60), w1 = P(-62, 380, 60);
      drawArrow(g, w0.x, w0.y, w1.x, w1.y, "#7cc8ff", st, C.windy + 0.4, CUT(8) - 0.1, { label: "wind", lx: w1.x + 20, ly: w1.y + 70 });
      const s0 = TP(-26, 418, 0), s1 = TP(26, 418, 0);
      drawArrow(g, s0.x - 60, s0.y - 70, s1.x + 60, s1.y - 70, "#ff5d5d", st, C.across - 0.1, CUT(8) - 0.1, { double: true, label: "sway", ly: s0.y - 160 });
    }
    if (st >= CUT(10) && st < CUT(11)) {
      const p = TP(30, 400, 0);
      drawLabel(g, "push −40%", FW * 0.5, FH * 0.24, st, C.forty, CUT(11) - 0.1, { color: "#2a9d5c" });
    }
    // damper
    if (st >= CUT(12) && st < CUT(14)) {
      const swingU = 0.5 + 0.5 * Math.sin(phase(st));
      if (st >= C.gentle - 0.1 && st < CUT(14)) {
        const p = TP(2.3, 381.9, 14);
        drawArrow(g, p.x - 200, p.y - 330, p.x + 200, p.y - 330, "#ff5d5d", st, C.gentle - 0.1, CUT(14) - 0.15, { double: true, width: 12 });
        void swingU;
      }
      if (st >= CUT(13)) {
        const hd = TP(2.04, 383.9, 14);
        drawBubble(g, hd.x, hd.y, "seasick", st, C.stomach - 0.5, CUT(14) - 0.1);
      }
    }
    if (st >= CUT(15) && st < CUT(16)) {
      const p = TP(BALL.x, BALL.y + 4.4, BALL.z);
      drawLabel(g, "660 t", p.x, p.y - 40, st, C.tonnes, CUT(16) - 0.1, { pointer: true, size: 64 });
    }
    if (st >= CUT(16) && st < CUT(17)) {
      if (st < C.swings - 0.1) {
        const top = TP(0, 392, 24), d = Math.sign(bendAt(C.leans + 0.4)) || 1;
        drawArrow(g, top.x + d * 150, top.y, top.x + d * 400, top.y, "#7cc8ff", st, C.leans, C.swings - 0.15, { label: "tower", lx: top.x + d * 275, ly: top.y - 90 });
      } else {
        const b = TP(BALL.x, BALL.y, BALL.z + 3);
        const dir = -Math.sign(Math.cos(phase(st))) || 1;
        drawArrow(g, b.x - dir * 30, b.y - 260, b.x + dir * 230, b.y - 260, "#ffd23f", st, C.swings - 0.05, CUT(17) - 0.1, { label: "ball", ly: b.y - 350 });
      }
    }
    if (st >= CUT(17) && st < CUT(18)) {
      DESK_FLOORS.forEach((y, i) => {
        const p = TP(16, y + 2.6, 14);
        drawTick(g, p.x + 60, p.y, st, C.damperTag + 0.3 + i * 0.12, CUT(18) - 0.1);
      });
    }
    // lightning
    if (st >= C.hit && st < CUT(19)) {
      const p = TP(0, 440, 0);
      drawMark(g, "!", p.x + 120, p.y - 40, st, C.hit + 0.1, CUT(19));
    }
    if (st >= CUT(19) && st < CUT(20)) {
      drawLabel(g, "23 hits a year", FW * 0.5, FH * 0.24, st, C.times - 0.05, CUT(20) - 0.1, { color: "#e4572e" });
    }
    if (st >= C.rooms - 0.1 && st < CUT(22)) {
      DESK_FLOORS.forEach((y, i) => {
        const p = TP(0, y + 2, 20);
        drawTick(g, p.x + 90, p.y, st, C.rooms + i * 0.1, CUT(22) - 0.1);
      });
    }
    // everything: a tick on every item
    if (st >= CUT(23) && st < CUT(24) + 0.3) {
      const marks = [P(0, -30, FRONT + 2), TP(24, 330, 18), TP(0, 362, 20), TP(0, ROD.tip + 10, 0)];
      marks.forEach((p, i) => drawTick(g, p.x + (i === 1 ? 60 : 0), p.y, st, C.everything - 0.1 + i * 0.13, C.except - 0.1));
    }
    // water
    if (st >= CUT(25) && st < CUT(26)) {
      const hd = TP(...R.tapHead);
      drawMark(g, "?", hd.x - 10, hd.y - 200, st, C.dry - 0.05, CUT(26));
    }
    if (st >= C.pushing && st < CUT(27)) {
      const p = st < C.pressure - 0.1 ? { x: FW * 0.73, y: FH * 0.8 } : (() => { const q = TP(RISER.x + 6, 14, RISER.z); return { x: q.x + 250, y: q.y - 340 }; })();
      const v = easeOut(span(st, C.pushing, C.pressure + 0.4));
      drawGauge(g, p.x, p.y, v, "40 bar", st, C.pushing + 0.15, CUT(27) - 0.1, "#e4572e");
    }
    if (st >= T.burst && st < CUT(27)) {
      const q = TP(RISER.x, 10, RISER.z);
      drawMark(g, "!", q.x + 120, q.y - 160, st, T.burst + 0.05, CUT(27));
    }
    if (st >= CUT(28) && st < CUT(29)) {
      [0, 1, 2, 3].forEach((k) => {
        const y = k < 3 ? TANK_Y[k] : ROOF_TANK.y;
        const p = TP(-6, y + 2, 20);
        drawLabel(g, "10 bar", p.x + 120, p.y, st, T.stage(k) + 0.1, CUT(29) - 0.1, { size: 40, color: "#2a9d5c" });
      });
      if (st >= C.feeds - 0.1) {
        const u0 = span(st, C.feeds - 0.1, CUT(29));
        [0, 1, 2, 3].forEach((k) => {
          const y = k < 3 ? TANK_Y[k] : ROOF_TANK.y;
          const a = TP(-13, y - 4, 20), b = TP(-13, y - 82, 20);
          drawWavyArrow(g, a.x - 50, a.y, b.x - 50, b.y, "#4fb4dc", (u0 * 1.5 + k * 0.2) % 1);
        });
      }
    }
    if (st >= CUT(29) && st < CUT(30)) {
      const hd = TP(...R.tapHead);
      drawTick(g, hd.x + 70, hd.y - 80, st, C.tankTag + 0.2, CUT(30) - 0.1);
    }
    // twist
    if (st >= CUT(31) && st < CUT(32)) {
      const a = TP(BALL.x, BALL.y - BALL.r - 0.8, BALL.z + 3), b = TP(BALL.x + 1, BALL.y - BALL.r - 0.8, BALL.z + 3);
      const k = Math.abs(b.x - a.x);
      drawHDim(g, FW / 2 - k / 2, FW / 2 + k / 2, FH * 0.73, "1 m", st, C.meter - 0.05, CUT(32) - 0.1);
    }
    if (st >= C.lock && st < CUT(33)) {
      DESK_FLOORS.slice(0, 2).forEach((y, i) => {
        const p = TP(-12 + i * 14, y + 2.6, 14);
        drawMark(g, "!", p.x, p.y - 60, st, C.lock + 0.35 + i * 0.1, CUT(33));
      });
    }
    if (st >= C.heat - 0.2 && st < CUT(35)) {
      const u0 = span(st, C.heat - 0.2, CUT(35));
      for (let i = 0; i < 3; i++) {
        const ang = [0.3, 2.4, 4.4][i];
        const a = TP(BALL.x + Math.cos(ang) * 4.6, ATRIUM[0] + 2.5, BALL.z + Math.sin(ang) * 4.6 + 2), b = TP(BALL.x + Math.cos(ang) * 4.6, ATRIUM[0] + 8, BALL.z + Math.sin(ang) * 4.6 + 2);
        drawWavyArrow(g, a.x, a.y, b.x, b.y, "#ff8a3d", (u0 * 1.8 + i * 0.33) % 1);
      }
    }
    if (st >= CUT(35) && st < CUT(36)) {
      const hd = TP(BALL.x, BALL.y + 6, BALL.z);
      drawBubble(g, hd.x, hd.y, "noclamp", st, C.lockIt - 0.1, CUT(36) - 0.1);
    }
    if (st >= CUT(36) && st < CUT(37)) {
      const p = TP(BALL.x, BALL.y + BALL.r + 1.2, BALL.z);
      drawLabel(g, "Taipei 101 · 2015", p.x, p.y - 60, st, C.taipei - 0.05, CUT(37) - 0.1, { pointer: true, size: 54 });
      const q = TP(BALL.x + BALL.r + 1.5, BALL.y, BALL.z);
      drawTick(g, q.x + 40, q.y, st, C.real, CUT(37) - 0.1);
    }

    // name tags: typed onto the item
    if (opts.tags) {
      const tag = (text, p, color, t0, t1) => {
        if (st < t0 || st > t1) return;
        drawTag(g, text, p.x, clamp(p.y, 210, 1040), color, st, t0, t1);
      };
      tag("pile foundation", P(0, -52, FRONT + 2), "#ffd23f", C.pileTag, CUT(7));
      tag("notched corners", TP(0, 440, 0), "#7cc8ff", C.notchTag, CUT(12));
      tag("tuned mass damper", TP(0, 349, 20), "#ffd23f", C.damperTag, CUT(18));
      tag("lightning rod", TP(0, ROD.tip + 22, 0), "#fff07a", C.rodTag, CUT(23));
      tag("water tanks", TP(ROOF_TANK.x + 2, ROOF_TANK.y + 9, ROOF_TANK.z), "#5ee6ff", C.tankTag, CUT(30));
    }

    // captions
    if (opts.captions) drawCaption(g, VO, t, C.sway + 0.3);
  }

  // ---- sound: every effect sits on the same cue as the picture it belongs to ----
  function sfx() {
    const ev = [];
    const at = (st, type, o = {}) => {
      if (st >= T.reset || (st >= T.rewind0 && st < T.rewind1)) return;
      ev.push({ t: st, type, ...o });
    };
    PUFFS.forEach((f, i) => {
      if (f.real) return;
      if (!f.kind) at(f.t0 + 0.04, "pop", { gain: Math.min(1, 0.45 + f.size / 30), pitch: i < 20 ? 0.8 + i * 0.04 : 1.25 - Math.min(0.5, f.size / 30) });
      else if (f.kind === "water") at(f.t0, "splash");
      else if (f.kind === "dust") at(f.t0, "scratch", { gain: 0.5 });
    });
    ev.push({ t: C.sway - 0.12, type: "whoosh", dur: 0.7, gain: 0.8 });
    ev.push({ t: C.sway, type: "pop", gain: 1, pitch: 0.55 });
    ev.push({ t: C.sway + 0.12, type: "pop", gain: 0.7, pitch: 0.75 });
    for (const k of SHAKES) if (!T.strikes.includes(k.t) && k.t !== T.rodStrike) at(k.t, "thump", { gain: Math.min(1, 0.45 + k.a * 0.4) });
    T.strikes.forEach((t, i) => at(t, "thunder", { gain: i === 0 ? 1 : 0.55, dur: i === 0 ? 2.6 : 1.4 }));
    at(T.rodStrike, "thunder", { gain: 0.9, dur: 2.2 });
    for (const f of T.flashes) at(f, "thunder", { gain: 0.35, dur: 2.0 });
    at(T.glow0, "zap", { dur: T.glow2 - T.glow0 + 0.2, gain: 0.9 });
    for (const j of [CUT(7), CUT(18), CUT(30)]) at(j, "whoosh", { dur: 0.5, gain: 0.7 });
    at(T.stack0 - 0.05, "whoosh", { dur: T.crown - T.stack0 + 0.3, gain: 0.5, up: true });
    // wind and rain beds
    at(C.windy, "wind", { dur: CUT(18) - C.windy, gain: 0.8 });
    at(CUT(18), "wind", { dur: CUT(23) - CUT(18), gain: 0.5 });
    at(CUT(18) + 0.6, "rain", { dur: CUT(23) - CUT(18) - 0.4, gain: 0.5 });
    at(CUT(30), "wind", { dur: T.rewind0 - CUT(30) + 0.3, gain: 1.2, strong: true });
    at(T.rewind1, "wind", { dur: CUT(37) + 1 - T.rewind1, gain: 1.0, strong: true });
    at(CUT(30) + 0.3, "rain", { dur: T.rewind0 - CUT(30), gain: 1.0 });
    at(T.rewind1, "rain", { dur: CUT(37) + 0.8 - T.rewind1, gain: 1.0 });
    // the tower complains
    at(C.sinking, "groan", { dur: 1.6, gain: 0.8 });
    at(C.leaning, "groan", { dur: 1.3, gain: 0.9 });
    at(C.lock + 0.3, "groan", { dur: CUT(33) - C.lock - 0.3, gain: 1.0 });
    // ticks and labels
    for (const t0 of [C.everything - 0.1, C.everything + 0.03, C.everything + 0.16, C.everything + 0.29]) at(t0 + 0.05, "tick", { pitch: 1 + (t0 - C.everything) });
    for (const t0 of [C.damperTag + 0.3, C.rooms, C.tankTag + 0.2, C.real]) at(t0 + 0.05, "tick", { gain: 0.7 });
    for (const t0 of [C.soft, C.fifteen - 0.1, C.forty, C.tonnes, C.times - 0.05, C.meter - 0.05, C.taipei - 0.05, ...[0, 1, 2, 3].map((k) => T.stage(k) + 0.1)])
      at(t0 + 0.03, "tick", { gain: 0.55, pitch: 0.8 });
    // bubbles and marks
    for (const t0 of [C.stomach - 0.5, C.lockIt - 0.1, C.sinking + 0.5, C.hit + 0.1, C.dry - 0.05, T.burst + 0.05, C.lock + 0.35])
      at(t0 + 0.04, "pop", { gain: 0.35, pitch: 1.9 });
    // water
    at(C.pushing, "pour", { dur: C.pressure - C.pushing + 0.4, gain: 0.6, water: true });
    for (let k = 0; k < 4; k++) at(T.stage(k), "pour", { dur: 0.6, gain: 0.45, water: true });
    at(T.flow, "pour", { dur: CUT(30) - T.flow - 0.2, gain: 0.25, water: true });
    at(C.taps + 0.6, "pop", { gain: 0.25, pitch: 2.4 });
    ev.push({ t: T.rewind0, type: "rewind", dur: T.rewind1 - T.rewind0 });
    return ev.sort((x, y) => x.t - y.t);
  }

  return { apply, post, sceneTime, SHOTS, T, sfx: sfx() };
}
