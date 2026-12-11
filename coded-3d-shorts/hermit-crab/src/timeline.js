// The shot list and everything that happens in it. One shot per sentence (a long one is split at a word when two
// things happen in it). Every time here comes from src/cues.js: no second is typed by hand.
import * as THREE from "three";
import { C, W as WORD, WE, S, E, CUT, END } from "./cues.js";
import { W as FW, H as FH, toon, mesh } from "./core.js";
import { TANK, SAND_LOW, SAND_DEEP, BRANCH_PTS } from "./room.js";
import {
  clamp, lerp, smooth, easeInOut, easeOut, backOut, span, hash, pop, POP,
  drawCaption, drawTag, drawBubble, drawLabel, drawMark, drawTick, drawWavyArrow, drawDimension, drawTimeLabel,
} from "./fx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const D2R = Math.PI / 180;

export function orientQ(up, fwd) {
  const u = up.clone().normalize();
  const f = fwd.clone().addScaledVector(u, -fwd.dot(u)).normalize();
  const r = new THREE.Vector3().crossVectors(u, f);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f));
}
const yawQ = (yaw) => orientQ(UP, V(Math.sin(yaw), 0, Math.cos(yaw)));

// ---------------- when things happen ----------------
const T = {};
T.reset = C.alone + 0.32;                 // under the closing puff the set goes back to its first frame
T.climbStart = WORD(2, "crab");
T.swapOut = C.slips;                      // pulls out of the old shell
T.swapIn = WE(20, "new") + 0.15;          // fully inside the new one
T.pourStart = C.pour + 0.3;
T.pourEnd = C.coconut + 0.55;
T.digDeep = C.digsDown - 0.1;
T.underDeep = C.vanishes + 0.25;
T.handIn = CUT(36) + 0.05;
T.handDig = C.digUp;
T.handUp = C.digUp + 0.55;
T.rewind0 = CUT(37);
T.rewind1 = CUT(38);

// During "Rewind." the picture plays the instinct shot backwards. After the closing puff the set is the first frame.
export function sceneTime(t) {
  if (t >= T.reset) return 0;
  if (t >= T.rewind0 && t < T.rewind1) {
    const u = (t - T.rewind0) / (T.rewind1 - T.rewind0);
    const a = CUT(36), b = T.rewind0 - 0.001;
    return lerp(b, a, easeInOut(u));
  }
  return t;
}

// ---------------- the sand ----------------
export function sandLevel(st) {
  if (st < T.pourStart) return SAND_LOW;
  return lerp(SAND_LOW, SAND_DEEP, smooth(span(st, T.pourStart, T.pourEnd)));
}
const HD = SAND_DEEP;
const CAV = { x: 7, y: 7.2, rx: 10, ry: 5.2 }; // the burrow against the front glass

function holeAt(st) {
  // the tunnel seen through the front glass (substrate loop), then the molt chamber (twist)
  // opens as soon as the crab is under, so no leg ever pokes through solid sand
  if (st >= C.damp2 + 0.15 && st < CUT(27)) {
    const u = backOut(span(st, C.damp2 + 0.15, C.damp2 + 0.55));
    return [CAV.x, CAV.y, CAV.rx * u, CAV.ry * u];
  }
  if (st >= CUT(38) && st < CUT(41)) {
    const u = backOut(span(st, CUT(38), CUT(38) + 0.35));
    return [CAV.x, CAV.y, CAV.rx * u, CAV.ry * u];
  }
  return null;
}

// ---------------- the shots ----------------
// A camera is { look:[x,y,z], yaw, pitch (degrees), dist }: it orbits its look point. Every shot eases from one to
// the other: the camera never stops.
const cam = (look, yaw, pitch, dist) => ({ look, yaw, pitch, dist });
const H0 = SAND_LOW, H1 = SAND_DEEP;
const OPEN = cam([0, 13, 0], 0, 6, 188);

const SHOTS = [];
function shot(t0, t1, from, to, extra = {}) { SHOTS.push({ t0, t1, from, to, ...extra }); }
const sh = (n, from, to, extra) => shot(CUT(n), CUT(n + 1), from, to, extra);

