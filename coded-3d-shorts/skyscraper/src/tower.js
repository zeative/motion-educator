// The tower: 100 floors of 4 m on a 48 m square, and everything the script puts in it.
// Two skins: the plain square one (built as 20 stacked chunks, so it can be stacked up in the hook) and the
// notched one (thin wall panels, so its front can open like a cut-away model and show the floors inside).
// Every material here bends with the tower (see uBend in core.js). Tower coordinates: base centre at the origin.
import * as THREE from "three";
import { toon, mesh, INK_LAYER } from "./core.js";
import { canvasTex, worldUV, merge, paint, boxMM } from "./world.js";

export const TW = { hw: 24, s1: 21, s2: 18, h: 400, floor: 4 };
export const CUT_Y = 340;                       // the front opens in two parts: below and above this height
export const ATRIUM = [352, 368];               // the damper's room, four floors tall
export const BALL = { x: 0, y: 358.6, z: 4, r: 2.75 };
export const DESK_FLOORS = [372, 380, 388];
export const TAP_FLOOR = 396;
export const ROD = { base: 418.3, tip: 451 };
export const RISER = { x: -19.5, z: 15 };   // near the front, so the cut-away shows it
export const TANK_Y = [100, 200, 300];
export const ROOF_TANK = { x: -20, y: 400.6, z: 17 };
export const CROWN = [[14, 400, 410], [8, 410, 418]];

export const TCOL = {
  glass: "#78b3d6", band: "#e8eef2", mullion: "#5b92b5", inside: 0xf6eddc, slab: 0xaebdc9, core: 0xe2cfae,
  crown: 0xe9eef2, ball: 0xf2c14e, cable: 0x3a3d44, barrel: 0x5c6370, rod: 0xc9ced6, hot: 0xff7a2f, clamp: 0xe63946,
  desk: 0xd9b07a, screen: 0x30343b, skin: 0xf2c2a0, sick: 0xa9d46f, hair: 0x3b2a20, steel: 0x9aa3ad,
  water: 0x3aa7e0, tank: 0xf7f7f2, pump: 0xe76f51, pipe: 0x4d5560, cable2: 0x6c737c, glow: 0xfff07a, sink: 0xe9eef2,
};

const tmat = (color, o = {}) => toon(color, { ...o, bend: true });

function facadeTex() {
  return canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = TCOL.glass; g.fillRect(0, 0, w, h);
    g.fillStyle = TCOL.band; g.fillRect(0, h - 15, w, 15);         // the floor's edge (bottom of the tile)
    g.fillStyle = TCOL.mullion; g.fillRect(0, 0, 4, h - 15); g.fillRect(64, 0, 3, h - 15);
  }, true);
}

// A wall panel on the outline edge P -> Q, its outer face pointing along n. Outer faces and edges get the facade,
// the inner face the interior colour.
const T = 0.5;
function panel(P, Q, n, y0, y1, facadeM, insideM) {
  let x0, x1, z0, z1;
  if (n[1] !== 0) { x0 = Math.min(P[0], Q[0]); x1 = Math.max(P[0], Q[0]); z0 = n[1] > 0 ? P[1] - T : P[1]; z1 = n[1] > 0 ? P[1] : P[1] + T; }
  else { z0 = Math.min(P[1], Q[1]); z1 = Math.max(P[1], Q[1]); x0 = n[0] > 0 ? P[0] - T : P[0]; x1 = n[0] > 0 ? P[0] : P[0] + T; }
  const g = worldUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  // BoxGeometry groups: +x, -x, +y, -y, +z, -z
  const inner = n[0] > 0 ? 1 : n[0] < 0 ? 0 : n[1] > 0 ? 5 : 4;
  const mats = [0, 1, 2, 3, 4, 5].map((i) => (i === inner ? insideM : facadeM));
  const m = new THREE.Mesh(g, mats);
  m.layers.enable(INK_LAYER);
  m.frustumCulled = false;
  return m;
}

// The notched outline, going round.
const OUTLINE = [[-18, 24], [18, 24], [18, 21], [21, 21], [21, 18], [24, 18], [24, -18], [21, -18], [21, -21], [18, -21], [18, -24],
  [-18, -24], [-18, -21], [-21, -21], [-21, -18], [-24, -18], [-24, 18], [-21, 18], [-21, 21], [-18, 21]];
