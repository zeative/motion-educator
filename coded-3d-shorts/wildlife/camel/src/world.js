// The desert: rolling dunes under a warm sky, a sun, far dunes that shimmer, a few rocks and dry shrubs.
// The props the story adds (the thorn bush, the water hole) and the camel's footprints live here too.
// Units are metres. The camel's stage is the flat-ish patch around the origin; the dunes rise away from it.
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";

export const COL = {
  sky: 0xf6d9ae, skyTop: 0xefbd83, skyLow: 0xfbe8c8,
  sand: 0xe8c690, sandFar: 0xe2b57d, sandDeep: 0xd9a86e, print: 0xcfa36c,
  rock: 0xc38e5f, rock2: 0xb07a4f, dry: 0xc9a55a, sage: 0x93a65f, leaf: 0x7fa65a, leaf2: 0x9bbd63,
  twig: 0x8a5a3a, thorn: 0xf3e3c3, water: 0x4fb4dc, water2: 0x7fd0ec, mud: 0xb98b5a, reed: 0x8fb35a,
  sun: 0xfff4d6, halo: 0xfde4ad,
};

// ---- the ground's height: flat around the stage, dunes beyond ----
function dunes(x, z) {
  // asymmetric ridges: gentle on the windward side, steep on the lee (a dune's slip face)
  const ridge = (u, w) => { const f = ((u / w) % 1 + 1) % 1; return f < 0.72 ? Math.pow(f / 0.72, 1.6) : Math.pow((1 - f) / 0.28, 2.2); };
  const a = ridge(x * 0.82 + z * 0.35 + 8 * Math.sin(z * 0.021), 46) * 7.5;
  const b = ridge(-x * 0.55 + z * 0.9 + 6 * Math.sin(x * 0.03), 63) * 10;
  const c = Math.sin(x * 0.11 + 1.3) * Math.sin(z * 0.09) * 0.6;
  return a + b * 0.8 + c;
}
export function groundY(x, z) {
  const r = Math.hypot(x * 0.8, z);
  const k = THREE.MathUtils.smoothstep(r, 16, 46);
  // the stage itself has small ripples only
  const ripple = 0.018 * Math.sin(x * 1.3 + z * 0.4) + 0.012 * Math.sin(z * 1.7 - x * 0.2);
  return k * (dunes(x, z) - 3) + ripple * (1 - k) - 0.0;
}

// The sky: a dome coloured from the warm low horizon to a deeper top. Flat, no ink.
function buildSky(scene) {
  const geo = new THREE.SphereGeometry(1400, 48, 24);
  const top = new THREE.Color(COL.skyTop), mid = new THREE.Color(COL.sky), low = new THREE.Color(COL.skyLow);
  const cols = [];
  const p = geo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 1400;
    if (h < 0.06) c.copy(low);
    else if (h < 0.35) c.copy(low).lerp(mid, (h - 0.06) / 0.29);
    else c.copy(mid).lerp(top, Math.min(1, (h - 0.35) / 0.5));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  const mat = toon(0xffffff, { flat: true, vertexColors: true, side: THREE.BackSide });
  const sky = mesh(geo, mat, { ink: false });
  sky.renderOrder = -10;
  scene.add(sky);
  return { sky, mat };
}