// hook
sh(1, OPEN, cam([0, 13, 0], 2, 6, 176));
sh(2, cam([25, H0 + 4, 7], 22, 12, 50), cam([29, H0 + 4, 10], 28, 10, 44));
shot(CUT(3), C.walksOut, cam([34, 7, 14], 34, -6, 54), cam([34, 15, 14], 38, -2, 52));
shot(C.walksOut, CUT(4), cam([34, 33, 14], 40, 16, 52), cam([37, 33, 17], 48, 20, 58));
sh(4, cam([0, 32, 0], -14, 30, 124), cam([0, 31, 0], -8, 26, 114));
sh(5, cam([10, 20, 2], 12, 6, 74), cam([10, 20, 2], 18, 5, 66));
sh(6, cam([0, 33, 10], 6, 14, 74), cam([0, 33, 10], -3, 12, 70));
// heat
sh(7, cam([14, H0 + 5, 5], -18, 14, 44), cam([14, H0 + 4, 5], -12, 12, 38));
sh(8, cam([14, H0 + 9, 5], 14, 8, 46), cam([14, H0 + 9, 5], 20, 8, 50));
sh(9, cam([16, 21, -8], 20, 6, 84), cam([16, 21, -8], 14, 6, 76));
shot(CUT(10), C.warmEnd - 0.05, cam([-44, 4, 6], -24, 14, 50), cam([-44, 4, 6], -18, 12, 45));
shot(C.warmEnd - 0.05, CUT(11), cam([4, 15, 0], 0, 6, 116), cam([4, 15, 0], 5, 6, 108));
sh(11, cam([18, 22, -6], 9, 8, 68), cam([18, 22, -6], 3, 8, 64));
// water
sh(12, cam([-1, H0 + 4, 9], -34, 18, 42), cam([-1, H0 + 4, 9], -28, 16, 38));
sh(13, cam([1, H0 + 9, 9], -12, 8, 46), cam([1, H0 + 9, 9], -18, 8, 50));
sh(14, cam([-12, H0 + 7, 1], -12, 22, 76), cam([-12, H0 + 7, 1], -18, 20, 68));
sh(15, cam([-17, H0 + 4, 0], 50, 20, 50), cam([-15, H0 + 4, 0], 58, 18, 46));
sh(16, cam([-15, H0 + 7, 0], 0, 12, 64), cam([-15, H0 + 7, 0], 6, 12, 60));
// shells
sh(17, cam([8, H0 + 4, 6], 18, 14, 40), cam([8, H0 + 4, 6], 24, 12, 36));
sh(18, cam([8, H0 + 9, 6], -12, 8, 46), cam([8, H0 + 9, 6], -18, 8, 50));
sh(19, cam([20, H0 + 4, 6], 6, 26, 62), cam([20, H0 + 4, 6], 0, 24, 56));
sh(20, cam([23, H0 + 4, 5], 30, 24, 48), cam([23, H0 + 4, 5], 40, 22, 44));
sh(21, cam([19, H0 + 4, 6], 12, 20, 60), cam([19, H0 + 4, 6], 6, 20, 58));
// substrate
sh(22, cam([4, H0 + 3, 6], -18, 16, 42), cam([4, H0 + 3, 6], -12, 14, 38));
sh(23, cam([4, H0 + 9, 6], 12, 8, 46), cam([4, H0 + 9, 6], 18, 8, 50));
sh(24, cam([0, 27, 2], 0, 8, 124), cam([0, 27, 2], 3, 8, 114));
sh(25, cam([4, 9, 16], 3, 2, 56), cam([5, 9, 16], -3, 2, 50));
sh(26, cam([0, 9, 16], 0, 4, 74), cam([0, 9, 16], 3, 4, 70));
// everything
sh(27, cam([0, 18, 0], 5, 10, 156), cam([0, 18, 0], -3, 10, 146));
sh(28, cam([2, H1 + 5, 4], 0, 10, 74), cam([2, H1 + 4, 4], 0, 10, 44));
// branch
shot(CUT(29), C.falling - 0.05, cam([-4, 24, -12], 6, 2, 62), cam([-4, 25, -12], 10, 2, 58));
shot(C.falling - 0.05, CUT(30), cam([-4, 20, -8], 6, 10, 58), cam([-4, 19, -8], 2, 12, 54));
sh(30, cam([-4, H1 + 7, -6], -12, 18, 48), cam([-4, H1 + 7, -6], -18, 16, 52));
sh(31, cam([-10, 25, -8], 12, 6, 84), cam([-10, 25, -8], 6, 6, 78));
sh(32, cam([-12, 25, -8], 6, 4, 68), cam([-6, 28, -8], 0, 4, 62));
sh(33, cam([-12, 27, -8], -6, 8, 70), cam([-12, 27, -8], -10, 8, 66));
// twist
sh(34, cam([6, H1 + 3, 11], -12, 20, 44), cam([6, H1 + 3, 11], -6, 18, 40));
sh(35, cam([6, H1 + 3, 11], 6, 26, 56), cam([6, H1 + 3, 11], 2, 24, 48));
sh(36, cam([6, 24, 10], 18, 8, 84), cam([6, 24, 10], 22, 8, 76));
// (37 is the rewind: the picture is shot 36 played backwards)
sh(38, cam([6, 8, 16], 3, 2, 52), cam([6, 8, 16], -3, 2, 46));
sh(39, cam([10, 6, 15], 9, 4, 32), cam([10, 6, 15], 9, 4, 27));
sh(40, cam([6, 7, 15], -6, 3, 42), cam([6, 7, 15], -3, 3, 38));
// rule
sh(41, cam([8, H1 + 4, 8], 12, 18, 52), cam([8, H1 + 4, 8], 18, 16, 46));
shot(CUT(42), T.reset, cam([6, H1 + 6, 6], 6, 12, 96), OPEN, { ease: smooth });
shot(T.reset, END + 1, OPEN, OPEN);

function shotAt(st) {
  for (const s of SHOTS) if (st >= s.t0 && st < s.t1) return s;
  return SHOTS[0];
}

function camAt(st) {
  const s = shotAt(st);
  const u = (s.ease ?? easeInOut)(span(st, s.t0, s.t1));
  const look = V(...s.from.look).lerp(V(...s.to.look), u);
  const yaw = lerp(s.from.yaw, s.to.yaw, u) * D2R;
  const pitch = lerp(s.from.pitch, s.to.pitch, u) * D2R;
  const dist = lerp(s.from.dist, s.to.dist, u);
  const pos = look.clone().add(V(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)).multiplyScalar(dist));
  return { pos, look, dist, shot: s };
}

// A hit gets a quarter second of camera shake.
const SHAKES = [
  { t: C.back, a: 1.4 },
  { t: C.digUp + 0.12, a: 0.6 },
  { t: C.lid + POP * 0.5, a: 0.5 },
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
  return v;
}

// ---------------- the crab ----------------
// Paths are lists of points; the crab moves along them at an even speed and its legs step with the distance.
function along(pts, u) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); segs.push(d); total += d; }
  let d = clamp(u) * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const k = segs[i] > 0 ? clamp(d / segs[i]) : 0;
      const p = pts[i].clone().lerp(pts[i + 1], k);
      const dir = pts[i + 1].clone().sub(pts[i]).normalize();
      return { p, dir, dist: clamp(u) * total, total };
    }
    d -= segs[i];
  }
}

const SIZE0 = 1.0, SIZE1 = 1.2, SIZE2 = 1.36;
const P0 = V(24, 0, 6), YAW0 = -0.55;
const CORNER = V(TANK.x1 - 1.3, 0, TANK.z1 - 1.3);
const CORNER_UP = V(-1, 0, -1).normalize();
// spare shell B (the one it moves into)
export const SPARE_REST = (i, h) => {
  const d = [[13, 8, 2.4], [22, 3, 0.9], [28, 10, -1.2]][i];
  return { p: V(d[0], h + 2.75 * SIZE1, d[1]), yaw: d[2] };
};
const MOUNT = V(0, 2.75, 0.15);
function mountedRoot(shellPos, q, size) {
  return shellPos.clone().sub(MOUNT.clone().multiplyScalar(size).applyQuaternion(q));
}
const branchCurve = new THREE.CatmullRomCurve3(BRANCH_PTS.map(([x, y, z]) => V(x, y, z)));

function base(st, size = SIZE0) {
  return { p: V(0, 0, 0), q: yawQ(0), out: 1, walk: 0, size, reach: 0, claw: 0, pinch: 0, legsUp: 0, dig: 0, pale: 0, t: st, visible: true, abd: false, shadowAmt: 1 };
}