function inside(x, z) {
  // inside the union of the three boxes that make the notched plan
  return (Math.abs(x) < 24 && Math.abs(z) < 18) || (Math.abs(x) < 21 && Math.abs(z) < 21) || (Math.abs(x) < 18 && Math.abs(z) < 24);
}
function outward(P, Q) {
  const mx = (P[0] + Q[0]) / 2, mz = (P[1] + Q[1]) / 2;
  const cands = P[0] === Q[0] ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
  return cands.find(([nx, nz]) => !inside(mx + nx * 0.2, mz + nz * 0.2));
}
// the three overlapping boxes of the plan, grown by d
const PLAN = (d) => [[24 + d, 18 + d], [21 + d, 21 + d], [18 + d, 24 + d]];

// A seated person facing +x, or a standing one.
function personGeos(x, y, z, shirt, standing = false) {
  const body = new THREE.CapsuleGeometry(0.33, standing ? 0.8 : 0.5, 4, 10);
  body.translate(x, y + (standing ? 1.0 : 0.95), z);
  const legs = new THREE.CapsuleGeometry(0.16, standing ? 0.7 : 0.55, 3, 8);
  if (!standing) { legs.rotateZ(Math.PI / 2); legs.translate(x + 0.45, y + 0.55, z); }
  else legs.translate(x, y + 0.42, z);
  const head = new THREE.SphereGeometry(0.29, 14, 10);
  head.translate(x + 0.04, y + (standing ? 1.9 : 1.62), z);
  const hair = new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  hair.rotateZ(0.5);
  hair.translate(x - 0.03, y + (standing ? 1.93 : 1.65), z);
  return { body: paint(body, shirt), legs: paint(legs, 0x3b4254), head, hair };
}

