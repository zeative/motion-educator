// The five sets of the film. Only one is shown at a time (the shot says which), so each lives at the origin.
//   spring  : life size, the hilltop spring where "you" level the ground with the chorobates
//   map     : a drawn map of the 50 km route, spring at the far end, Nîmes at the near end
//   profile : the route seen from the side, cut open (heights not to scale): tunnels, the bridge, the fall
//   bridge  : life size, the Gardon valley, the Pont du Gard built tier by tier, the channel on the hillside
//   city    : life size, the end of the channel in Nîmes and the castellum with its ten pipes
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";
import {
  COL, terrain, trees, person, treadCrane, chorobates, house, archShape, archWall, channel, smoothPath,
  boxMM, boxGeo, merge, paint, rng, lerp, clamp, sstep, ashlarTex, beam, jugGeo, segBox,
} from "./world.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Monotone cubic through knots [[x, y], ...]: a smooth line that never overshoots.
export function spline(knots) {
  const n = knots.length, xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const hh = xs[i + 1] - xs[i], t = (x - xs[i]) / hh, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hh * m[i + 1];
  };
}

const grassCol = (x, y, z, c, extra = 0) => {
  const n = 0.5 + 0.5 * Math.sin(x * 0.13 + z * 0.07) * Math.sin(z * 0.11 - x * 0.05);
  c.setHex(COL.grass).lerp(new THREE.Color(COL.grass2), n * 0.6).lerp(new THREE.Color(COL.dry), clamp(extra));
};

function rocks(list, hex = COL.limeLight) {
  const geos = list.map(([x, y, z, s], i) => {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1.3, 0.7, 1.0).rotateY(i * 1.7);
    return g.translate(x, y + s * 0.3, z);
  });
  return mesh(merge(geos), toon(hex));
}

// =====================================================================================================
// SPRING: a hilltop with the spring's pool, "you", two surveyors, the chorobates and a measuring staff
// =====================================================================================================
export function buildSpring() {
  const S = { group: new THREE.Group() };
  const g = S.group;
  // gentle bumps, flat where the work happens and round the pool
  const h = (x, z) => {
    const flat = Math.max(sstep(5, 2, Math.max(x - 20, -9 - x, Math.abs(z) - 5)), sstep(6, 4, Math.hypot(x + 10, z + 7)));
    // and the ground falls gently away to the east, where the staff shows how much
    return 0.45 * Math.sin(x * 0.16 + 1) * Math.cos(z * 0.2) * (1 - flat) - 0.06 * Math.max(0, x - 8);
  };
  S.h = h;
  const T = terrain({ x0: -26, x1: 26, z0: -18, z1: 18, nx: 52, nz: 36, h, y0: -6, sv: 5,
    color: (x, y, z, c) => grassCol(x, y, z, c, 0.25 + 0.3 * Math.sin(x * 0.3) * Math.sin(z * 0.4)) });
  g.add(T.top, T.skirt, T.bottom);
  // the spring: a pool in a ring of stones
  S.pool = V(-10, 0, -7);
  const pool = mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.3, 36).translate(S.pool.x, 0.02, S.pool.z), toon(COL.water));
  const rim = mesh(new THREE.TorusGeometry(3.55, 0.34, 6, 30).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(S.pool.x, 0.1, S.pool.z), toon(COL.limeLight));
  g.add(pool, rim);
  g.add(rocks([[-15, 0, -3, 0.7], [-6, 0, -10, 0.5], [12, 0, 8, 0.6], [18, 0, -7, 0.8], [-20, 0, 9, 0.5], [7, 0, -12, 0.4]]));
  g.add(trees([
    { x: -16, y: 0, z: -12, kind: "cypress", s: 1.0 }, { x: -13, y: 0, z: -14, kind: "cypress", s: 1.2 },
    { x: -4, y: 0, z: -14, kind: "cypress", s: 0.95 }, { x: 15, y: 0, z: -13, kind: "cypress", s: 1.1 },
    { x: 21, y: 0, z: -10, kind: "olive", s: 1.1 }, { x: -21, y: 0, z: 3, kind: "olive", s: 1.0 },
    { x: 20, y: 0, z: 10, kind: "olive", s: 0.9 }, { x: 4, y: 0, z: -15, kind: "pine", s: 0.9 },
    { x: -22, y: 0, z: -9, kind: "pine", s: 0.8 },
  ], 3));
  // you, in red, with a scroll
  S.you = person({ tunic: COL.you, cape: true });
  S.you.group.position.set(-4.2, h(-4.2, 3.2), 3.2);
  S.you.group.rotation.y = 0.35;
  const scroll = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8).rotateZ(Math.PI / 2).translate(0, -0.5, 0.08), toon(0xf1e3c2));
  S.you.armR.add(scroll);
  S.you.armR.rotation.x = -0.5;
  g.add(S.you.group);
  // the chorobates
  S.cho = chorobates();
  S.cho.group.position.set(3.5, 0, -0.6);
  g.add(S.cho.group);
  S.wedge = mesh(new THREE.BoxGeometry(0.4, 0.12, 0.5).translate(3.5 + 2.65, 0.06, -0.6), toon(COL.woodDark));
  g.add(S.wedge);
  // two surveyors: one at the bench, one with the staff out at the edge
  S.sur1 = person({ tunic: COL.tunic1 });
  S.sur1.group.position.set(7.4, 0, 0.6);
  S.sur1.group.rotation.y = -1.2;
  g.add(S.sur1.group);
  S.sur2 = person({ tunic: COL.tunic4 });
  S.sur2.group.position.set(17.6, h(17.6, -2.4), -2.4);
  S.sur2.group.rotation.y = -1.9;
  g.add(S.sur2.group);
  // the staff: red and cream bands every 20 cm
  const bands = [];
  for (let i = 0; i < 16; i++) bands.push(paint(new THREE.BoxGeometry(0.1, 0.2, 0.1).translate(0, 0.1 + i * 0.2, 0), i % 2 ? 0xf0e4c8 : 0xa33b24));
  S.staff = mesh(merge(bands), toon(0xffffff, { vertexColors: true }));
  S.staff.position.set(17.1, h(17.1, -2.0), -2.0);
  g.add(S.staff);
  S.staffTop = V(17.1, h(17.1, -2.0) + 3.2, -2.0);
  return S;
}