function crabAt(st) {
  const h = sandLevel(st);
  const P = base(st, st >= CUT(17) ? (st >= CUT(41) ? SIZE2 : SIZE1) : SIZE0);
  const ground = (x, z) => V(x, h, z);

  // ---- hook ----
  if (st < T.climbStart) {
    // sits, then strolls toward the front corner
    const a = ground(P0.x, P0.z), b = ground(CORNER.x - 3, CORNER.z - 3);
    const u = smooth(span(st, WORD(2, "looks"), T.climbStart));
    const k = along([a, b], u);
    P.p = k.p;
    const yawTo = Math.atan2(b.x - a.x, b.z - a.z);
    P.q = yawQ(lerp(YAW0, yawTo, smooth(span(st, WORD(2, "looks") - 0.2, WORD(2, "looks") + 0.4))));
    P.walk = k.dist;
    return P;
  }
  if (st < C.walksOut) {
    // up the glass seam of the corner
    const u = span(st, T.climbStart, C.walksOut);
    const y = lerp(h + 1, 17, u);
    const tilt = smooth(span(st, T.climbStart, T.climbStart + 0.3));
    const up = UP.clone().lerp(CORNER_UP, tilt).normalize();
    const fwd = V(1, 0, 1).normalize().lerp(UP, tilt).normalize();
    P.p = V(CORNER.x - 3 * (1 - tilt), y * tilt + h * (1 - tilt), CORNER.z - 3 * (1 - tilt));
    P.q = orientQ(up, fwd);
    P.walk = 10 + (y - h);
    return P;
  }
  if (st < CUT(4)) {
    // over the top rim and out
    const u = span(st, C.walksOut, CUT(4) - 0.15);
    const pts = [V(CORNER.x, 32, CORNER.z), V(CORNER.x + 0.6, TANK.y1 + 0.2, CORNER.z + 0.6), V(CORNER.x + 4, TANK.y1 + 0.2, CORNER.z + 4), V(CORNER.x + 7, TANK.y1 - 6, CORNER.z + 7)];
    const k = along(pts, u);
    P.p = k.p;
    const over = smooth(span(u, 0.15, 0.45));
    const down = smooth(span(u, 0.7, 1));
    let up = CORNER_UP.clone().lerp(UP, over).normalize();
    up = up.lerp(V(1, 0, 1).normalize(), down).normalize();
    let fwd = UP.clone().lerp(V(1, 0, 1).normalize(), over).normalize();
    fwd = fwd.lerp(V(0, -1, 0), down).normalize();
    P.q = orientQ(up, fwd);
    P.walk = 40 + k.dist;
    return P;
  }
  if (st < CUT(7)) {
    // back inside, under the new lid
    const p = ground(18, 4);
    P.p = p;
    P.q = yawQ(-0.6 + 0.12 * Math.sin(st * 0.9));
    P.claw = st < CUT(5) ? 0.6 * smooth(span(st, C.lid, C.lid + 0.4)) * (1 - smooth(span(st, CUT(5) - 0.4, CUT(5)))) : 0;
    P.walk = 0.4 * st;
    return P;
  }
  // ---- heat ----
  if (st < C.warmEnd - 0.05) {
    P.p = ground(14, 5);
    P.q = yawQ(-0.35);
    P.out = 1 - smooth(span(st, C.hides, C.hides + 0.5));
    return P;
  }
  if (st < CUT(12)) {
    const a = ground(14, 5), b = ground(22, -4);
    P.out = smooth(span(st, C.warmEnd, C.warmEnd + 0.5));
    const k = along([a, b], smooth(span(st, C.warmEnd + 0.4, CUT(11) + 0.6)));
    P.p = k.p;
    P.q = yawQ(lerp(-0.35, Math.atan2(b.x - a.x, b.z - a.z), smooth(span(st, C.warmEnd + 0.2, C.warmEnd + 0.7))));
    P.walk = k.dist;
    return P;
  }
  // ---- water ----
  if (st < CUT(15)) {
    // tries to climb into the tiny dish: rears up, falls back
    P.p = ground(1.8, 9.4);
    const yaw = -Math.PI / 2 - 0.15;
    let q = yawQ(yaw);
    if (st < CUT(14)) {
      const tries = Math.max(0, Math.sin((st - CUT(12)) * 4.6));
      q = q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.42 * tries));
      P.reach = 0.5 * tries;
    } else {
      // turns to look at the pool
      q = yawQ(lerp(yaw, -2.2, smooth(span(st, C.pool + 0.2, C.pool + 0.7))));
    }
    P.q = q;
    P.walk = 0.3 * st;
    return P;
  }
  if (st < CUT(16)) {
    // over the rim into the pool, tops up its shell, out by the ramp
    const pc = V(-20, h, -4);
    const inWater = V(-20.5, h + 0.75, -2.5);
    if (st < C.tops - 0.1) {
      const pts = [V(-20, h, 9), V(-20, h, 6.8), V(-20, h + 5.2, 4.6), inWater];
      const k = along(pts, smooth(span(st, CUT(15), C.dunks + 0.35)));
      P.p = k.p;
      const climbing = span(k.dist / k.total, 0.3, 0.6);
      const q = yawQ(Math.PI);
      const pitch = -0.7 * Math.sin(Math.PI * climbing) + 0.55 * Math.sin(Math.PI * span(k.dist / k.total, 0.6, 0.95));
      P.q = q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), pitch));
      P.walk = k.dist;
      return P;
    }
    if (st < C.climbsOutRamp - 0.05) {
      P.p = inWater;
      const tip = Math.sin(Math.PI * span(st, C.tops - 0.1, C.tops + 0.7));
      P.q = yawQ(Math.PI - 0.6 * smooth(span(st, C.tops + 0.5, C.climbsOutRamp))).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.75 * tip));
      P.walk = 5;
      return P;
    }
    // ramp: from the pool floor at x -19.4 up to the rim at x -10.6, then down to the sand
    const pts = [inWater, V(-18.6, h + 1.2, -4), V(-11.2, h + 5.5, -4), V(-8.8, h + 5.0, -4), V(-6.5, h, -3.5)];
    const k = along(pts, smooth(span(st, C.climbsOutRamp - 0.05, CUT(16) - 0.05)));
    P.p = k.p;
    const fwd = k.dir.clone();
    const upv = V(-fwd.y, Math.abs(fwd.x) + 0.2, 0).normalize();
    P.q = orientQ(upv.lengthSq() > 0 ? upv : UP, fwd);
    P.walk = 10 + k.dist;
    return P;
  }
  if (st < CUT(17)) {
    P.p = ground(-6, -2);
    P.q = yawQ(lerp(1.2, 0.5, smooth(span(st, CUT(16), CUT(16) + 0.8))));
    P.walk = 30 + 2 * smooth(span(st, CUT(16), CUT(16) + 0.8));
    return P;
  }
  // ---- shells ----
  const B = SPARE_REST(1, h);
  const qB = yawQ(B.yaw);
  const rootInB = mountedRoot(B.p, qB, SIZE1);
  const front = V(Math.sin(B.yaw), 0, Math.cos(B.yaw));
  const testPos = B.p.clone().setY(h).addScaledVector(front, 6.2);
  const testYaw = B.yaw + Math.PI;
  if (st < CUT(20)) {
    P.p = ground(8, 6);
    P.q = yawQ(0.35 + 0.15 * Math.sin(st * 1.3));
    P.out = 1.22 + 0.05 * Math.sin(st * 7);
    P.walk = 0.6 * st;
    P.squeeze = true;
    return P;
  }
  if (st < T.swapOut) {
    const a = ground(8, 6);
    const k = along([a, testPos], smooth(span(st, CUT(20), C.tests - 0.05)));
    P.p = k.p;
    const yawTo = Math.atan2(testPos.x - a.x, testPos.z - a.z);
    P.q = yawQ(lerp(lerp(0.35, yawTo, smooth(span(st, CUT(20), CUT(20) + 0.3))), testYaw, smooth(span(st, C.tests - 0.4, C.tests))));
    P.walk = k.dist;
    P.out = 1.22;
    P.reach = smooth(span(st, C.tests - 0.1, C.tests + 0.25)) * (1 - smooth(span(st, T.swapOut - 0.25, T.swapOut)));
    P.pinch = P.reach;
    P.squeeze = true;
    return P;
  }
  if (st < T.swapIn) {
    // out of the old shell, a turn, and backwards into the new one
    const u = span(st, T.swapOut, T.swapIn);
    const side = testPos.clone().addScaledVector(V(front.z, 0, -front.x), 3.5).addScaledVector(front, 1.5);
    const k = along([testPos, side, rootInB], smooth(u));
    P.p = k.p;
    P.q = yawQ(lerp(testYaw, B.yaw + Math.PI * 2, smooth(span(u, 0.15, 0.8))));
    P.walk = 20 + k.dist;
    P.abd = true;
    return P;
  }
  if (st < CUT(22)) {
    P.p = rootInB;
    P.q = qB;
    P.walk = 30;
    return P;
  }
  // ---- substrate ----
  if (st < T.pourStart) {
    P.p = ground(4, 6).add(V(0, -1.4 * smooth(span(st, CUT(22), C.digging + 0.3)), 0));
    P.q = yawQ(-0.5).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.38 * smooth(span(st, CUT(22), C.digging + 0.3))));
    P.dig = st < CUT(24) ? smooth(span(st, CUT(22), C.digging)) : 1 - smooth(span(st, CUT(24), T.pourStart));
    P.shadowAmt = 0.4;
    return P;
  }
  if (st < C.damp2 - 0.1) {
    P.p = ground(4, 10);
    P.q = yawQ(-0.3);
    return P;
  }
  if (st < CUT(27)) {
    // digs down from the surface into the tunnel seen through the front glass
    const u = smooth(span(st, C.damp2 - 0.1, C.tunnels + 0.1));
    const surface = V(CAV.x + 2, h, 5), inside = V(CAV.x + 2, CAV.y - CAV.ry + 0.3, 10.8);
    P.p = surface.clone().lerp(inside, u);
    P.q = yawQ(lerp(-0.3, -Math.PI / 2, smooth(span(st, C.damp2 - 0.1, C.tunnels + 0.3))));
    P.dig = u < 1 ? 1 : 0;
    P.shadow = u > 0.95;
    P.walk = 2 * u;
    return P;
  }
  // ---- everything ----
  if (st < CUT(29)) {
    P.p = ground(2, 5);
    P.q = yawQ(st < CUT(28) ? 0 : lerp(0, -0.9, smooth(span(st, C.except, C.except + 0.6))));
    P.claw = st >= CUT(28) ? 0.5 * smooth(span(st, C.except + 0.3, C.except + 0.7)) : 0;
    return P;
  }
  // ---- branch ----
  if (st < C.falling) {
    // climbing the back glass
    const y = lerp(h + 2, 27, smooth(span(st, CUT(29), C.falling)));
    const tilt = smooth(span(st, CUT(29), CUT(29) + 0.25));
    P.p = V(-4, lerp(h, y, tilt), lerp(-11, TANK.z0 + 0.6, tilt));
    P.q = orientQ(UP.clone().lerp(V(0, 0, 1), tilt).normalize(), V(0, 0, -1).lerp(UP, tilt).normalize());
    P.walk = y * 1.2;
    return P;
  }
  if (st < CUT(31)) {
    // falls on its back, legs in the air, then rights itself
    const fall = span(st, C.falling, C.back);
    const right = smooth(span(st, C.trees, C.trees + 0.6));
    const top = V(-4, 27, TANK.z0 + 0.6);
    const landed = V(-4, h + 6.3, -9);
    let p = top.clone().lerp(landed, fall * fall);
    p.y += 3 * Math.sin(Math.PI * fall) * (1 - fall);
    const bounce = st > C.back ? 1.2 * Math.abs(Math.sin((st - C.back) * 9)) * Math.exp(-(st - C.back) * 5) : 0;
    p.y += bounce;
    const qWall = orientQ(V(0, 0, 1), UP);
    const qBack = orientQ(V(0, -1, 0), V(0.3, 0, 1));
    let q = qWall.clone().slerp(qBack, smooth(fall));
    const qUp = yawQ(0.4);
    q = q.slerp(qUp, right);
    p = p.lerp(ground(-4, -9), right);
    P.p = p;
    P.q = q;
    P.legsUp = clamp(span(st, C.falling + 0.2, C.back)) * (1 - right);
    P.walk = st * 4 * right;
    return P;
  }
  if (st < C.bark - 0.2) {
    P.p = ground(-4, -9).lerp(ground(-26, -6), smooth(span(st, CUT(31), C.bark - 0.2)));
    P.q = yawQ(lerp(0.4, -2.2, smooth(span(st, CUT(31), CUT(31) + 0.5))));
    P.walk = 20 * smooth(span(st, CUT(31), C.bark - 0.2));
    P.claw = 0.4 * smooth(span(st, C.branch, C.branch + 0.4));
    return P;
  }
  if (st < CUT(34)) {
    // up the branch and back down
    let u;
    const goingUp = st < C.down - 0.25;
    if (goingUp) u = lerp(0.06, 0.86, smooth(span(st, C.bark - 0.2, C.up + 0.3)));
    else u = lerp(0.86, 0.32, smooth(span(st, C.down - 0.25, CUT(33) + 0.5)));
    const p = branchCurve.getPointAt(u).add(V(0, h, 0));
    const tan = branchCurve.getTangentAt(u);
    let up = UP.clone().addScaledVector(tan, -UP.dot(tan)).normalize();
    up = up.add(V(0, 0, 0.35)).normalize();
    P.p = p.addScaledVector(up, 1.5);
    P.q = orientQ(up, goingUp ? tan : tan.clone().negate());
    P.walk = u * 60;
    P.shadow = false;
    return P;
  }
  // ---- twist ----
  if (st < CUT(36)) {
    const u = smooth(span(st, T.digDeep, T.underDeep));
    P.p = ground(CAV.x, 11).add(V(0, -11 * u, 0));
    P.q = yawQ(-0.4).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.5 * smooth(span(st, T.digDeep, T.digDeep + 0.3))));
    P.dig = st < T.underDeep ? smooth(span(st, T.digDeep, T.digDeep + 0.3)) : 0;
    P.visible = u < 0.99;
    P.shadowAmt = 1 - u;
    return P;
  }
  if (st < CUT(37)) {
    // the first instinct: dug up in a hand, soft and limp
    const hp = handAt(st);
    if (st < T.handDig + 0.25) {
      P.p = ground(CAV.x, 11).add(V(0, -11, 0));
      P.visible = false;
      return P;
    }
    P.p = hp.pos.clone().add(V(0, -6.5, -1.5));
    P.q = yawQ(0.6).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5));
    P.out = 0.55;
    P.pale = 0.75;
    P.legsUp = 0.35;
    P.shadow = false;
    return P;
  }
  if (st < CUT(41)) {
    // in the molt chamber
    const done = smooth(span(st, C.done, C.done + 0.7));
    const eat = span(st, C.eats - 0.1, E(40));
    P.p = V(CAV.x + 4.2 - 2.2 * smooth(eat), CAV.y - CAV.ry + 0.35, 11.6);
    P.q = yawQ(-Math.PI / 2);
    P.pale = 0.85 * (1 - done);
    P.reach = 0.6 * smooth(span(st, C.eats - 0.2, C.eats + 0.2));
    P.pinch = st > C.eats ? 1 : 0;
    P.size = SIZE2;
    P.walk = 3 * eat;
    P.shadowAmt = 0.6;
    return P;
  }
  // ---- rule ----
  {
    const u = smooth(span(st, CUT(41), C.growing - 0.1));
    P.p = ground(8, 8).add(V(0, -9 * (1 - u), 0));
    P.q = yawQ(0.3);
    P.visible = u > 0.05;
    P.claw = 0.8 * smooth(span(st, C.growing, C.growing + 0.4)) * (1 - smooth(span(st, CUT(42) + 0.6, CUT(42) + 1.2)));
    P.walk = 3 * u;
    return P;
  }
}