export function buildWorld(scene) {
  const W = {};
  W.sky = buildSky(scene);

  // the sun: a disc and a halo that always face the camera
  const sun = new THREE.Group();
  const halo = mesh(new THREE.CircleGeometry(95, 48), toon(COL.halo, { flat: true }), { ink: false });
  const disc = mesh(new THREE.CircleGeometry(58, 48), toon(COL.sun, { flat: true }), { ink: false });
  disc.position.z = 1;
  sun.add(halo, disc);
  scene.add(sun);
  W.sun = sun;
  W.sunDisc = disc;
  W.sunHalo = halo;

  // the ground
  const SIZE = 700, SEG = 220;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  W.sandMat = toon(COL.sand);
  const ground = mesh(g, W.sandMat);
  scene.add(ground);
  W.ground = ground;

  // far dunes: big soft mounds on the horizon (these shimmer)
  const farM = toon(COL.sandFar);
  const far = new THREE.Group();
  [[-260, -380, 150, 38, 90], [-60, -460, 190, 52, 120], [170, -420, 160, 44, 100], [330, -300, 140, 30, 90],
   [-420, -220, 160, 34, 110], [60, -300, 120, 22, 80], [-180, -300, 110, 20, 70]].forEach(([x, z, rx, ry, rz]) => {
    const m = mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), farM);
    m.scale.set(rx, ry, rz);
    m.position.set(x, -4, z);
    far.add(m);
  });
  scene.add(far);

  // rocks and dry tufts scattered around the stage (kept out of the camel's path along z ≈ 0)
  const rockM = toon(COL.rock), rock2M = toon(COL.rock2), dryM = toon(COL.dry), sageM = toon(COL.sage);
  const rocks = [[7, -5, 0.8], [-9, -7, 1.1], [12, 6, 0.6], [-14, 5, 0.9], [4.5, 7, 0.45], [-6, 11, 0.5], [18, -10, 1.4], [-20, -14, 1.6], [2.2, -6, 0.6]];
  rocks.forEach(([x, z, s], i) => {
    const m = mesh(new THREE.DodecahedronGeometry(1, 0), i % 2 ? rockM : rock2M);
    m.scale.set(s * 1.3, s * 0.6, s);
    m.rotation.set(0.3 * i, 0.9 * i, 0.1);
    m.position.set(x, groundY(x, z) + s * 0.15, z);
    scene.add(m);
    const sh = blob(s * 1.5, s * 1.2, 0.18);
    sh.position.set(x + 0.3, groundY(x, z) + 0.02, z + 0.2);
    scene.add(sh);
  });
  const tufts = [[5, -3], [-6.5, -3.5], [9, 3], [-11, 2], [15, -2], [-16, -3], [2, 5.5], [-8, 7], [22, 4], [-24, 6], [-1, -4.5]];
  tufts.forEach(([x, z], i) => {
    const t = new THREE.Group();
    const n = 7;
    for (let k = 0; k < n; k++) {
      const blade = mesh(new THREE.ConeGeometry(0.05, 0.55 + 0.25 * ((k * 7) % 3), 5), i % 3 === 0 ? sageM : dryM);
      const a = (k / n) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12);
      blade.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      t.add(blade);
    }
    t.position.set(x, groundY(x, z), z);
    scene.add(t);
  });

  // ---- the thorn bush (loop 2): twigs, long pale thorns and small leaves ----
  W.bush = buildBush();
  scene.add(W.bush.group);

  // ---- the water hole (loop 4) ----
  W.pool = buildPool();
  scene.add(W.pool.group);

  // ---- the sand storm: a rolling wall of dust balls, moved by the timeline ----
  {
    const wall = new THREE.Group();
    const mA = toon(0xd9b07a), mB = toon(0xc99a63), mC = toon(0xe6c48f);
    const balls = [];
    for (let i = 0; i < 46; i++) {
      const h = (k) => { const x = Math.sin((i + 1) * 127.1 * k + 31.7) * 43758.5453; return x - Math.floor(x); };
      const r = 2.6 + 4.5 * h(1);
      const m = mesh(new THREE.SphereGeometry(1, 18, 12), [mA, mB, mC][i % 3]);
      const z = -40 + 43 * h(2), y = r * 0.6 + 16 * h(3) * h(3);
      m.userData = { x: -3 * h(4) + (y > 10 ? -2 : 0), y, z, r, ph: h(5) * 6.28 };
      wall.add(m);
      balls.push(m);
    }
    wall.visible = false;
    scene.add(wall);
    W.storm = { group: wall, balls };
  }

  // ---- footprints: a pool of flat ovals, placed by the timeline ----
  const printM = toon(COL.print, { flat: true, polygonOffset: true });
  W.prints = [];
  for (let i = 0; i < 140; i++) {
    const m = mesh(new THREE.CircleGeometry(0.13, 14), printM, { ink: false });
    m.rotation.x = -Math.PI / 2;
    m.scale.set(1, 1.25, 1);
    m.visible = false;
    scene.add(m);
    W.prints.push(m);
  }
  return W;
}