// =====================================================================================================
// MAP: 50 km of route on a drawn block. The spring is far (-z), Nîmes near (+z), the Gardon crosses between.
// =====================================================================================================
export function buildMap() {
  const M = { group: new THREE.Group() };
  const g = M.group;
  const zv = (x) => 82 + 24 * Math.sin(x / 70);
  const hills = [[-120, -150, 95, 48], [-120, 215, 82, 40], [40, -215, 55, 22], [150, 340, 58, 18], [-205, 40, 70, 26], [10, 130, 50, 16]];
  M.SP = V(-185, 0, -395);           // the spring
  M.CITY = V(-80, 0, 395);           // Nîmes
  const land = (x, z) => {
    let y = 40 + 6 * (-z / 460);
    for (const [hx, hz, r, a] of hills) y += a * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r));
    y += 1.3 * Math.sin(x * 0.07 + z * 0.03) + 0.9 * Math.sin(z * 0.11 - x * 0.05);
    return y;
  };
  const hN = land(M.CITY.x, M.CITY.z), hS = land(M.SP.x, M.SP.z);
  const h = (x, z) => {
    let y = land(x, z);
    const dz = z - zv(x);
    const v = clamp(1.3 * Math.exp(-((dz / 27) ** 2)));
    y = lerp(y, 11, v);
    const dN = Math.hypot(x - M.CITY.x, z - M.CITY.z);
    y = lerp(y, hN, sstep(52, 34, dN));
    const dS = Math.hypot(x - M.SP.x, z - M.SP.z);
    y = lerp(y, hS, sstep(26, 14, dS));
    return y;
  };
  M.h = h;
  M.zv = zv;
  M.SP.y = hS; M.CITY.y = hN;
  const T = terrain({ x0: -260, x1: 260, z0: -460, z1: 460, nx: 130, nz: 230, h, y0: -24, sv: 26, contourStep: 7, contourSu: 40,
    color: (x, y, z, c) => {
      grassCol(x, y, z, c, sstep(46, 80, y) * 0.9);
      if (y > 62) c.lerp(new THREE.Color(COL.rockTop), sstep(62, 86, y) * 0.8);
    } });
  g.add(T.top, T.skirt, T.bottom);
  // the Gardon: a ribbon of water along the valley floor
  {
    const pts = [];
    for (let x = -260; x <= 260; x += 4) pts.push(V(x, 12.4, zv(x)));
    const geos = [];
    for (let i = 0; i < pts.length - 1; i++) geos.push(segBox(pts[i], pts[i + 1], null, 1.2, 15, 0));
    g.add(mesh(merge(geos), toon(COL.water), { ink: false }));
  }
  // the route: through the control points, then curving back and forth along the slopes
  const ctrl = [[-185, -395], [-60, -428], [80, -380], [170, -270], [190, -140], [164, -24], [186, 58], [190, 110], [206, 176], [166, 258], [76, 292], [8, 342], [-80, 395]]
    .map(([x, z]) => V(x, 0, z));
  const base = smoothPath(ctrl, 2);
  const L = base.length;
  // where it crosses the valley
  let iMid = 0, best = 1e9;
  base.forEach((p, i) => { const d = Math.abs(p.z - zv(p.x)); if (d < best && p.z > 0) { best = d; iMid = i; } });
  const pts = base.map((p, i) => {
    const t = i / (L - 1);
    const prev = base[Math.max(0, i - 1)], next = base[Math.min(L - 1, i + 1)];
    const tx = next.x - prev.x, tz = next.z - prev.z, tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    const s = i * 2;
    const amp = 26 * sstep(0, 0.06, t) * sstep(1, 0.93, t) * (1 - Math.exp(-((((i - iMid) * 2) / 50) ** 2))) * (0.7 + 0.3 * Math.sin(s / 170));
    const off = amp * Math.sin((2 * Math.PI * s) / 62);
    return V(p.x + nx * off, 0, p.z + nz * off);
  });
  // heights: on the land (smoothed), and level across the valley on the bridge
  let ys = pts.map((p) => h(p.x, p.z) + 0.8);
  const inValley = pts.map((p) => Math.abs(p.z - zv(p.x)) < 34);
  let i0 = iMid, i1 = iMid;
  while (i0 > 0 && inValley[i0 - 1]) i0--;
  while (i1 < L - 1 && inValley[i1 + 1]) i1++;
  const sm = ys.map((_, i) => { let a = 0, n = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j >= 0 && j < L) { a += ys[j]; n++; } } return a / n; });
  ys = sm.map((y, i) => Math.max(y, h(pts[i].x, pts[i].z) + 0.6));
  const yA = ys[i0 - 1], yB = ys[i1 + 1];
  for (let i = i0; i <= i1; i++) ys[i] = lerp(yA, yB, (i - i0) / (i1 - i0));
  pts.forEach((p, i) => (p.y = ys[i]));
  M.route = pts;
  M.bridgeI = [i0, i1];
  M.ch = channel(pts, { inner: 2.0, wall: 1.0, floor: 0.8, height: 2.2, waterDepth: 1.3, stoneMat: toon(COL.limeLight) });
  g.add(M.ch.stone, M.ch.water);
  // the little bridge over the Gardon
  {
    const a = pts[i0 - 1], b = pts[i1 + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z) + 6;
    const deck = (yA + yB) / 2 - 0.8;
    const bg = new THREE.Group();
    const floor = 9;
    const arches = [];
    const n1 = 3, n2 = 6, n3 = 13;
    for (let k = 0; k < n1; k++) arches.push({ cx: -len / 2 + (k + 0.5) * (len * 0.62) / n1 + len * 0.19, r: (len * 0.62) / n1 / 2 - 1.2, ys: floor + 3 });
    const w1 = archWall(archShape(-len * 0.31, len * 0.31, floor + (deck - floor) * 0.45, arches, floor - 1), 5, 6);
    const arches2 = [];
    for (let k = 0; k < n2; k++) arches2.push({ cx: -len * 0.42 + (k + 0.5) * (len * 0.84) / n2, r: (len * 0.84) / n2 / 2 - 0.9, ys: floor + (deck - floor) * 0.5 });
    const w2 = archWall(archShape(-len * 0.42, len * 0.42, floor + (deck - floor) * 0.86, arches2, floor + (deck - floor) * 0.45), 3.6, 6);
    const arches3 = [];
    for (let k = 0; k < n3; k++) arches3.push({ cx: -len / 2 + (k + 0.5) * len / n3, r: len / n3 / 2 - 0.5, ys: floor + (deck - floor) * 0.88 });
    const w3 = archWall(archShape(-len / 2, len / 2, deck, arches3, floor + (deck - floor) * 0.86), 2.6, 6);
    bg.add(mesh(merge([w1, w2, w3]), toon(COL.limeLight)));
    bg.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    bg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    g.add(bg);
    M.miniBridge = bg;
  }
  // the spring: a pool at the start
  g.add(mesh(new THREE.CylinderGeometry(9, 9, 0.8, 30).translate(M.SP.x, hS + 0.1, M.SP.z), toon(COL.water)));
  g.add(mesh(new THREE.TorusGeometry(9.6, 1.0, 6, 30).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(M.SP.x, hS + 0.4, M.SP.z), toon(COL.limeLight)));
  // Nîmes: a ring of wall and a crowd of roofs
  {
    const walls = [], roofs = [];
    const r = rng(21);
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 30;
      const x = M.CITY.x + Math.cos(a) * d, z = M.CITY.z + Math.sin(a) * d;
      const w = 4 + r() * 3, dd = 4 + r() * 3;
      house(walls, roofs, x, hN, z, w, dd, 3 + r() * 2.5, r() * 0.6, [COL.wall1, COL.wall2, COL.wall3][i % 3], i % 4 ? COL.terra : COL.roof2);
    }
    g.add(mesh(merge(walls), toon(0xffffff, { vertexColors: true })), mesh(merge(roofs), toon(0xffffff, { vertexColors: true })));
    g.add(mesh(new THREE.TorusGeometry(38, 1.5, 6, 64).rotateX(Math.PI / 2).scale(1, 2.2, 1).translate(M.CITY.x, hN + 1.6, M.CITY.z), toon(COL.lime)));
  }
  // trees, kept off the route, the river, the town and the spring
  {
    const r = rng(8), list = [];
    let tries = 0;
    while (list.length < 230 && tries++ < 6000) {
      const x = -250 + r() * 500, z = -450 + r() * 900;
      if (Math.abs(z - zv(x)) < 22) continue;
      if (Math.hypot(x - M.CITY.x, z - M.CITY.z) < 50 || Math.hypot(x - M.SP.x, z - M.SP.z) < 20) continue;
      let near = false;
      for (let i = 0; i < L; i += 3) if (Math.abs(pts[i].x - x) < 12 && Math.abs(pts[i].z - z) < 12) { near = true; break; }
      if (near) continue;
      const y = h(x, z);
      list.push({ x, y, z, kind: r() < 0.55 ? "cypress" : r() < 0.7 ? "olive" : "pine", s: 1.5 + r() * 0.6 });
    }
    g.add(trees(list, 9));
  }
  // the drop that tries to climb the hill (s10)
  M.drop = mesh(new THREE.SphereGeometry(4.5, 18, 12), toon(COL.waterLight));
  M.drop.visible = false;
  g.add(M.drop);
  return M;
}

