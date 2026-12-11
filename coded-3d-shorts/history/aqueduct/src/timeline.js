// The shot list and everything that happens in it. One shot per sentence (a few split at a word). Every time here
// comes from src/cues.js: no second is typed by hand.
// Five sets share the origin; each shot names the one it shows. Puffs carry their set too.
import * as THREE from "three";
import { C, W as WORD, S, E, CUT, END } from "./cues.js";
import { W as FW, H as FH, toon, mesh } from "./core.js";
import { COL } from "./world.js";
import { DECK, BRIDGE_X } from "./sets.js";
import {
  clamp, lerp, smooth, easeInOut, easeOut, backOut, span, hash,
  drawCaption, drawPlaque, plaqueTaps, drawStamp, drawSeal, drawLabel, drawMark, drawTick, drawDim, drawDashed,
  drawArrow, drawWipe, drawNote, WATER, RED, CREAM,
} from "./fx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

// ---------------- when things happen ----------------
export const T = {};
T.WIPE = 0.8;                                  // an ink wipe lasts this long; the picture changes at its middle
T.wipe1 = CUT(28);                             // into the "what if"
T.wipe2 = CUT(31);                             // back to what the Romans did
T.loop = E(35) + 0.5;                          // back to the first frame
// the bridge rises tier by tier: lower on "bridge", middle on "tiers", upper on "arches"
T.bay = (ti, k) => [C.bridge16 - 0.06 + 0.1 * k, C.tiers - 0.08 + 0.045 * k, C.arches - 0.05 + 0.1 * k][ti];
T.cranes = [C.arches + 0.25, C.arches + 0.4, C.blocks16 - 0.1];
T.pipe = (k) => C.ten - 0.12 + 0.105 * k;      // the ten pipes fill in turn
T.pipeFull = (k) => T.pipe(k) + 0.5;
// the date tablet
const STAMP = [
  [0, "c. AD 40"], [CUT(14), "c. AD 50"], [CUT(22), "c. AD 60"], [T.wipe1, "WHAT IF?", true], [T.wipe2, "c. AD 60", true],
  [C.carried - 0.05, "AD 100"], [C.centuries + 0.12, "AD 200"], [CUT(33), "TODAY"],
];
const STAMP0 = [STAMP[0]];

// After the last wipe the set is the first frame again.
export function sceneTime(t) { return t >= T.loop ? 0 : t; }

// ---------------- keyframed numbers ----------------
function keys(list, ease = smooth) {
  return (st) => {
    if (st <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
      if (st <= list[i][0]) {
        const [t0, v0] = list[i - 1], [t1, v1] = list[i];
        return t1 > t0 ? lerp(v0, v1, ease((st - t0) / (t1 - t0))) : v1;
      }
    }
    return list[list.length - 1][1];
  };
}
// the chorobates: tilted on a stone, then levelled by a wedge under its other leg
const LEVEL = keys([[0, 0], [C.flat - 0.25, 0], [C.flat + 0.3, 1]]);
// the hero crane on the bridge: rope out (m) and swing toward the wall (m)
const HDROP = keys([[0, 8.7], [C.walk + 0.05, 8.7], [C.hoist + 0.55, 2.4], [C.laid - 0.32, 2.4], [C.laid - 0.02, 1.45]]);
const HSWING = keys([[0, 0], [C.hoist + 0.35, 0], [C.laid - 0.38, 2.6]]);
// water fronts (0..1 along their channel)
const MAPWATER = keys([[0, 0], [CUT(27), 0], [CUT(28), 0.33], [CUT(32), 0.33], [C.see, 1]], (u) => u);
const ROUTE = keys([[0, 0], [C.becomes - 0.1, 0], [C.channel12 + 0.15, 1]], easeInOut);
const EAST = keys([[0, 0], [C.around - 0.15, 0], [C.height + 0.25, 1]], (u) => u);
const HUMPW = keys([[0, 0], [C.slope + 0.1, 0], [C.stops - 0.1, 0.26]], easeOut);
const STEEPW = keys([[0, 0], [C.rushes - 0.1, 0], [C.rushes + 0.45, 0.42], [C.runs, 1]], (u) => u);
// the drop that cannot climb (map, hill): along the crow line, 0 = the spring
const DROPU = keys([[0, 0.02], [C.hills - 0.1, 0.02], [C.climb - 0.05, 0.215], [C.climb + 0.55, 0.12]], easeInOut);
// the water dot that cannot climb out of the valley (bridge set, s15): 0 = west rim, 0.5 = river, 1 = east rim
const VALU = keys([[0, 0], [C.afford, 0], [C.single - 0.05, 0.5], [C.down15 + 0.05, 0.78], [C.down15 + 0.7, 0.5]], easeInOut);

// ---------------- the shots ----------------
// A camera is { look:[x,y,z], yaw, pitch (degrees), dist }: it orbits its look point. Every shot eases from one to
// the other: the camera never stops.
const cam = (look, yaw, pitch, dist) => ({ look, yaw, pitch, dist });
export const OPEN = cam([-4.0, 0.1, 3.2], 24, 8, 9.8);

const SHOTS = [];
function shot(t0, t1, set, from, to, extra = {}) { SHOTS.push({ t0, t1, set, from, to, ...extra }); }
const sh = (n, set, from, to, extra) => shot(CUT(n), CUT(n + 1), set, from, to, extra);

function blend(a, b, u) {
  return { look: [0, 1, 2].map((i) => lerp(a.look[i], b.look[i], u)), yaw: lerp(a.yaw, b.yaw, u), pitch: lerp(a.pitch, b.pitch, u), dist: lerp(a.dist, b.dist, u) };
}
// two moves in one shot: a to b until tm, then b to c
const two = (a, b, c, t0, tm, t1) => (st) => (st < tm ? blend(a, b, easeInOut(span(st, t0, tm))) : blend(b, c, easeInOut(span(st, tm, t1))));