export function buildTower(scene) {
  const R = {};
  const group = new THREE.Group();
  scene.add(group);
  R.group = group;
  const facadeM = tmat(0xffffff, { map: facadeTex() });
  const insideM = tmat(TCOL.inside);
  R.facadeM = facadeM;

  // ---- the square tower: 20 chunks of 5 floors ----
  R.chunks = [];
  for (let k = 0; k < 20; k++) {
    const g = worldUV(new THREE.BoxGeometry(48, 20, 48));
    // the chunk grows from its own bottom when it pops in
    g.translate(0, 10, 0);
    worldUVOffset(g, k * 20);
    const m = mesh(g, facadeM);
    m.position.y = k * 20;
    group.add(m);
    R.chunks.push(m);
  }
  R.roofSquare = mesh(new THREE.BoxGeometry(48.6, 1.2, 48.6).translate(0, 400.6, 0), tmat(TCOL.crown));
  group.add(R.roofSquare);

  // ---- the notched tower: wall panels; the front ones in two parts so the front can open ----
  R.notched = new THREE.Group();
  group.add(R.notched);
  R.frontLow = [];
  R.frontHigh = [];
  for (let i = 0; i < OUTLINE.length; i++) {
    const P = OUTLINE[i], Q = OUTLINE[(i + 1) % OUTLINE.length];
    const n = outward(P, Q);
    const front = P[1] >= 18 && Q[1] >= 18;
    if (front) {
      const lo = panel(P, Q, n, 0, CUT_Y, facadeM, insideM);
      const hi = panel(P, Q, n, CUT_Y, 400, facadeM, insideM);
      R.notched.add(lo, hi);
      R.frontLow.push(lo);
      R.frontHigh.push(hi);
    } else R.notched.add(panel(P, Q, n, 0, 400, facadeM, insideM));
  }
  R.roofNotched = mesh(merge(PLAN(0.3).map(([a, b]) => new THREE.BoxGeometry(a * 2, 1.2, b * 2).translate(0, 400.6, 0))), tmat(TCOL.crown));
  R.notched.add(R.roofNotched);

  // floors (one slab per floor, none inside the damper room), the lift core at the back
  {
    const geos = [];
    for (let k = 1; k < 100; k++) {
      const y = k * 4;
      if (y > ATRIUM[0] && y < ATRIUM[1]) continue;
      for (const [a, b] of PLAN(-0.5)) geos.push(new THREE.BoxGeometry(a * 2, 0.6, b * 2).translate(0, y - 0.3, 0));
    }
    R.slabs = mesh(merge(geos), tmat(TCOL.slab));
    R.notched.add(R.slabs);
    R.core = mesh(new THREE.BoxGeometry(16, 399, 9).translate(0, 199.5, -18), tmat(TCOL.core));
    R.notched.add(R.core);
  }

  // offices at the top: desks, screens and people (one mesh each; the heads turn green together)
  {
    const bodies = [], heads = [], hairs = [], desks = [], screens = [];
    const shirts = [0x4c79c9, 0xe76f51, 0x2a9d8f, 0xf4a261, 0x8e7cc3];
    let s = 0;
    for (const y of DESK_FLOORS) {
      for (const x of [-12, -5, 2, 9, 16]) {
        const p = personGeos(x, y, 14, shirts[s++ % shirts.length]);
        bodies.push(p.body, p.legs); heads.push(p.head); hairs.push(p.hair);
        desks.push(new THREE.BoxGeometry(1.0, 0.78, 1.6).translate(x + 1.15, y + 0.39, 14));
        screens.push(new THREE.BoxGeometry(0.1, 0.55, 0.85).translate(x + 1.45, y + 1.08, 14));
      }
    }
    // two visitors in the damper room, for scale
    for (const [x, z, c] of [[-9, 13, 0xe76f51], [9.5, 12, 0x2a9d8f]]) {
      const p = personGeos(x, ATRIUM[0], z, c, true);
      bodies.push(p.body, p.legs); heads.push(p.head); hairs.push(p.hair);
    }
    R.bodies = mesh(merge(bodies), tmat(0xffffff, { vertexColors: true }));
    R.headM = tmat(TCOL.skin);
    R.heads = mesh(merge(heads), R.headM);
    R.hairs = mesh(merge(hairs), tmat(TCOL.hair));
    R.desks = mesh(merge(desks), tmat(TCOL.desk));
    R.screens = mesh(merge(screens), tmat(TCOL.screen));
    R.notched.add(R.bodies, R.heads, R.hairs, R.desks, R.screens);
  }
  // the person at the tap on the top floor, and the sink
  {
    const x = -8, y = TAP_FLOOR, z = 14;
    const p = personGeos(x, y, z, 0x8e7cc3, true);
    R.tapPerson = new THREE.Group();
    R.tapPerson.add(mesh(merge([p.body, p.legs]), tmat(0xffffff, { vertexColors: true })));
    R.tapHeadM = tmat(TCOL.skin);
    R.tapPerson.add(mesh(p.head, R.tapHeadM), mesh(p.hair, tmat(TCOL.hair)));
    R.notched.add(R.tapPerson);
    R.sink = mesh(new THREE.BoxGeometry(1.2, 0.95, 1.4).translate(x + 1.35, y + 0.475, z), tmat(TCOL.sink));
    const spout = new THREE.CylinderGeometry(0.09, 0.09, 0.7, 10).translate(0, 0.35, 0);
    const arm = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10).rotateZ(Math.PI / 2).translate(-0.25, 0.7, 0);
    R.tap = mesh(merge([spout, arm]), tmat(TCOL.steel));
    R.tap.position.set(x + 1.9, y + 0.95, z);
    R.stream = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8).translate(0, -0.5, 0), tmat(TCOL.water));
    R.stream.position.set(x + 1.42, y + 1.62, z);
    R.drop = mesh(new THREE.SphereGeometry(0.11, 10, 8), tmat(TCOL.water));
    R.notched.add(R.sink, R.tap, R.stream, R.drop);
    R.tapAt = [x + 1.42, y + 1.62, z];
    R.tapHead = [x + 0.04, y + 1.9, z];
  }

  // ---- the damper (3): a gold ball on cables, shock absorbers underneath, a round floor ----
  {
    R.damper = new THREE.Group();
    R.notched.add(R.damper);
    R.platform = mesh(new THREE.CylinderGeometry(6.4, 6.4, 0.5, 40).translate(BALL.x, ATRIUM[0] + 0.25, BALL.z), tmat(0xb9b2a5));
    R.damper.add(R.platform);
    R.ball = mesh(new THREE.SphereGeometry(BALL.r, 36, 24), tmat(TCOL.ball));
    R.damper.add(R.ball);
    const cableM = tmat(TCOL.cable);
    R.cables = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const m = mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 8).translate(0, 0.5, 0), cableM);
      m.userData = { top: [BALL.x + Math.cos(a) * 3.2, ATRIUM[1] - 0.6, BALL.z + Math.sin(a) * 3.2], ang: a };
      R.damper.add(m);
      R.cables.push(m);
    }
    R.cableBeam = mesh(new THREE.BoxGeometry(10, 0.8, 10).translate(BALL.x, ATRIUM[1] - 0.9, BALL.z), tmat(0x8a8f98));
    R.damper.add(R.cableBeam);
    R.barrelM = tmat(TCOL.barrel);
    const rodM = tmat(TCOL.rod);
    R.pistons = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const barrel = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 12).translate(0, 0.5, 0), R.barrelM);
      const rod = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 8).translate(0, 0.5, 0), rodM);
      const foot = mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), tmat(0x6c737c));
      foot.position.set(BALL.x + Math.cos(a) * 5.4, ATRIUM[0] + 0.75, BALL.z + Math.sin(a) * 5.4);
      R.damper.add(barrel, rod, foot);
      R.pistons.push({ barrel, rod, a, foot: [BALL.x + Math.cos(a) * 5.4, ATRIUM[0] + 0.9, BALL.z + Math.sin(a) * 5.4] });
    }
    // the clamps of the twist: four red brackets that grab the ball
    const clampM = tmat(TCOL.clamp);
    R.clamps = [];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const g = merge([
        new THREE.BoxGeometry(0.8, 6.2, 0.8).translate(4.4, 3.1, 0),
        new THREE.BoxGeometry(2.2, 0.8, 1.6).translate(3.5, 6.0, 0),
        new THREE.BoxGeometry(1.6, 1.6, 2.2).translate(2.85, 6.0, 0),
      ]);
      const m = mesh(g, clampM);
      m.rotation.y = -a;
      m.position.set(BALL.x, ATRIUM[0] + 0.5, BALL.z);
      m.visible = false;
      R.damper.add(m);
      R.clamps.push(m);
    }
  }

  // ---- the crown, the lightning rod (4) and its path down the corner ----
  {
    const crownM = tmat(TCOL.crown);
    R.crown = [];
    for (const [hw, y0, y1] of CROWN) {
      const m = mesh(new THREE.BoxGeometry(hw * 2, y1 - y0, hw * 2).translate(0, (y0 + y1) / 2, 0), crownM);
      group.add(m);
      R.crown.push(m);
    }
    R.rod = new THREE.Group();
    const steel = tmat(TCOL.steel);
    R.rod.add(mesh(new THREE.CylinderGeometry(0.35, 0.55, ROD.tip - ROD.base, 12).translate(0, (ROD.base + ROD.tip) / 2, 0), steel));
    R.rod.add(mesh(new THREE.ConeGeometry(1.8, 3, 16).translate(0, ROD.base + 1.5, 0), steel));
    R.rod.add(mesh(new THREE.SphereGeometry(0.75, 14, 10).translate(0, ROD.tip, 0), steel));
    group.add(R.rod);
    const pts = [[0, ROD.base, 0], [8.3, ROD.base, 8.3], [8.3, 410.3, 8.3], [14.3, 410.3, 14.3], [14.3, 400.6, 14.3], [24.3, 400.6, 18.3], [24.3, 0.6, 18.3]];
    R.pathPts = [[0, ROD.tip, 0], ...pts];
    const path = polyPath(pts);
    R.cable = mesh(new THREE.TubeGeometry(path, 200, 0.32, 8, false), tmat(TCOL.cable2));
    group.add(R.cable);
    R.glowPath = polyPath(R.pathPts);
    R.glowSegs = 260;
    R.glow = mesh(new THREE.TubeGeometry(R.glowPath, R.glowSegs, 0.75, 8, false), tmat(TCOL.glow, { flat: true }));
    group.add(R.glow);
  }

  // ---- water (5): the riser, tanks every 25 floors and on the roof, pumps, and the water in them ----
  {
    const pipeM = tmat(TCOL.pipe), waterM = tmat(TCOL.water), tankM = tmat(TCOL.tank), pumpM = tmat(TCOL.pump);
    R.riser = mesh(new THREE.CylinderGeometry(1.0, 1.0, 401, 14).translate(RISER.x, 200.5, RISER.z), pipeM);
    R.notched.add(R.riser);
    R.fill = [0, 1, 2, 3].map((k) => {
      const m = mesh(new THREE.CylinderGeometry(1.35, 1.35, 1, 14).translate(0, 0.5, 0), waterM);
      m.position.set(RISER.x, k * 100 + 0.3, RISER.z);
      m.visible = false;
      R.notched.add(m);
      return m;
    });
    R.tanks = [];
    R.tankFill = [];
    const tankAt = [...TANK_Y.map((y) => [-13, y, RISER.z, 3.2, 3.0]), [ROOF_TANK.x + 2.5, ROOF_TANK.y, ROOF_TANK.z, 3.0, 4.6]];
    tankAt.forEach(([x, y, z, r, h], i) => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(r, r, h, 28).translate(0, h / 2, 0), tankM));
      g.add(mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.5, 12).translate(0, h + 0.25, 0), pipeM));
      // a pipe across from the riser (the roof tank sits right on top of the riser and needs none)
      if (Math.abs(x - RISER.x) > r + 0.5) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, Math.abs(x - RISER.x) - r + 0.4, 10).rotateZ(Math.PI / 2)
        .translate(-(r + (Math.abs(x - RISER.x) - r) / 2), h - 0.7, 0), pipeM));
      const pump = mesh(new THREE.BoxGeometry(1.8, 1.4, 1.6).translate(r + 1.5, 0.7, 0), pumpM);
      g.add(pump);
      g.position.set(x, y, z);
      g.userData.base = [x, y, z];
      g.visible = false;
      R.notched.add(g);
      R.tanks.push(g);
      const f = mesh(new THREE.CylinderGeometry(r + 0.08, r + 0.08, 1, 28).translate(0, 0.5, 0), waterM);
      f.position.set(x, y + 0.02, z);
      f.userData.h = h - 0.1;
      f.visible = false;
      R.notched.add(f);
      R.tankFill.push(f);
    });
    R.groundPump = mesh(new THREE.BoxGeometry(2.6, 1.8, 2.2).translate(RISER.x + 3.2, 1.25, RISER.z), pumpM);
    R.notched.add(R.groundPump);
  }

  // a few desks on the floors further down, so the cut-away is not empty
  {
    const geos = [], r = rnd(21);
    for (let k = 2; k < 84; k += 1) {
      if (r() < 0.55) continue;
      const y = k * 4, x = -6 + r() * 26;
      if (TANK_Y.some((ty) => Math.abs(ty - y) < 3)) continue;
      geos.push(new THREE.BoxGeometry(1.0, 0.78, 1.6).translate(x, y + 0.39, 15));
      if (r() < 0.6) geos.push(new THREE.BoxGeometry(2.2, 1.0, 1.0).translate(x + 6 + r() * 4, y + 0.5, 8 + r() * 6));
    }
    R.clutter = mesh(merge(geos), tmat(TCOL.desk));
    R.notched.add(R.clutter);
  }

  // ---- glass: two streaks on the front and on the right side ----
  {
    const sm = tmat(0xffffff, { opacity: 0.4, flat: true, depthWrite: false, polygonOffset: true });
    R.streaksFront = [[-6, 200, 2.6], [4, 205, 1.5]].map(([x, y, w]) => {
      const m = mesh(new THREE.PlaneGeometry(w, 70), sm, { ink: false });
      m.position.set(x, y, 24.08);
      m.rotation.z = -0.42;
      m.renderOrder = 3;
      group.add(m);
      return m;
    });
    R.streaksSide = [[-4, 260, 2.6], [5, 265, 1.5]].map(([z, y, w]) => {
      const m = mesh(new THREE.PlaneGeometry(w, 70), sm, { ink: false });
      m.position.set(24.08, y, z);
      m.rotation.set(0, Math.PI / 2, -0.42);
      m.renderOrder = 3;
      group.add(m);
      return m;
    });
  }
  return R;
}

// worldUV after the chunk has been moved to its height (so the floors line up across chunks)
function worldUVOffset(g, dy) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < 0.5) uv.setY(i, (p.getY(i) + dy) / 4);
  uv.needsUpdate = true;
}

export function polyPath(pts) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i])));
  return path;
}

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