// =====================================================================================================
// PROFILE: the route from the side, its face cut open. Heights are stretched to be seen.
// =====================================================================================================
export function buildProfile() {
  const P = { group: new THREE.Group() };
  const g = P.group;
  const ground = spline([
    [-152, 150], [-128, 150], [-114, 160], [-100, 185], [-86, 210], [-72, 205], [-57, 176], [-43, 160], [-30, 146],
    [-18, 92], [-8, 42], [0, 34], [8, 42], [18, 92], [29, 140], [43, 148], [61, 166], [79, 192], [92, 172],
    [101, 118], [109, 104], [117, 114], [123, 130], [152, 130],
  ]);
  P.ground = ground;
  const h = (x, z) => ground(x) + (z < -2 ? 0.6 * Math.sin(x * 0.3 + z * 0.4) * sstep(-2, -10, z) : 0);
  const T = terrain({ x0: -150, x1: 150, z0: -46, z1: 0, nx: 300, nz: 8, h, y0: -12, sv: 30,
    color: (x, y, z, c) => grassCol(x, y, z, c, sstep(175, 205, y) * 0.8) });
  g.add(T.top, T.skirt, T.bottom);
  // river at the bottom of the valley
  g.add(boxMM(-7, 33, -46, 7, 36.5, 0.6, toon(COL.water), { ink: false }));
  // the channel line: true (almost flat), with a hump (a slope got wrong), and the steep "what if"
  P.SPRING = V(-130, 140, 0);
  P.CAST = V(127, 125, 0);
  const lineY = (x) => lerp(P.SPRING.y, P.CAST.y, (x - P.SPRING.x) / (P.CAST.x - P.SPRING.x));
  const steepY = (x) => P.SPRING.y + (x - P.SPRING.x) * (-45 / 257);
  P.lineY = lineY;
  P.steepY = steepY;
  P.STEEP_END = 108;
  P.cross = P.SPRING.x + (P.SPRING.y - P.CAST.y) / (45 / 257);   // where the steep line passes the city's level
  const facePath = (fy, x0, x1, step = 1.5) => {
    const pts = [];
    for (let x = x0; x <= x1 + 1e-6; x += step) pts.push(V(x, fy(x), 0));
    return pts;
  };
  // a cut-open conduit: floor, back wall and roof of stone, the water seen from the front
  const faceChannel = (pts, stoneHex = COL.limeLight) => {
    const stone = [], water = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      stone.push(segBox(a, b, null, 1.4, 5.6, -0.7, -0.2));
      stone.push(segBox(a, b, null, 4.8, 1.4, 2.4, -2.2));
      stone.push(segBox(a, b, null, 1.2, 5.6, 5.3, -0.2));
      water.push(segBox(a, b, null, 3.2, 3.4, 1.6, 0.6));
    }
    const o = { stone: mesh(merge(stone), toon(stoneHex)), water: mesh(merge(water), toon(COL.water)), segs: pts.length - 1, pts };
    o.reveal = (u) => { const k = Math.round(clamp(u) * o.segs); o.water.geometry.setDrawRange(0, k * 36); o.water.visible = k > 0; };
    g.add(o.stone, o.water);
    return o;
  };
  P.trueCh = faceChannel(facePath(lineY, P.SPRING.x, P.CAST.x));
  const hump = (x) => lineY(x) + 9 * Math.exp(-(((x + 40) / 11) ** 2));
  P.HUMP_X = -40;
  P.humpCh = faceChannel(facePath(hump, P.SPRING.x, P.CAST.x));
  P.steepCh = faceChannel(facePath(steepY, P.SPRING.x, P.STEEP_END), 0xe9dcc0);
  // arches where the channel crosses low ground: the big one over the valley, a small one before the town
  // tiers: [[n arches, ys, r, yb, yt], ...]; each tier is its own wall from its floor (or the ground) to its top
  const arcade = (tiers, thick = 7) => tiers.map(([n, ys, r, yb, yt]) => {
    const fl = (x) => Math.max(ground(x) - 3, yb);
    let xa = 0, xb = 0;
    while (fl(xa - 1) < yt - 2 && xa > -150) xa -= 1;
    while (fl(xb + 1) < yt - 2 && xb < 150) xb += 1;
    return [xa, xb, n, ys, r, yt, fl, thick];
  });
  const arcadeAt = (cx0, list) => list.map(([xa, xb, n, ys, r, yt, fl, thick]) => {
    xa += cx0; xb += cx0;
    const arches = [];
    for (let k = 0; k < n; k++) arches.push({ cx: lerp(xa + 1.5, xb - 1.5, (k + 0.5) / n), r, ys });
    return archWall(archShape(xa, xb, yt, arches, fl, 1), thick, 8);
  });
  const stoneM = toon(COL.limeLight);
  const topT = lineY(0) - 1.4, topS = steepY(0) - 1.4;
  P.trueArc = mesh(merge([
    ...arcadeAt(0, arcade([[1, 46, 6.5, -99, 60], [3, 76, 4.2, 60, 92], [5, 106, 2.8, 92, 118], [9, 124.6, 1.5, 118, topT]])),
    archWall(archShape(94, 117, lineY(105) - 1.4, [100, 105.5, 111].map((cx) => ({ cx, r: 2.0, ys: 117.5 })), (x) => ground(x) - 3, 1), 7, 8),
  ]), stoneM);
  P.steepArc = mesh(merge(arcadeAt(0, arcade([[1, 46, 6.5, -99, 58], [3, 74, 4.0, 58, 90], [7, 106, 2.0, 90, topS]]))), toon(0xe9dcc0));
  g.add(P.trueArc, P.steepArc);
  // the spring's pool on the hill
  g.add(mesh(new THREE.CylinderGeometry(7, 7, 1.2, 26).translate(-136, 150.2, -14), toon(COL.water)));
  // Nîmes on its hill, and the castellum at the channel's end
  {
    const walls = [], roofs = [];
    const r = rng(31);
    for (let i = 0; i < 16; i++) {
      const x = 129 + r() * 18, z = -6 - r() * 34;
      house(walls, roofs, x, 130, z, 5 + r() * 3, 5 + r() * 3, 4 + r() * 3, r() * 0.5, [COL.wall1, COL.wall2, COL.wall3][i % 3], COL.terra);
    }
    g.add(mesh(merge(walls), toon(0xffffff, { vertexColors: true })), mesh(merge(roofs), toon(0xffffff, { vertexColors: true })));
    P.castellum = mesh(new THREE.CylinderGeometry(5, 5, 7, 24, 1, true).translate(P.CAST.x + 3, P.CAST.y + 2.5, 0), toon(COL.lime, { side: THREE.DoubleSide }));
    P.castWater = mesh(new THREE.CylinderGeometry(4.6, 4.6, 3, 24).translate(P.CAST.x + 3, P.CAST.y + 1.2, 0), toon(COL.water));
    g.add(P.castellum, P.castWater);
  }
  // the pool where the steep channel gives up, below the town
  P.lowPool = mesh(new THREE.SphereGeometry(1, 18, 10).scale(9, 2.4, 3).translate(P.STEEP_END + 4, steepY(P.STEEP_END) + 1.5, 1.5), toon(COL.water));
  g.add(P.lowPool);
  g.add(trees([
    { x: -142, y: ground(-142), z: -30, kind: "cypress", s: 2.6 }, { x: -120, y: ground(-120), z: -24, kind: "pine", s: 2.2 },
    { x: -95, y: ground(-95), z: -32, kind: "cypress", s: 2.8 }, { x: -64, y: ground(-64), z: -28, kind: "olive", s: 3 },
    { x: -48, y: ground(-48), z: -22, kind: "cypress", s: 2.4 }, { x: 40, y: ground(40), z: -26, kind: "olive", s: 3 },
    { x: 58, y: ground(58), z: -30, kind: "cypress", s: 2.6 }, { x: 76, y: ground(76), z: -22, kind: "pine", s: 2.4 },
    { x: 86, y: ground(86), z: -34, kind: "cypress", s: 2.8 }, { x: -78, y: ground(-78), z: -40, kind: "cypress", s: 3 },
  ], 4));
  return P;
}