function buildShots(sets) {
  const M = sets.map, B = sets.bridge;
  // hook: you, on the hilltop by the spring
  sh(1, "spring", OPEN, cam([-5.6, 0.4, 1.2], 16, 11, 16.5));
  // the job: the spring, 20 km of country, Nîmes
  const SPc = [M.SP.x, M.SP.y, M.SP.z];
  const MAP = cam([12, 40, -8], 0, 60, 1150);
  sh(2, "map", cam([SPc[0] + 10, SPc[1], SPc[2] + 40], -8, 52, 210), MAP);
  sh(3, "map", MAP, cam([10, 40, 0], -4, 62, 1110));
  // the fall: the profile
  const PRO = cam([0, 52, 0], 0, 4, 780);
  sh(4, "profile", cam([0, 54, 0], 3, 4, 800), PRO);
  sh(5, "profile", PRO, cam([70, 112, 0], -6, 5, 400));
  sh(6, "profile", cam([-44, 146, 0], 6, 8, 340), cam([-38, 146, 0], 2, 8, 300));
  // loop 1: the chorobates
  sh(7, "spring", cam([3.3, 0.9, -0.6], 34, 20, 13.2), cam([3.4, 0.9, -0.6], 28, 18, 12.2));
  shot(CUT(8), CUT(9), "spring", null, null, { fn: two(cam([3.2, 1.25, -0.6], 22, 24, 5.6), cam([3.4, 1.25, -0.6], 14, 22, 5.0), cam([10.5, 0.4, -1.3], -52, 20, 26), CUT(8), C.measure - 0.35, CUT(9)) });
  sh(9, "spring", cam([3.4, 1.1, -0.6], -16, 11, 9.6), cam([3.4, 1.1, -0.6], -24, 11, 8.8));
  // loop 2: around the hills
  sh(10, "map", cam([-158, 64, -236], -76, 13, 360), cam([-160, 64, -238], -84, 11, 330));
  sh(11, "bridge", cam([228, 47, -118], -18, 40, 95), cam([212, 47, -70], -28, 46, 235));
  sh(12, "map", cam([12, 40, -6], 0, 64, 1170), cam([12, 40, -6], 3, 60, 1130));
  sh(13, "map", cam([12, 40, -6], 3, 60, 1130), cam([14, 40, -12], 5, 58, 1100));
  // loop 3: the bridge
  sh(14, "bridge", cam([2, 18, 0], 20, 22, 540), cam([2, 18, 0], 26, 18, 480));
  sh(15, "bridge", cam([2, 18, 0], 26, 18, 480), cam([4, 22, 0], 29, 13, 445));
  sh(16, "bridge", cam([6, 25, 0], 30, 10, 430), cam([8, 26, 0], 37, 11, 390));
  sh(17, "bridge", cam([14, 44.2, 6.2], 78, 8, 39), cam([14, 44.0, 5.0], 66, 9, 35.5));
  sh(18, "bridge", cam([10, 26, 0], 42, 10, 340), cam([10, 26, 0], 48, 11, 360));
  // loop 4: the covered channel
  // along the open channel: from behind index i1, looking at index i0
  const along = (i0, i1, off, pitch, dist, up = 0.6) => {
    const a = B.eastPath[i0], b = B.eastPath[i1];
    return cam([a.x, a.y + up, a.z], Math.atan2(b.x - a.x, b.z - a.z) / D2R + off, pitch, dist);
  };
  sh(19, "bridge", along(60, 82, 24, 42, 27), along(56, 82, 16, 38, 23));
  const e0 = B.eastPath[0];
  sh(20, "bridge", cam([e0.x - 0.2, e0.y + 0.7, e0.z], 196, 12, 9.5), cam([e0.x, e0.y + 0.7, e0.z], 186, 15, 8.2));
  sh(21, "bridge", cam([216, 47, -92], 160, 38, 75), cam([212, 47, -66], 150, 50, 215));
  // false ending: the city
  sh(22, "city", cam([0.4, 4.4, -44.5], 202, 14, 21), cam([0.4, 4.6, -44.5], 194, 16, 18));
  sh(23, "city", cam([0.4, 4.6, -44.5], 194, 16, 18), cam([0.2, 4.4, -41], 188, 26, 40));
  sh(24, "city", cam([0, 3, -32], 186, 34, 86), cam([0, 3, -30], 178, 38, 94));
  // loop 5: the castellum
  sh(25, "city", cam([0, 4.2, -43], 166, 28, 26), cam([0, 3, -30], 180, 40, 90));
  sh(26, "city", cam([0, 3, -30], 180, 40, 90), cam([0, 3, -31], 188, 38, 84));
  // twist
  shot(CUT(27), T.wipe1, "map", null, null, { fn: (st) => {
    const p = routePt(M, MAPWATER(st));
    return blend(cam([p.x, p.y, p.z], 26, 52, 420), cam([p.x, p.y, p.z], 34, 50, 380), easeInOut(span(st, CUT(27), CUT(28))));
  } });
  const WHAT = cam([0, 56, 0], 0, 4, 770);
  shot(T.wipe1, CUT(29), "profile", cam([0, 54, 0], -2, 4, 790), WHAT);
  sh(29, "profile", WHAT, cam([40, 96, 0], -4, 4, 520));
  sh(30, "profile", cam([104, 116, 0], -8, 5, 175), cam([108, 114, 0], -12, 5, 150));
  shot(T.wipe2, CUT(32), "bridge", null, null, { fn: two(cam([10, 30, 0], 50, 16, 360), cam([10, 32, 0], 44, 20, 300), cam([7, 48.4, 0.2], 34, 36, 8.5), T.wipe2, C.drops31 - 0.45, CUT(32)) });
  sh(32, "map", cam([12, 40, -6], -4, 60, 1160), cam([12, 40, -6], 2, 63, 1120));
  // the proof and the rule: the bridge today
  sh(33, "bridge", cam([2, 25, 0], -36, 9, 380), cam([2, 26, 0], -30, 10, 350));
  sh(34, "bridge", cam([2, 26, 0], -30, 10, 350), cam([2, 27, 0], -24, 11, 380));
  shot(CUT(35), T.loop, "bridge", cam([2, 27, 0], -24, 11, 380), cam([2, 29, 0], -18, 13, 450));
  shot(T.loop, END + 1, "spring", OPEN, OPEN);
}

// a point along the map route, u = 0..1 from the spring
function routePt(M, u) {
  const n = M.route.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f));
  return M.route[i].clone().lerp(M.route[i + 1], f - i);
}

function shotAt(st) {
  for (const s of SHOTS) if (st >= s.t0 && st < s.t1) return s;
  return SHOTS[0];
}
function camAt(st) {
  const s = shotAt(st);
  // tools/frame.mjs can try a framing without editing the shot list
  const k = window.TRY_CAM ?? (s.fn ? s.fn(st) : blend(s.from, s.to, (s.ease ?? easeInOut)(span(st, s.t0, s.t1))));
  const look = V(...k.look), yaw = k.yaw * D2R, pitch = k.pitch * D2R;
  const pos = look.clone().add(V(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)).multiplyScalar(k.dist));
  return { pos, look, dist: k.dist, shot: s };
}