export const BUSH = { x: 0.9, z: -0.85 };
function buildBush() {
  const group = new THREE.Group();
  const twigM = toon(COL.twig), thornM = toon(COL.thorn), leafM = toon(COL.leaf), leaf2M = toon(COL.leaf2);
  const Y = new THREE.Vector3(0, 1, 0);
  const branches = [];
  const thorns = [];
  const leaves = [];
  // a little tree: a trunk splitting into branches, each with thorns in pairs
  const add = (a, b, r, depth, seed) => {
    const d = b.clone().sub(a);
    const len = d.length();
    const m = mesh(new THREE.CylinderGeometry(r * 0.7, r, 1, 7), twigM);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(Y, d.clone().normalize());
    m.scale.set(1, len, 1);
    group.add(m);
    branches.push(m);
    // thorn pairs along the twig
    const n = Math.max(2, Math.round(len / 0.13));
    for (let i = 1; i < n; i++) {
      const p = a.clone().addScaledVector(d, i / n);
      for (const s of [1, -1]) {
        const th = mesh(new THREE.ConeGeometry(0.016, 0.15, 5), thornM);
        const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(Math.sin(i + seed), 0.3, Math.cos(i + seed))).normalize().multiplyScalar(s);
        th.position.copy(p).addScaledVector(side, 0.05);
        th.quaternion.setFromUnitVectors(Y, side.clone().addScaledVector(d.clone().normalize(), 0.35).normalize());
        group.add(th);
        thorns.push(th);
      }
    }
    if (depth > 0) {
      const dir = d.clone().normalize();
      for (let k = 0; k < 2; k++) {
        const ang = seed * 1.7 + k * Math.PI;
        const nd = dir.clone().add(new THREE.Vector3(Math.cos(ang) * 0.75, 0.15, Math.sin(ang) * 0.75)).normalize();
        add(b, b.clone().addScaledVector(nd, len * 0.72), r * 0.62, depth - 1, seed + k * 2.3 + 1);
      }
    } else {
      // a leaf tuft at the tip
      const lf = mesh(new THREE.SphereGeometry(0.12, 10, 8), seed % 2 > 1 ? leafM : leaf2M);
      lf.scale.set(1.3, 0.55, 1.1);
      lf.position.copy(b);
      group.add(lf);
      leaves.push(lf);
    }
  };
  add(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.55, 0), 0.05, 2, 0.4);
  add(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.25, 0.42, 0.18), 0.035, 1, 2.2);
  const sh = blob(0.9, 0.8, 0.22);
  sh.position.y = 0.02;
  group.add(sh);
  group.position.set(BUSH.x, groundY(BUSH.x, BUSH.z), BUSH.z);
  group.visible = false;
  return { group, branches, thorns, leaves };
}

export const POOL = { x: -3.05, z: -1.5, r: 1.2 };
function buildPool() {
  const group = new THREE.Group();
  const mudM = toon(COL.mud), waterM = toon(COL.water, { polygonOffset: true }), reedM = toon(COL.reed);
  const rim = mesh(new THREE.CylinderGeometry(POOL.r + 0.25, POOL.r + 0.45, 0.12, 40), mudM);
  rim.scale.set(1, 1, 0.7);
  rim.position.y = 0.03;
  const water = mesh(new THREE.CircleGeometry(POOL.r, 40), waterM);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(1, 0.7, 1);
  water.position.y = 0.1;
  // two light ripples on the water
  const ripM = toon(COL.water2, { flat: true, polygonOffset: true });
  const ripples = [0.5, 0.95].map((r) => {
    const m = mesh(new THREE.RingGeometry(r, r + 0.06, 32), ripM, { ink: false });
    m.rotation.x = -Math.PI / 2;
    m.scale.set(1, 0.7, 1);
    m.position.y = 0.11;
    group.add(m);
    return m;
  });
  group.add(rim, water);
  const reeds = [];
  [[1.5, -0.6], [1.7, -0.3], [1.3, -0.85], [-1.6, -0.5], [-1.8, -0.2]].forEach(([x, z], i) => {
    const m = mesh(new THREE.ConeGeometry(0.04, 0.9 + 0.3 * (i % 2), 5), reedM);
    m.position.set(x, 0.45, z);
    m.rotation.z = (i % 2 ? 0.12 : -0.1);
    group.add(m);
    reeds.push(m);
  });
  group.position.set(POOL.x, groundY(POOL.x, POOL.z), POOL.z);
  group.visible = false;
  return { group, water, ripples, reeds };
}