// =====================================================================================================
// BRIDGE: the Gardon valley at life size. The Pont du Gard: 3 tiers, 6 + 11 + 35 arches, 48.8 m high.
// =====================================================================================================
export const TIERS = (() => {
  // lower: 6 arches over 142 m, 22 m high
  const low = { yb: -2, yt: 22, thick: 6.4, ys: 8, arches: [], cuts: [-71, -51, -27, 0, 27, 51, 71] };
  [[-61.25, 7.75], [-39, 9.5], [-13.5, 11], [13.5, 11], [39, 9.5], [61.25, 7.75]].forEach(([cx, r]) => low.arches.push({ cx, r, ys: 8 }));
  // middle: 11 arches over 242 m, up to 41.5 m
  const mid = { yb: 22, yt: 41.5, thick: 4.6, ys: 28, arches: [], cuts: [-111, -91.5, -71.5, -51, -27, 0, 27, 51, 71.5, 91.5, 111.5, 131] };
  [[-101.5, 7.5], [-81.5, 7.5], [-61.25, 7.75], [-39, 9.5], [-13.5, 11], [13.5, 11], [39, 9.5], [61.25, 7.75], [81.5, 7.5], [101.5, 7.5], [121.5, 7.5]]
    .forEach(([cx, r]) => mid.arches.push({ cx, r, ys: 28 }));
  // upper: 35 small arches over about 275 m, carrying the channel
  const up = { yb: 41.5, yt: 47.0, thick: 3.0, ys: 44.1, arches: [], cuts: [] };
  const x0 = -127.4, unit = 7.85;
  for (let i = 0; i < 35; i++) up.arches.push({ cx: x0 + 3.05 + 2.4 + i * unit, r: 2.4, ys: 44.1 });
  for (let k = 0; k <= 7; k++) up.cuts.push(k === 0 ? x0 : k === 7 ? x0 + 35 * unit + 3.05 : x0 + 1.525 + k * 5 * unit);
  return [low, mid, up];
})();
export const DECK = 47.0;        // the floor of the channel on the bridge
export const BRIDGE_X = [-127.4, 150.4];