// A hit gets a quarter second of camera shake.
const SHAKES = [
  { t: C.laid - 0.02, a: 0.5 },
  { t: C.climb + 0.05, a: 0.25 },
  { t: C.cast25, a: 0.35 },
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

// ---------------- the timeline ----------------
export function buildTimeline({ scene, camera, sets, puffs, core, opts }) {
  const VO = window.VO;
  const { spring: SP, map: M, profile: P, bridge: B, city: CI } = sets;
  buildShots(sets);
  const proj = new THREE.Vector3();
  const project = (p) => {
    proj.copy(p).project(camera);
    return { x: (proj.x * 0.5 + 0.5) * FW, y: (0.5 - proj.y * 0.5) * FH, z: proj.z };
  };
  const post = { tintMul: [1, 1, 1], tintAdd: [0, 0, 0], tintAmt: 0, glitch: 0, seed: 0, grain: 1, vignette: 0.55 };

  // ---- the chorobates' supports ----
  const CHO_X = 3.5, CHO_Z = -0.6, CHO_HALF = 2.65, LIFT = 0.25;
  SP.wedge.scale.y = LIFT / 0.12;
  SP.wedge.position.x = -2 * CHO_HALF;           // its geometry sits under the right leg: move it to the left
  // the stone under the right leg
  const choRockM = mesh(new THREE.DodecahedronGeometry(0.34, 0).scale(1.2, 0.62, 1.1).translate(CHO_X + CHO_HALF - 0.1, 0.13, CHO_Z), toon(COL.limeLight));
  choRockM.visible = false;
  SP.group.add(choRockM);

  // crow line on the map
  const crowPt = (u) => {
    const x = lerp(M.SP.x, M.CITY.x, u), z = lerp(M.SP.z, M.CITY.z, u);
    return V(x, M.h(x, z), z);
  };
  // the valley profile for the dot that cannot climb (s15)
  const valPt = (u) => {
    const x = lerp(BRIDGE_X[0] - 2, BRIDGE_X[1] + 2, u);
    return V(x, B.h(x, 8) + 0.8, 8);
  };
  const bays = B.bays.flatMap((tier, ti) => tier.map((m, k) => ({ m, ti, k, t: T.bay(ti, k) })));

  // ---- puffs: items arrive behind a burst of puff balls ----
  function puffList() {
    const L = [];
    const add = (set, t0, p, size, n, seed, kind, extra = {}) => L.push({ set, t0, p: p.toArray ? p.toArray() : p, size, n, seed, kind, ...extra });
    // spring
    add("spring", C.cho7 - 0.05, [CHO_X, 1.0, CHO_Z], 1.6, 10, 1);
    add("spring", C.wooden - 0.05, [CHO_X - 2.4, 0.5, CHO_Z], 0.9, 6, 2);
    add("spring", C.wooden + 0.05, [CHO_X + 2.4, 0.5, CHO_Z], 0.9, 6, 3);
    add("spring", C.groove - 0.03, [CHO_X, 1.3, CHO_Z], 0.6, 8, 4, "water", { dur: 0.6 });
    add("spring", C.flat - 0.2, [CHO_X - CHO_HALF, 0.15, CHO_Z], 0.5, 6, 5, "dust");
    // profile
    add("profile", C.slope - 0.05, [P.HUMP_X, 160, 4], 9, 10, 10);
    add("profile", C.steeper - 0.05, [-60, 128, 4], 16, 12, 11);
    add("profile", C.steeper, [40, 110, 4], 16, 12, 12);
    add("profile", C.arrives, [P.STEEP_END + 4, P.steepY(P.STEEP_END) + 2, 4], 8, 10, 13, "water");
    // map
    add("map", C.becomes + (C.channel12 - C.becomes) * 0.55, M.route[M.bridgeI[0]].clone().add(V(0, 6, 0)), 22, 10, 20);
    add("map", C.climb + 0.1, crowPt(0.215).add(V(0, 4, 0)), 9, 8, 21, "water");
    // bridge: the hillside channel goes down in a run of little bursts
    for (let k = 0; k < 14; k++) {
      const t0 = lerp(C.around - 0.1, C.height + 0.1, k / 13);
      const p = B.eastPath[Math.min(B.eastPath.length - 1, Math.round(EAST(t0) * (B.eastPath.length - 1)))];
      add("bridge", t0, [p.x, p.y + 0.8, p.z], 2.0, 5, 30 + k, "dust", { dur: 0.55 });
    }
    // the bays, each from its base
    bays.forEach((b, i) => {
      const { x0, x1 } = b.m.userData;
      const yb = [-2, 22, 41.5][b.ti] + (b.ti === 0 ? 6 : 3);
      add("bridge", b.t - 0.03, [(x0 + x1) / 2, yb, 6], [11, 8, 4.5][b.ti], 5, 50 + i, "dust", { dur: 0.6 });
    });
    B.cranes.forEach((c, i) => add("bridge", T.cranes[i] - 0.04, [c.x, c.y + 4, c.z], 5, 8, 80 + i));
    add("bridge", C.laid - 0.02, [14, 48.8, 1.2], 1.6, 8, 85, "dust", { dur: 0.6 });
    // open stone leaks and fills
    for (let k = 0; k < 4; k++) {
      const p = B.eastPath[18 + k * 12];
      add("bridge", C.leak + 0.08 * k, [p.x + 1.4, p.y + 0.3, p.z], 1.0, 6, 90 + k, "water", { dur: 0.6 });
    }
    for (let k = 0; k < 5; k++) {
      const p = B.eastPath[48 + k * 8];
      add("bridge", C.leaves + 0.07 * k, [p.x, p.y + 2.4, p.z], 1.0, 5, 100 + k, "leaf", { dur: 0.6, rise: -0.6 });
      if (k < 3) add("bridge", C.dirt + 0.08 * k, [p.x, p.y + 1.0, p.z], 0.8, 5, 110 + k, "dust", { dur: 0.5 });
    }
    const e0 = B.eastPath[0];
    add("bridge", C.lining - 0.04, [e0.x, e0.y + 0.6, e0.z + 1], 1.0, 8, 120);
    add("bridge", C.slabs - 0.04, [e0.x, e0.y + 1.9, e0.z + 1.5], 1.3, 8, 121);
    add("bridge", C.slabs + 0.2, [e0.x - 1.5, e0.y + 1.9, e0.z + 6], 1.3, 6, 122);
    // city
    add("city", C.reaches + 0.25, [0, CI.CAST.y + 1.2, -46.5], 1.4, 10, 130, "water");
    add("city", C.cast25 - 0.05, [0, CI.CAST.y + 1.5, CI.CAST.z], 5.5, 14, 131);
    for (let k = 0; k < 10; k++) {
      const p = CI.pipes[k];
      add("city", T.pipe(k) - 0.03, [Math.sin(p.a) * 3.6, CI.CAST.y + 0.8, CI.CAST.z + Math.cos(p.a) * 3.6], 0.9, 5, 140 + k, undefined, { dur: 0.5 });
      add("city", T.pipeFull(k), [p.end.x, p.end.y + 1.0, p.end.z], 1.7, 8, 160 + k, "water");
    }
    return L;
  }
  const PUFFS = puffList();

  // ---- per frame ----
  function apply(t) {
    const st = sceneTime(t);

    // ---- camera ----
    const c = camAt(st);
    camera.position.copy(c.pos).add(shake(st, c.dist));
    camera.lookAt(c.look);
    camera.near = Math.max(0.1, c.dist * 0.01);
    camera.far = c.dist + 2400;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const set = c.shot.set;
    for (const [k, s] of Object.entries(sets)) s.group.visible = k === set;

    // ---- the sets ----
    if (set === "spring") springAt(st);
    if (set === "map") mapAt(st);
    if (set === "profile") profileAt(st);
    if (set === "bridge") bridgeAt(st);
    if (set === "city") cityAt(st);

    // ---- puffs ----
    PUFFS.activeSet = set;
    puffs.update(PUFFS, st, t);

    // ---- the "what if" wash: old sepia ink on the paper ----
    const what = t >= T.wipe1 && t < T.wipe2;
    post.tintMul = [1.0, 0.86, 0.66];
    post.tintAdd = [0.07, 0.035, 0.0];
    post.tintAmt = what ? 0.8 : 0;

    // ---- overlay ----
    const g = core.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, FW, FH);
    drawOverlay(g, t, st, set);
  }

  // ---------------- spring ----------------
  const youHome = SP.you.group.position.clone();
  function springAt(st) {
    const atBench = st >= CUT(7);
    // you: on the hilltop in the hook, behind the bench later
    if (atBench) { SP.you.group.position.set(2.2, 0, -2.4); SP.you.group.rotation.y = 0.15; }
    else { SP.you.group.position.copy(youHome); SP.you.group.rotation.y = 0.35; }
    SP.you.rest();
    SP.you.armR.rotation.x = -0.5;
    if (!atBench) {
      // the hook: you look out over the country, the scroll comes up on "century"
      const u = smooth(span(st, C.century - 0.3, C.century + 0.3));
      SP.you.armR.rotation.x = lerp(-0.5, -1.15, u);
      SP.you.head.rotation.y = 0;
    } else if (st >= C.level && st < CUT(9) + 0.6) {
      SP.you.cheer(smooth(span(st, C.level - 0.1, C.level + 0.25)) * (1 - smooth(span(st, C.measure - 0.3, C.measure))));
    }
    // the chorobates, piece by piece
    const cho = SP.cho, show = (m, tt) => { m.visible = st >= tt; const s = backOut((st - tt) / 0.38); m.scale.set(1, Math.max(0.001, s), 1); };
    cho.group.visible = st >= C.cho7 - 0.02;
    show(cho.parts.beam, C.cho7 - 0.02);
    show(cho.parts.legs, C.wooden - 0.02);
    show(cho.parts.plumb, C.top7 - 0.05);
    cho.parts.water.visible = st >= C.groove;
    // tilted on the stone, then the wedge goes under the left leg and it sits level
    const lv = LEVEL(st);
    const tilt = Math.atan2(LIFT, 2 * CHO_HALF) * (1 - lv);
    cho.group.rotation.z = tilt;
    cho.group.position.set(CHO_X, lerp(LIFT / 2, LIFT, lv), CHO_Z);
    // the water runs to the low end when it is tilted, and lies the length of the groove when level
    const fillU = clamp((st - C.groove) / 0.5);
    const pool = 1 - lv;
    cho.parts.water.scale.set(Math.max(0.01, fillU * lerp(1, 0.45, pool)), 1, 1);
    cho.parts.water.position.x = -0.55 * pool * 0.78;
    cho.parts.water.rotation.z = -tilt;
    SP.wedge.visible = st >= C.flat - 0.3;
    SP.wedge.position.x = -2 * CHO_HALF - 1.4 * (1 - smooth(span(st, C.flat - 0.3, C.flat + 0.15)));
    choRockM.visible = cho.group.visible;
    // the surveyors and the staff appear with the bench
    SP.sur1.group.visible = atBench;
    SP.sur1.group.position.set(-0.2, 0, 0.6);
    SP.sur1.group.rotation.y = 2.2;
    SP.sur1.rest();
    SP.sur1.reach(smooth(span(st, C.flat - 0.5, C.flat - 0.2)) * (1 - smooth(span(st, C.flat + 0.2, C.flat + 0.5))));
    SP.sur2.group.visible = SP.staff.visible = atBench;
    SP.sur2.rest();
    SP.sur2.reach(0.55);
  }
  // ---------------- map ----------------
  const routeSegs = M.ch.segs;
  function mapAt(st) {
    const r = ROUTE(st);
    M.ch.reveal(M.ch.stone, M.ch.stonePer, r);
    M.ch.reveal(M.ch.water, M.ch.waterPer, MAPWATER(st));
    const bu = M.bridgeI[0] / routeSegs;
    M.miniBridge.visible = r >= bu;
    M.miniBridge.scale.setScalar(Math.max(0.001, backOut(span(st, C.becomes + (C.channel12 - C.becomes) * 0.55, C.becomes + (C.channel12 - C.becomes) * 0.55 + 0.4))));
    // the drop on the hill
    const inHill = st >= CUT(10) && st < CUT(11);
    M.drop.visible = inHill;
    if (inHill) {
      const p = crowPt(DROPU(st));
      M.drop.position.set(p.x, p.y + 6.5, p.z);
      M.drop.scale.setScalar(1.5);
    }
  }

  // ---------------- profile ----------------
  function profileAt(st) {
    const what = st >= T.wipe1;
    const steep = what && st >= C.steeper;
    P.humpCh.stone.visible = !what && st >= C.slope - 0.05;
    P.humpCh.stone.scale.y = 1;
    P.humpCh.reveal(HUMPW(st));
    if (!P.humpCh.stone.visible) P.humpCh.water.visible = false;
    P.trueCh.stone.visible = what && !steep;
    P.trueArc.visible = what && !steep;
    P.trueCh.reveal(what && !steep ? 1 : 0);
    P.steepCh.stone.visible = steep;
    P.steepArc.visible = steep;
    P.steepCh.reveal(steep ? STEEPW(st) : 0);
    P.castellum.visible = what;
    P.castWater.visible = what && !steep;
    P.lowPool.visible = what && st >= C.arrives;
    P.lowPool.scale.set(1, Math.max(0.01, easeOut(span(st, C.arrives, C.arrives + 0.6))), 1);
  }

  // ---------------- bridge ----------------
  const heroWheel0 = B.hero.cr.wheel.rotation.z;
  function bridgeAt(st) {
    // the hillside channel goes down along its curve; the west one is there once we see the valley
    const e = EAST(st);
    B.east.reveal(B.east.stone, B.east.stonePer, e);
    B.west.stone.visible = st >= CUT(14);
    const wet = st >= S(19) - 0.2;
    B.east.reveal(B.east.water, B.east.waterPer, wet ? 1 : 0);
    B.west.water.visible = wet;
    B.topWater.visible = st >= C.reaches;
    B.east.reveal(B.east.lining, B.east.liningPer, span(st, C.lining - 0.1, C.lining + 0.7));
    B.east.reveal(B.east.slabs, B.east.slabsPer, easeInOut(span(st, C.slabs - 0.12, C.slabs + 1.1)));
    B.west.slabs.visible = B.topSlabs.visible = st >= C.slabs + 0.5;
    // leaves, dirt and wet stains on the open channel, gone when it is sealed
    const sealed = st >= C.seal;
    B.leaves.visible = st >= C.leaves - 0.05 && !sealed;
    B.leaves.position.y = 2.2 * (1 - easeOut(span(st, C.leaves - 0.05, C.leaves + 0.45)));
    B.dirt.visible = st >= C.dirt && !sealed;
    B.stains.visible = st >= C.leak && !sealed;
    B.stains.scale.setScalar(Math.max(0.001, easeOut(span(st, C.leak, C.leak + 0.8))));
    // the bridge, bay by bay
    for (const b of bays) {
      const u = (st - b.t) / 0.45;
      b.m.visible = u > 0;
      b.m.scale.y = Math.max(0.001, backOut(u, 1.3));
    }
    // cranes, scaffold and men while it is built
    const building = st >= C.arches && st < CUT(19);
    B.cranes.forEach((cr, i) => {
      cr.site.visible = building && st >= T.cranes[i];
      cr.site.scale.setScalar(Math.max(0.001, backOut((st - T.cranes[i]) / 0.4)));
      if (cr.hero) return;
      const drop = 5.2 + 3.2 * Math.sin(st * 0.8 + cr.phase * 6);
      cr.cr.hang(drop, 0.8 + 0.6 * Math.sin(st * 0.5 + cr.phase * 3));
      cr.cr.wheel.rotation.z = -drop / 0.22;
      cr.cr.walker.walk(-drop / 0.22 * 2.2 * 2.4, 1);
    });
    const hd = HDROP(st), hs = HSWING(st);
    B.hero.cr.hang(hd, hs);
    const turn = (8.7 - hd) / 0.22;
    B.hero.cr.wheel.rotation.z = heroWheel0 - turn;
    B.hero.cr.walker.walk(turn * 0.95, hd < 8.69 && hd > 2.41 ? 1 : 0.15);
    B.scaffold.visible = building;
    const ws = [[9.6, DECK, 0.0, 1.4], [18.4, DECK, 0.0, -1.6], [24.5, 47.46, 3.0, -2.4]];
    B.workers.forEach((w, i) => {
      w.group.visible = building && st >= C.blocks16 - 0.2;
      w.group.position.set(ws[i][0], ws[i][1], ws[i][2]);
      w.group.rotation.y = ws[i][3];
      w.rest();
      if (i < 2) w.reach(smooth(span(st, C.laid - 0.6, C.laid - 0.3)) * (1 - smooth(span(st, C.laid + 0.2, C.laid + 0.6))));
      else w.walk(st * 6, st > C.men && st < C.laid ? 0.6 : 0);
    });
    // the men who lay and cover the hillside channel
    const front = (u) => B.eastPath[Math.min(B.eastPath.length - 1, Math.max(0, Math.round(u * (B.eastPath.length - 1))))];
    const laying = st >= C.around - 0.3 && st < CUT(12);
    const covering = st >= CUT(20) && st < CUT(22);
    B.layers.forEach((w, i) => {
      w.group.visible = laying || covering;
      w.rest();
      let p, q;
      if (laying) {
        const u = Math.max(0, e - 0.012 * (i + 1));
        p = front(u); q = front(Math.min(1, u + 0.01));
        w.walk(st * 9 + i * 2, 1);
      } else {
        p = front(0.012 + 0.025 * i); q = front(0.03 + 0.025 * i);
        if (i === 0) w.carry(); else w.reach(0.7 + 0.3 * Math.sin(st * 3 + i));
      }
      const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      const side = (i % 2 ? 1 : -1) * 1.9;
      w.group.position.set(p.x - (dz / l) * side, B.h(p.x - (dz / l) * side, p.z + (dx / l) * side), p.z + (dx / l) * side);
      w.group.rotation.y = Math.atan2(dx, dz);
    });
  }

  // ---------------- city ----------------
  function cityAt(st) {
    const castOn = st >= C.cast25 - 0.02;
    CI.ch.reveal(CI.ch.water, CI.ch.waterPer, span(st, S(22), C.reaches + 0.25));
    CI.basin.visible = !castOn;
    CI.basinWater.scale.y = Math.max(0.01, easeOut(span(st, C.reaches + 0.25, C.reaches + 0.9)));
    CI.basinWater.position.y = 0;
    CI.cast.visible = castOn;
    CI.cast.scale.setScalar(Math.max(0.001, backOut((st - C.cast25 + 0.02) / 0.45)));
    CI.castWater.scale.y = Math.max(0.05, easeOut(span(st, C.cast25 + 0.3, C.splits)));
    CI.pipes.forEach((p, k) => {
      const t0 = T.pipe(k);
      p.pipe.visible = st >= t0;
      const fu = span(st, t0 + 0.05, T.pipeFull(k));
      p.flow.visible = fu > 0;
      p.flow.geometry.setDrawRange(0, Math.round(fu * 60) * 8 * 6);
      p.fountain.visible = st >= t0;
      p.fountain.scale.setScalar(Math.max(0.001, backOut((st - t0) / 0.35)));
      p.fw.visible = st >= T.pipeFull(k);
      p.fw.scale.y = Math.max(0.01, easeOut(span(st, T.pipeFull(k), T.pipeFull(k) + 0.35)));
    });
    CI.people.forEach((q, k) => {
      q.rest();
      q.armR.rotation.x = -0.35;
      if (st >= T.pipeFull(k) + 0.05) q.cheer(smooth(span(st, T.pipeFull(k) + 0.05, T.pipeFull(k) + 0.3)));
    });
    CI.you.rest();
    if (st >= C.done - 0.1 && st < CUT(23) + 0.2) CI.you.cheer(smooth(span(st, C.done - 0.1, C.done + 0.15)));
    if (st >= C.each) CI.you.cheer(smooth(span(st, C.each, C.each + 0.3)));
  }

  // ---------------- overlay ----------------
  function drawOverlay(g, t, st, set) {
    const P3 = (x, y, z) => project(V(x, y, z));
    const tags = opts.tags;
    const clampX = (x, m = 150) => clamp(x, m, FW - m);
    const clampY = (y) => clamp(y, 330, 1010);
    const label = (text, p, t0, t1, o = {}) => { if (tags) drawLabel(g, text, clampX(p.x + (o.dx ?? 0), o.m ?? 150), clampY(p.y + (o.dy ?? 0)), st, t0, t1, o); };
    const plaque = (text, t0, t1, y = 470) => { if (tags) drawPlaque(g, text, FW / 2, y, st, t0, t1); };

    if (set === "spring") {
      if (st >= CUT(7) && st < CUT(8)) {
        const a = P3(CHO_X - 2.95, 1.62, CHO_Z), b = P3(CHO_X + 2.95, 1.62, CHO_Z);
        if (tags) drawDim(g, a.x, a.y - 30, b.x, b.y - 30, "20 ft", st, C.feet - 0.05, C.groove - 0.1, { dy: -80 });
        label("water", P3(CHO_X, 1.3, CHO_Z), C.groove + 0.1, CUT(8) - 0.1, { dy: -210, pointer: true, size: 46 });
      }
      if (st >= CUT(8) && st < CUT(9)) {
        const p = P3(CHO_X + 0.3, 1.4, CHO_Z);
        if (tags) drawTick(g, p.x, p.y - 150, st, C.level, C.measure - 0.35);
        // the level line out to the staff, and the fall it shows
        const top = LIFT + SP.cho.top + 0.02;
        const a = P3(CHO_X + 2.95, top, CHO_Z), b = P3(17.1, top, -2.0);
        drawDashed(g, [[a.x, a.y], [b.x, b.y]], st, C.measure - 0.05, CUT(9) - 0.1, { color: CREAM, width: 7, dash: [18, 14] });
        const gy = SP.h(17.1, -2.0);
        const f0 = P3(17.45, 0, -2.0), f1 = P3(17.45, gy, -2.0);
        if (tags) drawDim(g, f0.x + 26, f0.y, f1.x + 26, f1.y, "", st, C.fall8 - 0.1, CUT(9) - 0.1, { bar: 18 });
        label("fall", P3(17.45, gy / 2, -2.0), C.fall8, CUT(9) - 0.1, { dx: 120, size: 52 });
      }
      if (st >= CUT(9) && st < CUT(10)) {
        plaque("CHOROBATES", C.choTag - 0.05, CUT(10) - 0.15);
        const p = P3(CHO_X, 1.6, CHO_Z);
        if (tags) drawTick(g, p.x, p.y - 120, st, C.choTag + 0.35, CUT(10) - 0.15);
      }
    }

    if (set === "map") {
      const sp = P3(M.SP.x, M.SP.y + 12, M.SP.z), ci = P3(M.CITY.x, M.CITY.y + 18, M.CITY.z);
      if (st >= CUT(2) && st < CUT(4)) {
        label("spring", sp, C.spring - 0.05, CUT(4) - 0.15, { dy: -70, pointer: true, size: 50 });
        const pts = [];
        for (let i = 0; i <= 20; i++) { const q = crowPt(i / 20); const s = P3(q.x, q.y + 6, q.z); pts.push([s.x, s.y]); }
        drawDashed(g, pts, st, C.twenty - 0.05, CUT(4) - 0.15, { dur: 0.7 });
        const mid = P3(...crowPt(0.42).add(V(0, 10, 0)).toArray());
        label("20 km", mid, C.twenty + 0.25, CUT(4) - 0.15, { dx: 120 });
        label("Nîmes", ci, C.nimes - 0.05, CUT(4) - 0.15, { dy: -70, pointer: true, size: 50 });
      }
      if (st >= CUT(3) && st < CUT(4) && tags) {
        drawSeal(g, "pump", 290, 560, st, C.pumps - 0.04, CUT(4) - 0.15, { struck: true, scale: 0.9 });
        drawSeal(g, "gear", 790, 560, st, C.engines - 0.04, CUT(4) - 0.15, { struck: true, scale: 0.9, tilt: 0.06 });
        drawSeal(g, "drop", 540, 860, st, C.gravity - 0.04, CUT(4) - 0.15, { scale: 1.08, fill: "#e6f0e8" });
      }
      if (st >= CUT(10) && st < CUT(11)) {
        const p = crowPt(0.3);
        const s = P3(p.x, p.y + 30, p.z);
        drawMark(g, "x", clampX(s.x), clampY(s.y - 60), st, C.climb + 0.05, CUT(11));
        label("hill", P3(p.x, p.y + 6, p.z), C.hills, CUT(11) - 0.1, { dy: 120, size: 48 });
      }
      if (st >= CUT(12) && st < CUT(14)) {
        const pts = [];
        for (let i = 0; i <= 20; i++) { const q = crowPt(i / 20); const s = P3(q.x, q.y + 6, q.z); pts.push([s.x, s.y]); }
        drawDashed(g, pts, st, S(12) - 0.05, CUT(14) - 0.15, { dur: 0.6, alpha: 0.85 });
        label("20 km", P3(...crowPt(0.42).add(V(0, 10, 0)).toArray()), S(12) + 0.15, CUT(14) - 0.15, { dx: -60, size: 50 });
        const r = routePt(M, 0.6);
        label("50 km", P3(r.x, r.y + 10, r.z), C.fifty12 - 0.03, CUT(14) - 0.15, { dx: 40, bg: "#d6ebe8" });
      }
      if (st >= CUT(13) && st < CUT(14)) {
        plaque("WINDING ROUTE", C.routeTag - 0.05, CUT(14) - 0.15);
        if (tags) drawTick(g, ci.x, ci.y - 60, st, C.routeTag + 0.4, CUT(14) - 0.15);
      }
      if (st >= CUT(27) && st < T.wipe1) {
        const f = routePt(M, MAPWATER(st));
        const s = P3(f.x, f.y + 4, f.z);
        if (tags) drawSeal(g, "day", clampX(s.x + 40, 190), clampY(s.y - 300), st, C.day - 0.05, T.wipe1, { scale: 0.85 });
        label("> 1 day", { x: clampX(s.x + 40, 190), y: clampY(s.y - 300) + 170 }, C.day + 0.15, T.wipe1, { size: 50 });
      }
      if (st >= CUT(32) && st < CUT(33)) {
        label("< 20 m of fall", { x: FW / 2, y: 900 }, WORD(32, "slope") - 0.05, CUT(33) - 0.15, { size: 52 });
        label("50 km", P3(...routePt(M, 0.6).add(V(0, 10, 0)).toArray()), C.fifty32 - 0.03, CUT(33) - 0.15, { dx: 40, bg: "#d6ebe8" });
      }
    }

    if (set === "profile") {
      const PR = P;
      if (st < T.wipe1) {
        drawNote(g, "heights not to scale", FW / 2, 1460, st, CUT(4) + 0.2, CUT(7) - 0.1);
        const sp = P3(PR.SPRING.x - 6, PR.SPRING.y + 14, 0), ci = P3(PR.CAST.x + 10, PR.CAST.y + 18, 0);
        if (st < CUT(6)) {
          label("spring", sp, C.barely - 0.6, CUT(6) - 0.15, { dy: -60, pointer: true, size: 46 });
          label("Nîmes", ci, C.city4 - 0.05, CUT(6) - 0.15, { dy: -60, pointer: true, size: 46 });
          const l0 = P3(PR.SPRING.x, PR.SPRING.y, 0), l1 = P3(PR.CAST.x + 4, PR.SPRING.y, 0);
          const m0 = P3(PR.SPRING.x, PR.CAST.y, 0), m1 = P3(PR.CAST.x + 4, PR.CAST.y, 0);
          drawDashed(g, [[l0.x, l0.y], [l1.x, l1.y]], st, C.barely - 0.1, CUT(6) - 0.15, { width: 6, dash: [16, 12], color: WATER });
          drawDashed(g, [[m0.x, m0.y], [m1.x, m1.y]], st, C.higher, CUT(6) - 0.15, { width: 6, dash: [16, 12], color: "#e8b98a" });
        }
        if (st >= CUT(5) && st < CUT(6) && tags) {
          const a = P3(PR.SPRING.x, 222, 0), b = P3(PR.CAST.x, 222, 0);
          drawDim(g, a.x, a.y, b.x, b.y, "50 km", st, C.whole5 - 0.05, CUT(6) - 0.15, { dy: 72 });
          const c0 = P3(PR.CAST.x + 14, PR.SPRING.y, 0), c1 = P3(PR.CAST.x + 14, PR.CAST.y, 0);
          drawDim(g, c0.x, c0.y, c1.x, c1.y, "< 20 m", st, C.twenty5 - 0.05, CUT(6) - 0.15, { dx: -150, dy: 120 });
        }
        if (st >= CUT(6) && st < CUT(7)) {
          const h = P3(PR.HUMP_X, PR.lineY(PR.HUMP_X) + 30, 0);
          drawMark(g, "!", h.x, clampY(h.y - 40), st, C.stops - 0.05, CUT(7));
          label("water stops", P3(PR.HUMP_X - 30, PR.lineY(PR.HUMP_X - 30) - 12, 0), C.stops, CUT(7) - 0.1, { dy: 110, size: 46 });
        }
      } else {
        drawNote(g, "heights not to scale", FW / 2, 1460, st, T.wipe1 + 0.3, T.wipe2 - 0.4);
        const lvl0 = P3(-150, PR.CAST.y, 0), lvl1 = P3(150, PR.CAST.y, 0);
        if (st >= CUT(29)) drawDashed(g, [[lvl0.x, lvl0.y], [lvl1.x, lvl1.y]], st, C.fast - 0.1, T.wipe2, { width: 6, dash: [16, 12], color: "#e8b98a" });
        if (st >= CUT(29) && st < CUT(30)) {
          const x = P3(PR.cross, PR.CAST.y, 0);
          if (tags) drawMark(g, "!", x.x, clampY(x.y - 140), st, C.before - 0.05, CUT(30));
          label("out of fall", P3(PR.cross, PR.CAST.y, 0), C.runs, CUT(30) - 0.1, { dy: 140, size: 48 });
        }
        if (st >= CUT(30)) {
          const a = P3(PR.STEEP_END + 12, PR.CAST.y, 0), b = P3(PR.STEEP_END + 12, PR.steepY(PR.STEEP_END), 0);
          if (tags) drawDim(g, a.x, a.y, b.x, b.y, "below Nîmes", st, C.tooLow - 0.05, T.wipe2, { dx: -250 });
          const k = P3(PR.CAST.x + 3, PR.CAST.y + 9, 0);
          drawMark(g, "x", k.x, clampY(k.y - 90), st, C.flow30 - 0.05, T.wipe2);
        }
        if (st < CUT(29)) label("steeper", P3(-20, PR.steepY(-20) + 12, 0), C.steeper + 0.1, CUT(29) - 0.1, { dy: -120, size: 50, color: RED });
      }
    }

    if (set === "bridge") {
      if (st >= CUT(11) && st < CUT(12)) {
        const p = B.eastPath[Math.round(B.eastPath.length * 0.45)];
        label("same height", P3(p.x, p.y + 2, p.z), C.height - 0.1, CUT(12) - 0.1, { dy: -120, pointer: true, size: 50 });
      }
      if (st >= CUT(14) && st < CUT(16)) {
        const r0 = P3(BRIDGE_X[0], DECK, 0), r1 = P3(BRIDGE_X[1], DECK, 0);
        drawDashed(g, [[r0.x, r0.y], [r1.x, r1.y]], st, C.valley - 0.1, CUT(16) - 0.1, { width: 6, dash: [16, 12], color: WATER });
        const a = P3(-4, DECK, 0), b = P3(-4, -1.4, 0);
        if (tags && st < CUT(15)) drawDim(g, a.x, a.y, b.x, b.y, "≈ 50 m", st, C.fifty14 - 0.05, CUT(15) - 0.1, { dx: 150 });
      }
      if (st >= CUT(15) && st < CUT(16)) {
        const pts = [];
        for (let i = 0; i <= 40; i++) { const s = project(valPt(i / 40)); pts.push([s.x, s.y]); }
        drawDashed(g, pts, st, C.afford - 0.1, CUT(16) - 0.1, { width: 7, dash: [16, 12], dur: 0.6 });
        const d = project(valPt(VALU(st)));
        if (st >= C.afford) {
          g.save();
          g.beginPath(); g.arc(d.x, d.y - 16, 20, 0, Math.PI * 2);
          g.fillStyle = WATER; g.fill(); g.lineWidth = 6; g.strokeStyle = "#4b3526"; g.stroke();
          g.restore();
        }
        const end = project(valPt(1));
        drawMark(g, "x", clampX(end.x - 60), clampY(end.y - 120), st, C.down15 + 0.5, CUT(16));
      }
      if (st >= CUT(16) && st < CUT(17)) {
        const hb = B.hero.cr.block.getWorldPosition(V(0, 0, 0));
        label("6 t", project(hb), C.six - 0.05, CUT(17) - 0.1, { dy: -110, pointer: true, size: 54 });
        label("3 tiers", P3(-60, 44, 0), C.tiers + 0.1, CUT(17) - 0.1, { dy: -140, size: 48 });
      }
      if (st >= CUT(17) && st < CUT(18)) {
        const p = P3(14, 49.2, 1.2);
        label("no mortar", p, C.without - 0.05, CUT(18) - 0.1, { dy: -150, pointer: true, size: 52 });
      }
      if (st >= CUT(18) && st < CUT(19)) {
        plaque("PONT DU GARD", C.pontTag - 0.05, CUT(19) - 0.15);
        const p = P3(10, 52, 0);
        if (tags) drawTick(g, p.x, clampY(p.y - 60), st, C.pontTag + 0.45, CUT(19) - 0.15);
      }
      if (st >= CUT(19) && st < CUT(20)) {
        const p = B.eastPath[70];
        label("leaks", P3(p.x + 2, p.y, p.z), C.leak, CUT(20) - 0.1, { dx: 150, dy: 60, size: 46 });
        label("leaves + dirt", P3(p.x, p.y + 1.2, p.z), C.leaves, CUT(20) - 0.1, { dy: -170, size: 46 });
      }
      if (st >= CUT(20) && st < CUT(21)) {
        const e0 = B.eastPath[0];
        label("lime + crushed pottery", P3(e0.x - 0.5, e0.y + 0.6, e0.z), C.lime - 0.05, CUT(21) - 0.1, { dy: -230, pointer: true, size: 44, m: 330 });
        label("stone slabs", P3(e0.x, e0.y + 1.9, e0.z), C.slabs + 0.1, CUT(21) - 0.1, { dy: 150, size: 44 });
      }
      if (st >= CUT(21) && st < CUT(22)) {
        plaque("COVERED CHANNEL", C.coverTag - 0.05, CUT(22) - 0.15);
        const p = B.eastPath[60];
        if (tags) drawTick(g, clampX(project(p).x), clampY(project(p).y - 80), st, C.coverTag + 0.45, CUT(22) - 0.15);
      }
      if (st >= T.wipe2 && st < CUT(32)) {
        const a = P3(BRIDGE_X[0], DECK + 3.5, 0), b = P3(BRIDGE_X[1], DECK + 3.5, 0);
        if (tags) drawDim(g, a.x, a.y, b.x, b.y, "whole bridge", st, C.across - 0.05, C.drops31 - 0.45, { dy: -80 });
        label("drop: 2.5 cm", P3(7, DECK + 1.0, 0), C.two31 - 0.05, CUT(32) - 0.1, { dy: -220, pointer: true, size: 54 });
      }
      if (st >= CUT(33) && st < CUT(34)) label("≈ 2,000 years", P3(0, 56, 0), C.thousand - 0.05, CUT(34) - 0.1, { dy: -140, size: 56 });
      if (st >= CUT(34) && st < CUT(35) && tags) {
        drawSeal(g, "pump", 300, 520, st, C.pumps34 - 0.04, CUT(35) - 0.15, { struck: true, scale: 0.85 });
        drawSeal(g, "gear", 780, 520, st, C.engines34 - 0.04, CUT(35) - 0.15, { struck: true, scale: 0.85, tilt: 0.06 });
      }
    }

    if (set === "city") {
      if (st >= CUT(22) && st < CUT(23)) {
        const p = P3(0, CI.CAST.y + 1.2, -45);
        if (tags) drawTick(g, p.x, clampY(p.y - 200), st, C.done - 0.03, CUT(23) - 0.1, 1.2);
      }
      if (st >= CUT(24) && st < CUT(25)) {
        CI.people.forEach((pp, i) => {
          const q = pp.group.position;
          const s = P3(q.x, q.y + 4.4, q.z);
          if (tags && s.x > 80 && s.x < FW - 80 && s.y > 330 && s.y < 1060) drawMark(g, "?", s.x, s.y - 50, st, C.thirsty - 0.3 + 0.045 * i, CUT(25));
        });
        if (tags) drawSeal(g, "jug", 540, 520, st, C.whole24 - 0.05, CUT(25) - 0.15, { scale: 0.75 });
      }
      if (st >= CUT(25) && st < CUT(26)) {
        label("10 pipes", P3(0, CI.CAST.y + 1, CI.CAST.z + 14), C.pipes + 0.1, CUT(26) - 0.1, { dy: -260, size: 52 });
        if (tags) CI.pipes.forEach((p, k) => { const s = P3(p.end.x, p.end.y + 2.4, p.end.z); drawTick(g, clampX(s.x, 70), clampY(s.y - 30), st, T.pipeFull(k) + 0.05, CUT(26) - 0.1, 0.7); });
      }
      if (st >= CUT(26) && st < CUT(27)) {
        plaque("CASTELLUM", C.castTag - 0.05, CUT(27) - 0.15);
        const p = P3(0, CI.CAST.y + 2, CI.CAST.z);
        if (tags) drawTick(g, p.x, clampY(p.y - 90), st, C.castTag + 0.4, CUT(27) - 0.15);
      }
    }

    // the date tablet (the channel's clock), the captions, then the ink over everything
    if (opts.stamp !== false) drawStamp(g, t >= T.loop ? STAMP0 : STAMP, t >= T.loop ? 0 : t);
    if (opts.captions) drawCaption(g, VO, t, T.loop);
    for (const [c, seed] of [[T.wipe1, 3], [T.wipe2, 7], [T.loop, 11]]) drawWipe(g, (t - (c - T.WIPE / 2)) / T.WIPE, seed);
  }

  // ---- sound: every effect sits on the same cue as the picture it belongs to ----
  function sfx() {
    const ev = [];
    const at = (t0, type, o = {}) => { if (t0 < T.loop + 0.6) ev.push({ t: t0, type, ...o }); };
    at(0, "sting", { gain: 1 });
    PUFFS.forEach((f, i) => {
      if (!f.kind) at(f.t0 + 0.03, "pop", { gain: Math.min(1, 0.4 + f.size / 12), pitch: 1.3 - Math.min(0.55, f.size / 14) });
      else if (f.kind === "water") at(f.t0, "splash", { gain: 0.55 });
      else if (f.kind === "dust") at(f.t0 + 0.02, "scratch", { gain: 0.45 });
      else if (f.kind === "leaf") at(f.t0, "scratch", { gain: 0.25 });
    });
    // plaques are carved letter by letter; the date tablet too
    for (const [text, t0, t1] of [["CHOROBATES", C.choTag - 0.05, CUT(10) - 0.15], ["WINDING ROUTE", C.routeTag - 0.05, CUT(14) - 0.15],
      ["PONT DU GARD", C.pontTag - 0.05, CUT(19) - 0.15], ["COVERED CHANNEL", C.coverTag - 0.05, CUT(22) - 0.15], ["CASTELLUM", C.castTag - 0.05, CUT(27) - 0.15]]) {
      plaqueTaps(text, t0, t1).forEach((tt, i) => at(tt, "chisel", { gain: 0.8, pitch: 0.9 + 0.15 * hash(i * 3.1) }));
      at(t0 + 0.02, "clack", { gain: 0.45, pitch: 1.3 });
    }
    STAMP.slice(1).forEach(([t0, text, instant]) => {
      if (instant) return;               // changed under an ink wipe: the brush is the sound
      at(t0, "clack", { gain: 0.35, pitch: 1.5 });
      for (let i = 0; i < text.replace(/ /g, "").length; i++) at(t0 + 0.1 + (0.3 * i) / text.length, "chisel", { gain: 0.5, pitch: 1.1 });
    });
    // stone
    bays.forEach((b, i) => at(b.t + 0.18, "clack", { gain: [0.8, 0.6, 0.45][b.ti], pitch: [0.7, 0.85, 1.05][b.ti] + 0.04 * hash(i) }));
    at(C.laid - 0.02, "clack", { gain: 1, pitch: 0.8 });
    at(C.laid - 0.02, "thump", { gain: 0.5 });
    for (let k = 0; k < 14; k++) at(lerp(C.around - 0.1, C.height + 0.1, k / 13) + 0.05, "clack", { gain: 0.3, pitch: 1.2 + 0.1 * hash(k) });
    at(C.slabs + 0.05, "clack", { gain: 0.7, pitch: 0.95 });
    at(C.slabs + 0.5, "clack", { gain: 0.5, pitch: 1.05 });
    at(C.cast25, "thump", { gain: 0.6 });
    // wood and rope
    at(C.flat - 0.3, "scratch", { gain: 0.6 });
    at(C.flat + 0.15, "clack", { gain: 0.35, pitch: 1.8 });
    at(T.cranes[0], "creak", { dur: CUT(17) - T.cranes[0], gain: 0.5 });
    at(C.walk, "creak", { dur: C.laid - C.walk, gain: 1.0 });
    at(CUT(18), "creak", { dur: CUT(19) - CUT(18), gain: 0.4 });
    // water
    at(C.groove, "pour", { dur: 0.5, gain: 0.35, water: true });
    at(C.slope + 0.1, "pour", { dur: C.stops - C.slope - 0.2, gain: 0.5, water: true });
    at(C.stops - 0.05, "thump", { gain: 0.35 });
    at(C.hills, "pour", { dur: C.climb - C.hills + 0.6, gain: 0.35, water: true });
    at(S(19) - 0.1, "pour", { dur: CUT(21) - S(19) + 0.1, gain: 0.35, water: true });
    at(S(22), "pour", { dur: 1.6, gain: 0.55, water: true });
    for (let k = 0; k < 10; k++) at(T.pipe(k) + 0.05, "pour", { dur: 0.45, gain: 0.25, water: true });
    at(CUT(27), "pour", { dur: T.wipe1 - CUT(27) - 0.2, gain: 0.2, water: true });
    at(C.rushes - 0.1, "pour", { dur: C.runs - C.rushes + 0.4, gain: 0.8, water: true });
    at(T.wipe2 + 0.3, "pour", { dur: CUT(32) - T.wipe2, gain: 0.3, water: true });
    at(CUT(32), "pour", { dur: C.see - CUT(32) + 0.5, gain: 0.3, water: true });
    at(CUT(33), "pour", { dur: T.loop - CUT(33) - 0.2, gain: 0.18, water: true });
    // ticks, marks and seals
    for (const t0 of [C.level, C.choTag + 0.35, C.routeTag + 0.4, C.pontTag + 0.45, C.coverTag + 0.45, C.done - 0.03, C.castTag + 0.4]) at(t0 + 0.04, "tick", { gain: 0.8 });
    for (let k = 0; k < 10; k++) at(T.pipeFull(k) + 0.06, "tick", { gain: 0.35, pitch: 0.9 + 0.05 * k });
    for (const t0 of [C.pumps, C.engines, C.pumps34, C.engines34]) { at(t0 - 0.02, "pop", { gain: 0.5, pitch: 0.9 }); at(t0 + 0.24, "scratch", { gain: 0.6 }); }
    for (const t0 of [C.gravity, C.day, C.whole24]) at(t0 - 0.02, "pop", { gain: 0.5, pitch: 0.9 });
    for (const t0 of [C.climb + 0.05, C.down15 + 0.5, C.flow30 - 0.05]) at(t0, "thump", { gain: 0.45 });
    for (const t0 of [C.stops - 0.05, C.before - 0.05]) at(t0 + 0.04, "pop", { gain: 0.35, pitch: 1.9 });
    for (let i = 0; i < 10; i += 2) at(C.thirsty - 0.3 + 0.045 * i + 0.03, "pop", { gain: 0.3, pitch: 1.7 + 0.05 * i });
    // dims and labels
    for (const t0 of [C.twenty, C.twenty5, C.feet, C.fifty12, C.fifty14, C.six, C.two31, C.thousand, C.tooLow]) at(t0 + 0.03, "tick", { gain: 0.45, pitch: 0.8 });
    // the ink wipes
    for (const c of [T.wipe1, T.wipe2, T.loop]) at(c - T.WIPE / 2, "brush", { dur: T.WIPE + 0.1, gain: 1 });
    return ev.sort((x, y) => x.t - y.t);
  }

  return { apply, post, sceneTime, SHOTS, T, sfx: sfx() };
}