function handAt(st) {
  const above = V(CAV.x, 62, 34), ready = V(CAV.x, 26, 13), inSand = V(CAV.x, HD + 1.5, 11.5), lifted = V(CAV.x + 2, 33, 14);
  let pos, curl = 0;
  if (st < T.handDig) { pos = above.clone().lerp(ready, smooth(span(st, T.handIn, T.handDig))); }
  else if (st < T.handUp) {
    const u = span(st, T.handDig, T.handUp);
    pos = ready.clone().lerp(inSand, smooth(span(u, 0, 0.45)));
    pos.y += 1.5 * Math.sin(u * Math.PI * 4) * (u > 0.4 ? 1 : 0);
    curl = smooth(span(u, 0.2, 0.7));
  } else {
    pos = inSand.clone().lerp(lifted, smooth(span(st, T.handUp, T.handUp + 0.6)));
    curl = 1;
  }
  return { pos, curl, visible: st >= T.handIn && st < T.rewind0 };
}

// ---------------- the timeline ----------------
export function buildTimeline({ scene, camera, room, crab, skin, shellA, puffs, core, opts }) {
  const VO = window.VO;
  const sandM = toon(0xe9cd92);
  const mound = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), sandM);
  scene.add(mound);
  const spareB = room.spares[1];
  const proj = new THREE.Vector3();
  const project = (x, y, z) => {
    proj.set(x, y, z).project(camera);
    return { x: (proj.x * 0.5 + 0.5) * FW, y: (0.5 - proj.y * 0.5) * FH, z: proj.z };
  };

  // the pop-in props, each on the word that names it
  const props = [
    { o: room.lid, at: C.lid },
    { o: room.mat, at: C.mat },
    { o: room.thermo, at: C.thermostat },
    { o: room.pool, at: C.pool, onSand: true },
    { o: room.spares[0], at: C.shells, spare: 0 },
    { o: room.spares[1], at: C.shells + 0.09, spare: 1 },
    { o: room.spares[2], at: C.shells + 0.18, spare: 2 },
    { o: room.branch, at: C.branch, onSand: true },
  ];

  const post = { tintMul: [1, 1, 1], tintAdd: [0, 0, 0], tintAmt: 0, glitch: 0, seed: 0 };

  // puffs: items arrive behind a burst of white balls; sand flies when it digs
  function puffList(st, h) {
    const L = [
      { t0: C.lid - 0.05, p: [0, TANK.y1, 2], size: 15, n: 18, seed: 1 },
      { t0: C.mat - 0.05, p: [20, 24, -18], size: 9, n: 12, seed: 2 },
      { t0: C.thermostat - 0.05, p: [-46, 2, 6], size: 6, n: 10, seed: 3 },
      { t0: C.pool - 0.05, p: [-20, h + 2, -4], size: 10, n: 14, seed: 4 },
      { t0: C.shells - 0.05, p: [13, h + 2, 8], size: 4.5, n: 8, seed: 5 },
      { t0: C.shells + 0.04, p: [22, h + 2, 3], size: 5, n: 8, seed: 6 },
      { t0: C.shells + 0.13, p: [28, h + 2, 10], size: 4.5, n: 8, seed: 7 },
      { t0: C.pour - 0.05, p: [0, 58, 2], size: 10, n: 12, seed: 8 },
      { t0: E(24) - 0.05, p: [0, 58, 2], size: 9, n: 10, seed: 9 },
      { t0: C.branch - 0.05, p: [-12, h + 9, -9], size: 15, n: 18, seed: 10 },
      { t0: C.dunks + 0.2, p: [-20, h + 4.2, 0], size: 5, n: 12, seed: 11, kind: "water" },
      { t0: C.back, p: [-4, h + 1, -9], size: 5, n: 10, seed: 12, kind: "sand" },
      { t0: C.damp2, p: [CAV.x + 2, h + 1, 11.5], size: 4, n: 8, seed: 13, kind: "sand" },
      { t0: T.handDig + 0.15, p: [CAV.x, HD + 1, 11.5], size: 6, n: 12, seed: 14, kind: "sand" },
      { t0: T.handDig + 0.45, p: [CAV.x, HD + 1, 11.5], size: 5, n: 10, seed: 15, kind: "sand" },
      { t0: C.growing - 0.55, p: [8, HD + 1, 8], size: 6, n: 12, seed: 16, kind: "sand" },
      { t0: C.alone - 0.05, p: [0, 17, 6], size: 30, n: 46, seed: 17, dur: 1.3, rise: 0.1, ballScale: 1.1, real: true },
      { t0: C.alone - 0.16, p: [28, 19, 11], size: 17, n: 18, seed: 18, dur: 1.15, rise: 0.15, real: true },
      { t0: C.alone - 0.12, p: [-27, 17, 6], size: 15, n: 16, seed: 19, dur: 1.15, rise: 0.15, real: true },
    ];
    // digging in thin sand and in deep sand
    for (let k = 0, t0 = CUT(22) + 0.2; t0 < T.pourStart - 0.3; t0 += 0.34, k++) {
      L.push({ t0, p: [4 - 3 * Math.sin(-0.5), SAND_LOW + 0.8, 6 - 3 * Math.cos(-0.5)], size: 2.6, n: 6, seed: 40 + k, kind: "sand", dur: 0.55 });
    }
    for (let k = 0, t0 = T.digDeep; t0 < T.underDeep; t0 += 0.3, k++) {
      L.push({ t0, p: [CAV.x, HD + 0.8, 11], size: 3.2, n: 7, seed: 80 + k, kind: "sand", dur: 0.55 });
    }
    return L;
  }

  function apply(t) {
    const st = sceneTime(t);
    const h = sandLevel(st);

    // ---- camera ----
    const c = camAt(st);
    camera.position.copy(c.pos).add(shake(st, c.dist));
    camera.lookAt(c.look);
    camera.updateMatrixWorld();

    // ---- sand, burrow ----
    room.setSand(h, holeAt(st));
    room.sand.sandTop.uniforms.uColor.value.setHex(h > SAND_LOW + 1 ? 0xd9b47c : 0xe9cd92);

    // ---- props ----
    for (const it of props) {
      const s = pop(st, it.at);
      it.o.visible = s > 0.001;
      it.o.scale.setScalar(Math.max(1e-4, s) * (it.o.userData.shellScale ?? 1));
      const b = it.o.userData.base;
      if (it.spare !== undefined) {
        const r = SPARE_REST(it.spare, h);
        it.o.position.copy(r.p);
        it.o.quaternion.copy(yawQ(r.yaw));
      } else {
        it.o.position.set(b[0], b[1] + (it.onSand ? h : 0), b[2]);
      }
    }
    room.dish.position.set(room.dish.userData.base[0], h, room.dish.userData.base[2]);
    room.cord.visible = st >= C.thermostat;
    // the lid: lifted for the pour, slid back for the hand
    if (room.lid.visible) {
      const lift = smooth(span(st, C.pour - 0.4, C.pour - 0.05)) * (1 - smooth(span(st, E(24), E(24) + 0.4)));
      const slide = st >= CUT(36) && st < T.rewind0 ? smooth(span(st, CUT(36), CUT(36) + 0.35)) : 0;
      room.lid.position.set(0, TANK.y1 + 0.3 + 46 * lift, -10 * lift - 26 * slide);
    }
    // the bag that pours the substrate
    {
      const s = pop(st, C.pour) * (1 - smooth(span(st, E(24) - 0.05, E(24) + 0.2)));
      room.bag.visible = s > 0.001;
      room.bag.scale.setScalar(Math.max(1e-4, s));
      const tilt = smooth(span(st, C.pour + 0.05, T.pourStart));
      room.bag.position.set(-2, 58, 2);
      room.bag.rotation.set(0, 0, -2.1 * tilt);
      const pouring = st > T.pourStart - 0.05 && st < T.pourEnd;
      room.stream.visible = pouring && room.bag.visible;
      if (room.stream.visible) {
        const top = 52, bot = h;
        room.stream.position.set(4, (top + bot) / 2, 2);
        room.stream.scale.set(1, top - bot, 1);
      }
    }
    // the hand
    {
      const hp = handAt(st);
      room.hand.visible = hp.visible;
      room.hand.position.copy(hp.pos);
      room.hand.rotation.set(1.94, 0.2, 0);
      room.fingers.forEach((f, i) => (f.rotation.x = lerp(-1.15, -0.25, hp.curl) + 0.06 * i));
    }
    // the mound over the buried crab
    {
      const vis = st >= T.digDeep && st < CUT(41) && !(st >= T.handDig && st < T.rewind0);
      const g = smooth(span(st, T.digDeep, T.underDeep));
      mound.visible = vis && st < CUT(38);
      mound.position.set(CAV.x, h - 0.2, 11);
      mound.scale.set(4.5 * g + 0.01, 1.6 * g + 0.01, 3.6 * g + 0.01);
    }

    // ---- the crab ----
    const P = crabAt(st);
    crab.root.visible = P.visible !== false;
    crab.root.position.copy(P.p);
    crab.root.quaternion.copy(P.q);
    crab.setPose({ ...P, showAbdomen: P.abd, shadow: P.shadow !== false && P.shadowAmt > 0.02 });
    // shells: A until the swap, B after it
    const wearA = st < T.swapOut;
    const wearB = st >= T.swapIn;
    crab.root.updateMatrixWorld(true);
    const mountWorld = new THREE.Matrix4();
    if (wearA) {
      crab.mount.updateMatrixWorld(true);
      mountWorld.copy(crab.mount.matrixWorld);
      shellA.matrixAutoUpdate = false;
      shellA.matrix.copy(mountWorld).multiply(new THREE.Matrix4().makeScale(shellA.userData.shellScale, shellA.userData.shellScale, shellA.userData.shellScale));
      shellA.matrixWorldNeedsUpdate = true;
    } else {
      // dropped where it was left; rides the sand
      const Pd = crabAt(T.swapOut);
      const q = Pd.q.clone();
      const at = Pd.p.clone().add(MOUNT.clone().multiplyScalar(Pd.size).applyQuaternion(q));
      const drop = smooth(span(st, T.swapOut, T.swapOut + 0.25));
      at.y = lerp(at.y, h + 2.0, drop);
      const qr = q.clone().slerp(q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.35)), drop);
      shellA.matrixAutoUpdate = false;
      shellA.matrix.compose(at, qr, V(1, 1, 1).multiplyScalar(shellA.userData.shellScale));
      shellA.matrixWorldNeedsUpdate = true;
    }
    if (wearB) {
      crab.mount.updateMatrixWorld(true);
      spareB.matrixAutoUpdate = false;
      const s = spareB.userData.shellScale;
      spareB.matrix.copy(crab.mount.matrixWorld).multiply(new THREE.Matrix4().makeScale(s, s, s));
      spareB.matrixWorldNeedsUpdate = true;
      spareB.visible = crab.root.visible;
    } else {
      spareB.matrixAutoUpdate = true;
    }
    // the shell goes with the crab into the sand
    shellA.visible = wearA ? crab.root.visible : st >= T.swapOut;

    // ---- the old skin (molt chamber) ----
    {
      const vis = st >= CUT(38) && st < CUT(41);
      skin.root.visible = vis;
      if (vis) {
        const eat = smooth(span(st, C.eats, E(40) + 0.1));
        const k = SIZE1 * (1 - 0.8 * eat);
        skin.root.position.set(CAV.x - 5.4 + 1.2 * eat, CAV.y - CAV.ry + 0.35 + 0.9, 11.6);
        skin.root.quaternion.copy(yawQ(Math.PI / 2 + 0.25).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.55)));
        skin.setPose({ out: 1, size: k, t: 0, shadow: false, claw: 0.1 });
      }
    }

    // ---- puffs ----
    puffs.update(puffList(st, h), st, t);

    // ---- wash and glitch ----
    post.tintAmt = 0;
    post.glitch = 0;
    post.seed = Math.floor(t * 30) * 0.731;
    const NIGHT = { m: [0.6, 0.66, 0.95], a: [0.02, 0.03, 0.08] };
    const DUSK = { m: [1.08, 0.84, 0.68], a: [0.04, 0.0, 0.0] };
    const setTint = (w, amt) => { post.tintMul = w.m; post.tintAdd = w.a; post.tintAmt = amt; };
    if (st >= CUT(7) && st < CUT(12)) setTint(NIGHT, 1 - 0.35 * smooth(span(st, C.warmEnd, CUT(12))));
    else if (st >= CUT(12) && st < CUT(13)) setTint({ m: [1.06, 1.0, 0.86], a: [0.03, 0.02, 0] }, 1 - smooth(span(st, CUT(12), CUT(13))));
    else if (st >= CUT(34) && st < CUT(35)) setTint(DUSK, 0.85);
    else if (st >= CUT(35) && st < CUT(36)) {
      const k = 0.5 + 0.5 * Math.cos((st - CUT(35)) / (CUT(36) - CUT(35)) * Math.PI * 6);
      setTint(NIGHT, 0.95 * (1 - k));
    }
    const jumps = [CUT(7), CUT(12), CUT(17), CUT(34), CUT(35)];
    for (const j of jumps) if (st >= j && st < j + 0.35) post.glitch = Math.max(post.glitch, 1 - (st - j) / 0.35);
    if (t >= T.rewind0 && t < T.rewind1) post.glitch = Math.max(post.glitch, 0.55 + 0.45 * Math.abs(Math.sin(t * 9)));

    // ---- overlay ----
    const g = core.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, FW, FH);
    drawOverlay(g, t, st, h, P, project);
  }

  function drawOverlay(g, t, st, h, P, project) {
    const crabHead = () => {
      const p = P.p.clone().add(V(0, 7 * P.size, 0).applyQuaternion(P.q));
      return project(p.x, p.y, p.z);
    };
    // time jumps
    drawTimeLabel(g, "that night", st, CUT(7), CUT(7) + 1.7);
    drawTimeLabel(g, "next morning", st, CUT(12), CUT(12) + 1.7);
    drawTimeLabel(g, "a week later", st, CUT(17), CUT(17) + 1.7);
    drawTimeLabel(g, "a month later", st, CUT(34), CUT(34) + 1.7);
    drawTimeLabel(g, "days later", st, CUT(35), CUT(35) + 1.5);
    drawTimeLabel(g, "rewind", t, T.rewind0, T.rewind1 + 0.1, "◀◀");

    // hook: damp air held in by the lid
    if (st >= CUT(5) && st < CUT(6)) {
      const u0 = span(st, C.damp - 0.1, CUT(6));
      for (let i = 0; i < 4; i++) {
        const u = (u0 * 1.6 + i * 0.27) % 1;
        if (u0 <= 0) break;
        const x = -24 + i * 15;
        const a = project(x, h + 4, 4), b = project(x + 3, TANK.y1 - 3, 2);
        drawWavyArrow(g, a.x, a.y, b.x, b.y, "#9fe3ff", u);
      }
      const L = project(-14, 27, 10);
      drawLabel(g, "75% humidity", L.x, L.y, st, C.damp, CUT(6) - 0.1);
    }
    // heat
    if (st >= CUT(7) && st < CUT(8)) {
      const L = project(14, h + 10, 5);
      drawLabel(g, "68°F", L.x, L.y, st, WORD(7, "barely"), CUT(8) - 0.1, { color: "#2b7bd6" });
      const hd = project(14, h + 6, 5);
      drawMark(g, "cold", hd.x + 140, hd.y - 120, st, C.hides + 0.3, CUT(8));
    }
    if (st >= CUT(8) && st < CUT(9)) {
      const hd = project(14, h + 5, 5);
      drawBubble(g, hd.x, hd.y, "tropic", st, C.tropical, CUT(9) - 0.1);
    }
    if (st >= C.warmEnd - 0.05 && st < CUT(12)) {
      const u0 = span(st, C.warmEnd, CUT(12));
      for (let i = 0; i < 4; i++) {
        const u = (u0 * 2.2 + i * 0.25) % 1;
        const x = 12 + i * 6;
        const a = project(x, h + 3, -12), b = project(x, h + 18, -12);
        if (st < CUT(11)) drawWavyArrow(g, a.x, a.y, b.x, b.y, "#ff8a3d", u);
      }
      if (st < CUT(11)) {
        const w = project(24, h + 23, -6), c = project(-22, h + 23, -6);
        drawLabel(g, "80°F", w.x, w.y, st, C.eighty, CUT(11) - 0.1, { color: "#e4572e" });
        drawLabel(g, "75°F", c.x, c.y, st, C.eighty + 0.25, CUT(11) - 0.1, { color: "#2b7bd6" });
      }
    }
    // water
    if (st >= CUT(13) && st < CUT(14)) {
      const hd = crabHead();
      drawBubble(g, hd.x, hd.y, "shellwater", st, C.seawater - 0.15, CUT(14) - 0.1);
    }
    // shells
    if (st >= CUT(17) && st < CUT(18)) {
      const hd = crabHead();
      drawMark(g, "!", hd.x + 70, hd.y - 90, st, C.spilling, CUT(18));
    }
    if (st >= CUT(18) && st < CUT(19)) {
      const hd = crabHead();
      drawBubble(g, hd.x, hd.y, "snail", st, C.borrow - 0.2, CUT(19) - 0.1);
    }
    if (st >= CUT(19) && st < CUT(20)) {
      const L = project(22, h + 11, 3);
      drawLabel(g, "1 size up", L.x, L.y, st, C.sizeUp, CUT(20) - 0.1, { pointer: true });
    }
    // substrate
    if (st >= CUT(22) && st < CUT(23)) {
      const hd = project(4, h + 8, 4);
      drawMark(g, "?", hd.x + 40, hd.y - 60, st, C.sticks, CUT(23));
    }
    if (st >= CUT(23) && st < CUT(24)) {
      const hd = project(4, h + 5, 6);
      drawBubble(g, hd.x, hd.y, "burrow", st, C.bury - 0.15, CUT(24) - 0.1);
    }
    if (st >= CUT(25) && st < CUT(26)) {
      const a = project(-24, 0.3, TANK.z1 + 0.5), b = project(-24, SAND_DEEP, TANK.z1 + 0.5);
      drawDimension(g, a.x, a.y, b.y, "6 in", st, C.six, CUT(26) - 0.1);
    }
    // everything: green ticks on every item
    if (st >= CUT(27) && st < CUT(29)) {
      const marks = [[0, TANK.y1 + 5, 8], [20, 33, -16], [-20, h + 8, -4], [21, h + 8, 6], [26, h - 4, TANK.z1]];
      marks.forEach((m, i) => {
        const p = project(...m);
        drawTick(g, p.x, p.y, st, C.everything - 0.1 + i * 0.12, C.except - 0.1);
      });
    }
    // branch
    if (st >= C.back - 0.05 && st < C.trees + 0.4) {
      const hd = project(P.p.x, P.p.y + 3, P.p.z);
      drawMark(g, "anger", hd.x + 110, hd.y - 120, st, C.back, C.trees + 0.4);
    }
    if (st >= CUT(30) && st < CUT(31)) {
      const hd = project(-4, h + 5, -8);
      drawBubble(g, hd.x, hd.y, "tree", st, C.trees - 0.2, CUT(31) - 0.1);
    }
    // twist
    if (st >= CUT(35) && st < CUT(36)) {
      const m = project(CAV.x, h + 4, 11);
      drawMark(g, "?", m.x, m.y - 60, st, S(35) + 0.3, CUT(36));
    }
    if (st >= C.check - 0.1 && st < T.rewind0) {
      const hp = handAt(st).pos;
      const m = project(hp.x - 2, hp.y - 12, hp.z);
      drawMark(g, "!", m.x - 160, m.y, st, C.check - 0.1, T.rewind0);
    }
    if (st >= CUT(38) && st < CUT(39)) {
      const p = project(CAV.x - 5, CAV.y + 1.2, TANK.z1);
      drawLabel(g, "old skin", p.x, p.y - 150, st, WORD(38, "old"), CUT(39) - 0.1, { pointer: true });
    }
    if (st >= CUT(39) && st < CUT(40)) {
      drawBubble(g, FW * 0.62, FH * 0.42, "nodig", st, WORD(39, "digging") - 0.1, CUT(40) - 0.1);
    }
    if (st >= CUT(40) && st < CUT(41)) {
      const p = project(CAV.x - 2, CAV.y + 3, TANK.z1);
      drawLabel(g, "+ calcium", p.x, p.y - 170, st, C.calcium - 0.05, CUT(41) - 0.1, { color: "#2a9d5c" });
    }

    // name tags: typed onto the item
    if (opts.tags) {
      const tag = (text, pos, color, t0, t1) => {
        if (st < t0 || st > t1) return;
        const p = project(...pos);
        drawTag(g, text, p.x, p.y, color, st, t0, t1);
      };
      tag("glass lid", [0, TANK.y1 + 2, TANK.z1], "#ffd23f", C.lidTag, CUT(7));
      tag("heat mat", [20, 24, -14], "#4cc9f0", C.matTag, CUT(12));
      tag("salt water pool", [-17, h + 8, 0], "#5ee6ff", C.poolTag, CUT(17));
      tag("spare shells", [19, h + 9, 6], "#ff8fab", C.shellsTag, CUT(22));
      tag("deep substrate", [0, 9, TANK.z1], "#ffb347", C.substrateTag, CUT(27));
      tag("climbing branch", [-12, h + 15, -9], "#9be15d", C.branchTag, CUT(34));
    }

    // captions
    if (opts.captions) drawCaption(g, VO, t, C.alone + 0.3);
  }

  // ---- sound: every effect sits on the same cue as the picture it belongs to ----
  function sfx() {
    const ev = [];
    // a scene-time event is heard at the same film time, except inside the rewind and after the reset
    const at = (st, type, o = {}) => {
      if (st >= T.reset || (st >= T.rewind0 && st < T.rewind1)) return;
      ev.push({ t: st, type, ...o });
    };
    for (const f of puffList(0, SAND_LOW)) {
      if (f.real) continue;
      if (!f.kind) at(f.t0 + 0.04, "pop", { gain: Math.min(1, 0.55 + f.size / 30), pitch: 1.25 - Math.min(0.5, f.size / 30) });
      else if (f.kind === "water") at(f.t0, "splash");
      else at(f.t0, "scratch", { gain: f.dur ? 0.35 : 0.6 });
    }
    // the closing puff: one big soft burst that wipes the set
    ev.push({ t: C.alone - 0.1, type: "whoosh", dur: 0.7, gain: 0.8 });
    ev.push({ t: C.alone, type: "pop", gain: 1, pitch: 0.55 });
    ev.push({ t: C.alone + 0.12, type: "pop", gain: 0.7, pitch: 0.75 });
    // hits
    for (const k of SHAKES) at(k.t, "thump", { gain: Math.min(1, 0.45 + k.a * 0.4) });
    // time jumps, the fall, the hand, the swap
    for (const j of [CUT(7), CUT(12), CUT(17), CUT(34), CUT(35)]) at(j, "whoosh", { dur: 0.5, gain: 0.7 });
    at(C.falling, "whoosh", { dur: 0.45, gain: 0.55, up: true });
    at(T.handIn, "whoosh", { dur: 0.6, gain: 0.6 });
    at(T.swapOut, "whoosh", { dur: 0.3, gain: 0.35 });
    at(T.swapIn - 0.05, "pop", { gain: 0.6, pitch: 1.4 });
    // ticks: the green ticks, labels and the thermostat reading
    for (let i = 0; i < 5; i++) at(C.everything - 0.1 + i * 0.12 + 0.05, "tick", { pitch: 1 + i * 0.12 });
    for (const t0 of [C.damp, WORD(7, "barely"), C.eighty, C.eighty + 0.25, C.sizeUp, C.six, WORD(38, "old"), C.calcium - 0.05])
      at(t0 + 0.03, "tick", { gain: 0.55, pitch: 0.8 });
    // thought bubbles and marks: a small blip
    for (const t0 of [C.tropical, C.seawater - 0.15, C.borrow - 0.2, C.bury - 0.15, C.trees - 0.2, WORD(39, "digging") - 0.1,
      C.hides + 0.3, C.spilling, C.sticks, C.back + 0.1, S(35) + 0.3, C.check - 0.1])
      at(t0 + 0.04, "pop", { gain: 0.35, pitch: 1.9 });
    // heat, water and sand
    at(C.warmEnd, "hiss", { dur: 1.6, gain: 0.35 });
    at(C.tops, "pour", { dur: 0.9, gain: 0.45, water: true });
    at(T.pourStart - 0.05, "pour", { dur: T.pourEnd - T.pourStart + 0.15, gain: 0.8 });
    for (let k = 0; k < 4; k++) at(T.handDig + 0.1 + k * 0.12, "scratch", { gain: 0.6 });
    for (let k = 0; k < 3; k++) at(C.eats + 0.1 + k * 0.22, "scratch", { gain: 0.3 });
    ev.push({ t: T.rewind0, type: "rewind", dur: T.rewind1 - T.rewind0 });
    return ev.sort((a, b) => a.t - b.t);
  }

  return { apply, post, sceneTime, SHOTS, T, sfx: sfx() };
}