export function buildBridge() {
  const B = { group: new THREE.Group() };
  const g = B.group;
  // the valley across x, plateaus at both ends; the river runs along z
  const prof = spline([
    [-262, 48.6], [-150, 48.6], [-130, 48.2], [-118, 44], [-110, 35], [-96, 27.5], [-80, 25], [-72, 22.5], [-66, 13], [-58, 5],
    [-40, 2.6], [-26, 1.6], [-21, -1.4], [12, -1.4], [17, 1.6], [34, 2.6], [56, 5], [66, 13], [73, 22.5], [92, 24.5],
    [112, 27], [124, 32], [132, 40], [142, 45.6], [152, 46.6], [262, 46.6],
  ]);
  const hillE = [[226, -22, 26, 20], [212, -108, 20, 13], [244, 70, 34, 12]];
  const hillW = [[-205, -70, 40, 9], [-226, 80, 36, 11]];
  // the channels' paths come first: the ground is cut into a bench along them
  const eastCtrl = [[150.4, 0], [166, 2], [184, -4], [197, -22], [203, -46], [217, -60], [236, -63], [248, -80], [247, -104], [238, -126], [234, -150]];
  const east = smoothPath(eastCtrl.map(([x, z]) => V(x, 0, z)), 1.2).reverse();
  east.forEach((p, i) => (p.y = DECK + 0.25 * (1 - i / (east.length - 1))));
  const west = smoothPath([[-127.4, 0], [-150, 2], [-185, -3], [-222, -6], [-262, -2]].map(([x, z]) => V(x, DECK - 0.05, z)), 1.5);
  const benchPts = [...east, ...west].filter((_, i) => i % 2 === 0);
  const benchDist = (x, z) => {
    let d = 1e9;
    for (const p of benchPts) { const dd = (p.x - x) ** 2 + (p.z - z) ** 2; if (dd < d) d = dd; }
    return Math.sqrt(d);
  };
  const h = (x, z) => {
    const xx = x - 5 * Math.sin(z / 47) * sstep(110, 40, Math.abs(x));
    let y = prof(xx);
    for (const [hx, hz, r, a] of [...hillE, ...hillW]) y += a * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r));
    y += 0.5 * Math.sin(x * 0.09 + z * 0.05) * sstep(80, 130, Math.abs(x));
    if (Math.abs(x) > 125) {
      const d = benchDist(x, z);
      if (d < 9) y = lerp(y, Math.min(y, DECK - 0.45), sstep(9, 3.2, d));
    }
    return y;
  };
  B.h = h;
  const T = terrain({ x0: -262, x1: 262, z0: -150, z1: 150, nx: 262, nz: 150, h, y0: -16, sv: 13,
    color: (x, y, z, c) => {
      grassCol(x, y, z, c, 0.35 + 0.35 * Math.sin(x * 0.05) * Math.cos(z * 0.04));
      const slope = Math.abs(prof(x + 1) - prof(x - 1)) / 2;
      c.lerp(new THREE.Color(COL.rockTop), sstep(0.5, 1.2, slope) * 0.75);
      if (y < 3.2) c.lerp(new THREE.Color(0xcdbf94), sstep(3.2, 1.0, y) * 0.8);
    } });
  g.add(T.top, T.skirt, T.bottom);
  g.add(boxMM(-26, -2.4, -150, 18, 0.5, 150, toon(COL.water), { ink: false }));
  // ---- the bridge: every tier cut into bays at its piers, so it can rise bay by bay ----
  const stone = toon(0xffffff, { map: ashlarTex() });
  B.stoneMat = stone;
  B.bays = TIERS.map((T2, ti) => {
    const out = [];
    for (let k = 0; k < T2.cuts.length - 1; k++) {
      const x0 = T2.cuts[k], x1 = T2.cuts[k + 1];
      const arches = T2.arches.filter((a) => a.cx > x0 && a.cx < x1);
      const geos = [archWall(archShape(x0, x1, T2.yt, arches, T2.yb), T2.thick, 4)];
      // the stones left sticking out of the piers, where the scaffolds stood
      if (ti < 2) {
        for (const a of arches) for (const side of [-1, 1]) {
          const px = a.cx + side * (a.r + 1.2);
          if (px < x0 + 0.6 || px > x1 - 0.6) continue;
          for (const yy of [T2.ys - 3.5, T2.ys + 0.5]) for (const z of [-1, 1]) geos.push(boxGeo(px - 0.35, yy, z * T2.thick / 2 - 0.4, px + 0.35, yy + 0.6, z * T2.thick / 2 + 0.4));
        }
        // a cornice where the next tier starts
        geos.push(boxGeo(x0, T2.yt - 0.5, -T2.thick / 2 - 0.25, x1, T2.yt, T2.thick / 2 + 0.25));
      } else {
        // the channel walls on top of the little arches
        geos.push(boxGeo(x0, DECK, -1.5, x1, DECK + 1.75, -0.6), boxGeo(x0, DECK, 0.6, x1, DECK + 1.75, 1.5));
      }
      const m = mesh(merge(geos), stone);
      const cx = (x0 + x1) / 2;
      // pivot at the bottom middle, so a bay grows up from its base
      m.geometry.translate(-cx, -T2.yb, 0);
      m.position.set(cx, T2.yb, 0);
      m.userData = { x0, x1, cx, tier: ti, k };
      g.add(m);
      out.push(m);
    }
    return out;
  });
  // the cover slabs on the bridge's channel: one gap in the middle, where we look in
  {
    const geos = [];
    for (let x = BRIDGE_X[0] + 0.6; x < BRIDGE_X[1] - 1; x += 1.25) {
      if (x > -12 && x < 30) continue;
      geos.push(boxGeo(x, DECK + 1.75, -1.65, x + 1.15, DECK + 2.0, 1.65));
    }
    B.topSlabs = mesh(merge(geos), toon(COL.limeLight));
    g.add(B.topSlabs);
  }
  B.topWater = boxMM(BRIDGE_X[0], DECK, -0.58, BRIDGE_X[1], DECK + 0.85, 0.58, toon(COL.water), { ink: false });
  g.add(B.topWater);
  // ---- the channel on the east hillside, curving round two hills to the back of the block ----
  B.east = channel(east, { inner: 1.2, wall: 0.55, floor: 0.4, height: 2.0, stoneMat: toon(COL.lime), seed: 3 });
  g.add(B.east.stone, B.east.water, B.east.lining, B.east.slabs);
  // ---- and on the west side, out to the edge ----
  B.west = channel(west, { inner: 1.2, wall: 0.55, floor: 0.4, height: 2.0, stoneMat: toon(COL.lime), seed: 4 });
  g.add(B.west.stone, B.west.slabs, B.west.water);
  // leaves and dirt that fall into the open channel (s19)
  {
    const r = rng(12), lv = [], dirt = [];
    for (let i = 0; i < 26; i++) {
      const p = east[6 + Math.floor(r() * 60)];
      const l = new THREE.CircleGeometry(0.22, 8).scale(1.6, 0.8, 1).rotateX(-Math.PI / 2).rotateY(r() * 6);
      lv.push(paint(l.translate(p.x + (r() - 0.5) * 0.7, p.y + 0.83, p.z + (r() - 0.5) * 0.7), r() < 0.5 ? 0xc98a3a : 0x9aa35a));
      if (i < 12) dirt.push(new THREE.SphereGeometry(0.18 + r() * 0.12, 8, 6).scale(1.4, 0.5, 1.2).translate(p.x + (r() - 0.5) * 0.6, p.y + 0.05, p.z + (r() - 0.5) * 0.6));
    }
    B.leaves = mesh(merge(lv), toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), { ink: false });
    B.dirt = mesh(merge(dirt), toon(0x8a6a48));
    g.add(B.leaves, B.dirt);
    // wet stains beside the leaking walls
    B.stains = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const p = east[10 + i * 9];
      const b = blob(1.6, 1.1, 0.3);
      b.position.set(p.x + 1.8, h(p.x + 1.8, p.z) + 0.08, p.z);
      B.stains.add(b);
    }
    g.add(B.stains);
  }
  // ---- treadwheel cranes on scaffold towers in front of the bridge; their jibs lean back over it ----
  B.cranes = [
    { x: -45, y: 22, z: 9.6, phase: 0.0 },
    { x: 66, y: 41.5, z: 8.6, phase: 0.45 },
    { x: 14, y: 41.5, z: 8.6, phase: 0.2, hero: true },
  ].map((c) => {
    const cr = treadCrane({ height: 10.5, reach: 4.8, wheelR: 2.2, block: c.hero ? [2.0, 1.2, 1.1] : [1.6, 1.0, 1.0] });
    cr.group.position.set(c.x, c.y, c.z);
    cr.group.rotation.y = Math.PI / 2;
    // the tower under it: four poles, braces and a deck of planks
    const gy = h(c.x, c.z) - 0.5, geos = [];
    for (const dx of [-1.9, 1.9]) for (const dz of [-4.4, 2.6]) geos.push(beam(V(c.x + dx, gy, c.z + dz), V(c.x + dx, c.y, c.z + dz), 0.16, 6));
    for (let y = gy + 4; y < c.y - 1; y += 6) {
      geos.push(beam(V(c.x - 1.9, y, c.z - 4.4), V(c.x + 1.9, y + 5, c.z - 4.4), 0.08, 5), beam(V(c.x - 1.9, y, c.z + 2.6), V(c.x + 1.9, y + 5, c.z + 2.6), 0.08, 5));
      geos.push(beam(V(c.x - 1.9, y, c.z - 4.4), V(c.x - 1.9, y + 5, c.z + 2.6), 0.08, 5), beam(V(c.x + 1.9, y, c.z - 4.4), V(c.x + 1.9, y + 5, c.z + 2.6), 0.08, 5));
    }
    geos.push(boxGeo(c.x - 2.3, c.y - 0.3, c.z - 4.8, c.x + 2.3, c.y, c.z + 3.0));
    const tower = mesh(merge(geos), toon(COL.wood));
    const site = new THREE.Group();
    site.add(cr.group, tower);
    site.visible = false;
    g.add(site);
    // where the block is picked up: on the ground under the head
    const headW = V(c.x, c.y + 10.5, c.z - 4.8);
    return { ...c, cr, site, tower, pick: h(c.x, c.z - 4.8), headW };
  });
  B.hero = B.cranes[2];
  // workers on the middle tier by the hero crane, guiding the block
  B.workers = [[11.5, 0.9, 0.6], [17.5, 1.0, -0.9], [22.5, -0.8, 2.6]].map(([x, z, ry], i) => {
    const p = person({ tunic: [COL.tunic1, COL.tunic2, COL.tunic4][i] });
    p.group.position.set(x, 41.5, z);
    p.group.rotation.y = ry;
    p.group.visible = false;
    g.add(p.group);
    return p;
  });
  // scaffolding in front of the upper tier by the hero crane
  {
    const geos = [];
    for (let x = -6; x <= 44; x += 4) {
      if (x > 8 && x < 20) continue;
      geos.push(beam(V(x, 41.5, 3.6), V(x, 49.5, 3.6), 0.09, 5));
      geos.push(beam(V(x, 41.5, 2.4), V(x, 49.5, 2.4), 0.09, 5));
    }
    for (const y of [44.2, 47.4]) {
      for (const [xa, xb] of [[-6, 6], [22, 44]]) {
        geos.push(beam(V(xa, y, 3.6), V(xb, y, 3.6), 0.07, 5));
        geos.push(boxGeo(xa, y - 0.08, 2.3, xb, y + 0.06, 3.7));
      }
    }
    B.scaffold = mesh(merge(geos), toon(COL.wood));
    B.scaffold.visible = false;
    g.add(B.scaffold);
  }
  // workers laying the hillside channel (s11) and covering it (s20)
  B.layers = [0, 1, 2].map((i) => {
    const p = person({ tunic: [COL.tunic2, COL.tunic1, COL.tunic3][i] });
    p.group.visible = false;
    g.add(p.group);
    return p;
  });
  // trees and rocks on the plateaus and slopes
  {
    const r = rng(15), list = [];
    let tries = 0;
    while (list.length < 120 && tries++ < 4000) {
      const x = -255 + r() * 510, z = -145 + r() * 290;
      if (Math.abs(x) < 150 && Math.abs(z) < 16) continue;      // the bridge
      if (x > -30 && x < 22) continue;                             // the river
      let near = false;
      for (let i = 0; i < east.length; i += 4) if (Math.hypot(east[i].x - x, east[i].z - z) < 9) { near = true; break; }
      for (let i = 0; i < west.length; i += 4) if (Math.hypot(west[i].x - x, west[i].z - z) < 8) { near = true; break; }
      if (near) continue;
      const y = h(x, z);
      const steep = Math.abs(prof(x + 1) - prof(x - 1)) > 1.6;
      if (steep && r() < 0.6) continue;
      list.push({ x, y, z, kind: y < 8 ? (r() < 0.6 ? "pine" : "olive") : r() < 0.45 ? "cypress" : r() < 0.6 ? "olive" : "pine", s: 1.1 + r() * 0.5 });
    }
    g.add(trees(list, 16));
    const rk = [];
    for (let i = 0; i < 40; i++) {
      const x = -250 + r() * 500, z = -140 + r() * 280;
      if (Math.abs(z) < 12 && Math.abs(x) < 150) continue;
      rk.push([x, h(x, z), z, 0.5 + r() * 1.2]);
    }
    g.add(rocks(rk));
  }
  B.eastPath = east;
  B.westPath = west;
  return B;
}

// =====================================================================================================
// CITY: where the channel ends in Nîmes. First one basin; then the castellum and its ten lead pipes.
// =====================================================================================================
export function buildCity() {
  const C = { group: new THREE.Group() };
  const g = C.group;
  const h = (x, z) => 5 - 0.055 * (z + 80) + 0.4 * Math.sin(x * 0.08) * Math.cos(z * 0.07);
  C.h = h;
  const T = terrain({ x0: -80, x1: 80, z0: -80, z1: 80, nx: 80, nz: 80, h, y0: -12, sv: 6,
    color: (x, y, z, c) => { grassCol(x, y, z, c, 0.4); c.lerp(new THREE.Color(0xc4a77a), sstep(-56, -46, z) * sstep(70, 58, Math.abs(x)) * 0.5); } });
  g.add(T.top, T.skirt, T.bottom);
  C.CAST = V(0, h(0, -44), -44);
  // the channel arrives from the back
  const path = [];
  for (let z = -80; z <= -47.5; z += 1) path.push(V(0, h(0, z) + 0.2, z));
  C.ch = channel(path, { inner: 1.2, wall: 0.55, floor: 0.4, height: 2.0, stoneMat: toon(COL.lime) });
  g.add(C.ch.stone, C.ch.water, C.ch.slabs);
  // first: a single basin at the end
  C.basin = new THREE.Group();
  C.basin.add(boxMM(-2.2, -0.6, -2.2, 2.2, 0.7, 2.2, toon(COL.lime)));
  C.basinWater = boxMM(-1.8, 0.0, -1.8, 1.8, 0.62, 1.8, toon(COL.water));
  C.basin.add(C.basinWater);
  C.basin.position.set(0, C.CAST.y, -45.0);
  g.add(C.basin);
  // the castellum: a round basin 5.5 m across
  C.cast = new THREE.Group();
  {
    const prof = [[2.75, -1.4], [3.35, -1.4], [3.35, 0.9], [2.75, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
    prof.push(prof[0].clone());
    C.cast.add(mesh(new THREE.LatheGeometry(prof, 40), toon(COL.lime)));
    C.cast.add(mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.2, 40).translate(0, -1.4, 0), toon(COL.lime)));
    C.castWater = mesh(new THREE.CylinderGeometry(2.76, 2.76, 1.0, 40).translate(0, -0.8, 0), toon(COL.water));
    C.cast.add(C.castWater);
  }
  C.cast.position.copy(C.CAST);
  C.cast.position.y += 0.3;
  g.add(C.cast);
  // ten lead pipes fanning out to ten parts of town, each ending at a fountain
  C.pipes = [];
  const r = rng(41);
  for (let k = 0; k < 10; k++) {
    const a = lerp(-1.12, 1.12, k / 9);
    const len = 26 + 7 * Math.sin(k * 2.1) + 5 * r();
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const d = 3.4 + (len - 3.4) * (i / 30);
      const bend = 0.12 * Math.sin(i / 6 + k);
      const x = Math.sin(a + bend * (i / 30)) * d, z = C.CAST.z + Math.cos(a + bend * (i / 30)) * d;
      pts.push(V(x, h(x, z) + 0.25 + (i === 0 ? 0.5 : 0), z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const pipe = mesh(new THREE.TubeGeometry(curve, 60, 0.32, 8, false), toon(COL.lead));
    const flow = mesh(new THREE.TubeGeometry(curve, 60, 0.36, 8, false), toon(COL.waterLight), { ink: false });
    const end = pts[pts.length - 1];
    const fountain = new THREE.Group();
    fountain.add(boxMM(-1.1, -0.3, -1.1, 1.1, 0.55, 1.1, toon(COL.lime)));
    const fw = boxMM(-0.85, 0.1, -0.85, 0.85, 0.5, 0.85, toon(COL.water));
    fountain.add(fw);
    fountain.position.copy(end);
    g.add(pipe, flow, fountain);
    C.pipes.push({ pipe, flow, fountain, fw, end, a, len });
  }
  // houses, kept off the pipes and the castellum
  {
    const walls = [], roofs = [];
    const rr = rng(44);
    let n = 0;
    const placed = [];
    for (let i = 0; i < 2400 && n < 130; i++) {
      const x = -74 + rr() * 148, z = -40 + rr() * 116;
      if (Math.hypot(x - C.CAST.x, z - C.CAST.z) < 15) continue;
      let near = false;
      for (const p of C.pipes) {
        const ang = Math.atan2(x, z - C.CAST.z), d = Math.hypot(x, z - C.CAST.z);
        if (Math.abs(ang - p.a) * d < 5.5 && d < p.len + 7) { near = true; break; }
      }
      if (near) continue;
      const w = 5 + rr() * 3.5, d = 5 + rr() * 3.5;
      let hit = false;
      for (const q of placed) if (Math.abs(q[0] - x) < (q[2] + w) / 2 + 1.2 && Math.abs(q[1] - z) < (q[3] + d) / 2 + 1.2) { hit = true; break; }
      if (hit) continue;
      placed.push([x, z, w, d]);
      house(walls, roofs, x, h(x, z), z, w, d, 4 + rr() * 3, rr() * 0.4 - 0.2, [COL.wall1, COL.wall2, COL.wall3][n % 3], n % 3 ? COL.terra : COL.roof2);
      n++;
    }
    g.add(mesh(merge(walls), toon(0xffffff, { vertexColors: true })), mesh(merge(roofs), toon(0xffffff, { vertexColors: true })));
  }
  // townspeople waiting with jugs, one by each fountain; and you, at the end of the channel
  C.people = C.pipes.map((p, k) => {
    const q = person({ tunic: [COL.tunic1, COL.tunic2, COL.tunic3, COL.tunic4][k % 4] });
    q.group.scale.setScalar(1.5);
    const off = V(Math.cos(p.a) * 2.6, 0, -Math.sin(p.a) * 2.6);
    q.group.position.set(p.end.x + off.x, h(p.end.x + off.x, p.end.z + off.z), p.end.z + off.z);
    q.group.rotation.y = Math.PI + p.a;
    const jug = mesh(jugGeo().translate(0, -0.62, 0.1), toon(COL.terra));
    q.armR.add(jug);
    g.add(q.group);
    return q;
  });
  C.you = person({ tunic: COL.you, cape: true });
  C.you.group.scale.setScalar(1.5);
  C.you.group.position.set(3.6, C.CAST.y, C.CAST.z + 4.0);
  C.you.group.rotation.y = -0.4;
  g.add(C.you.group);
  g.add(trees([
    { x: -60, y: h(-60, -66), z: -66, kind: "cypress", s: 1.2 }, { x: -48, y: h(-48, -70), z: -70, kind: "cypress", s: 1.0 },
    { x: 52, y: h(52, -64), z: -64, kind: "pine", s: 1.1 }, { x: 66, y: h(66, -50), z: -50, kind: "olive", s: 1.1 },
    { x: -70, y: h(-70, -40), z: -40, kind: "olive", s: 1.0 }, { x: 22, y: h(22, -66), z: -66, kind: "cypress", s: 1.1 },
    { x: -22, y: h(-22, -64), z: -64, kind: "olive", s: 1.0 },
  ], 5));
  return C;
}
