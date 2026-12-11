// The kit every set is built from: the palette, terrain blocks cut open on their sides (limestone strata), trees of
// Provence, little Roman people, the treadwheel crane, the chorobates, houses, channels and arches.
// Units are metres on the life-size sets; the map and the profile are drawings at their own scale.
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";

export const COL = {
  sky: 0xefe3c8,          // parchment
  grass: 0xb3b06e, grass2: 0x9fa35f, dry: 0xc9bd84, rockTop: 0xd8cba4,
  lime: 0xd9c7a0, limeLight: 0xe4d4ad, soil: 0xb08a5f,
  terra: 0xc8693f, roof2: 0xb85d38, wall1: 0xeadbb8, wall2: 0xe3caa0, wall3: 0xd9b98c,
  water: 0x5f9ea0, waterLight: 0x86bdb8,
  cypress: 0x4f6b3a, olive: 0x8f9c5e, pine: 0x6c8448, trunk: 0x7a5a3c,
  wood: 0x9c6b3f, woodDark: 0x7a4f2c, rope: 0xcfb78c,
  you: 0xb33a2e, tunic1: 0xc9a46a, tunic2: 0x8c7a5a, tunic3: 0xd8cdb5, tunic4: 0x7d8a5a,
  skin: 0xd9a27a, hair: 0x3b2a1e, lead: 0x868b91, lining: 0xcf8a6c,
};

export const lerp = (a, b, u) => a + (b - a) * u;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// A box from its min and max corners.
export function boxGeo(x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
export function boxMM(x0, y0, z0, x1, y1, z1, mat, o) { return mesh(boxGeo(x0, y0, z0, x1, y1, z1), mat, o); }

export function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Merge several geometries into one (one draw, one id). Order is kept, so drawRange can reveal them in turn.
export function merge(geoms) {
  const out = new THREE.BufferGeometry();
  let n = 0, idx = 0;
  const total = geoms.reduce((a, g) => a + g.attributes.position.count, 0);
  const totalIdx = geoms.reduce((a, g) => a + (g.index ? g.index.count : g.attributes.position.count), 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  const hasCol = geoms.some((g) => g.attributes.color);
  const col = hasCol ? new Float32Array(total * 3) : null;
  const index = new Uint32Array(totalIdx);
  for (const g of geoms) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, n * 3);
    nor.set(g.attributes.normal.array, n * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, n * 2);
    if (col) {
      if (g.attributes.color) col.set(g.attributes.color.array, n * 3);
      else col.fill(1, n * 3, (n + c) * 3);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index[idx++] = g.index.array[i] + n;
    else for (let i = 0; i < c; i++) index[idx++] = n + i;
    n += c;
  }
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

// A geometry painted one colour (for merged meshes with vertex colours).
export function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

// A box (length along the segment, height, width) laid from a to b, lifted by `up` and moved sideways by `side`.
const UP = new THREE.Vector3(0, 1, 0);
export function segBox(a, b, len0, hh, ww, up = 0, side = 0, extra = 0.04) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length() + extra;
  const X = d.clone().normalize();
  const Z = new THREE.Vector3().crossVectors(X, UP).normalize();
  const Y = new THREE.Vector3().crossVectors(Z, X).normalize();
  const g = new THREE.BoxGeometry(len0 ?? len, hh, ww);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z);
  const mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(Y, up).addScaledVector(Z, side);
  m.setPosition(mid);
  g.applyMatrix4(m);
  return g;
}
// A round beam between two points.
export function beam(a, b, r, seg = 8) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

// ---------------- textures ----------------
// Limestone strata for the cut sides of every block: pale beds and thin darker seams, a soil band at the top.
let strata = null;
export function strataTex() {
  if (strata) return strata;
  strata = canvasTex(16, 512, (g, w, h) => {
    const r = rng(7);
    let y = 0;
    const cols = ["#d9c7a0", "#cfba8f", "#e1d1ab", "#c6ae82", "#d6c39b"];
    let k = 0;
    while (y < h) {
      const bh = 22 + r() * 46;
      g.fillStyle = cols[k++ % cols.length];
      g.fillRect(0, y, w, bh);
      g.fillStyle = "rgba(120,90,60,0.35)";
      g.fillRect(0, y + bh - 3, w, 3);
      y += bh;
    }
  }, true);
  return strata;
}
// Ashlar: courses of cut limestone blocks, 4 m of wall per repeat.
let ashlar = null;
export function ashlarTex() {
  if (ashlar) return ashlar;
  ashlar = canvasTex(256, 256, (g, w, h) => {
    const r = rng(3);
    g.fillStyle = "#e6d6b1";
    g.fillRect(0, 0, w, h);
    const rows = 5, rh = h / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 60;
      while (x < w) {
        const bw = 60 + r() * 70;
        const tone = 0.93 + r() * 0.1;
        g.fillStyle = `rgb(${Math.round(230 * tone)},${Math.round(214 * tone)},${Math.round(177 * tone)})`;
        g.fillRect(x + 2, i * rh + 2, bw - 4, rh - 4);
        g.fillStyle = "rgba(150,120,85,0.55)";
        g.fillRect(x, i * rh, 2, rh);
        x += bw;
      }
      g.fillStyle = "rgba(150,120,85,0.6)";
      g.fillRect(0, i * rh, w, 2.5);
    }
  }, true);
  return ashlar;
}
// Contour lines for the map: a thin dark line once per step of height.
let contour = null;
export function contourTex() {
  if (contour) return contour;
  contour = canvasTex(8, 64, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(150,120,80,0.9)";
    g.fillRect(0, 0, w, 5);
  }, true);
  return contour;
}

// ---------------- a block of land, cut open on its four sides ----------------
// h(x, z) is the height; color(x, y, z, c) sets the colour of the top. The sides show limestone beds.
export function terrain({ x0, x1, z0, z1, nx, nz, h, color, y0, sv = 14, contourStep = 0, contourSu = 40 }) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = h(x, z);
    p.setY(i, y);
    color(x, y, z, c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    if (contourStep) uv.setXY(i, x / contourSu, y / contourStep);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const top = mesh(geo, toon(0xffffff, { vertexColors: true, map: contourStep ? contourTex() : null }));

  // the four sides
  const sides = [];
  const strip = (pts, out) => {
    const n = pts.length, P = [], N = [], U = [], I = [];
    let s = 0;
    for (let i = 0; i < n; i++) {
      const [x, z] = pts[i];
      if (i > 0) s += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const yt = h(x, z);
      P.push(x, yt, z, x, y0, z);
      N.push(out[0], 0, out[1], out[0], 0, out[1]);
      U.push(s / 8, (yt - y0) / sv, s / 8, 0);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = 2 * i, b = 2 * i + 1, cc = 2 * i + 2, d = 2 * i + 3;
      // keep the triangles facing out
      const ax = pts[i][0], az = pts[i][1], cx = pts[i + 1][0], cz = pts[i + 1][1];
      const crossOut = (az - cz) * out[0] + (cx - ax) * out[1]; // > 0 when (a, b, c) faces out
      if (crossOut > 0) I.push(a, b, cc, cc, b, d);
      else I.push(a, cc, b, cc, d, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    sides.push(g);
  };
  const along = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(lerp(a, b, i / n)));
  strip(along(x0, x1, nx, (x) => [x, z1]), [0, 1]);
  strip(along(x0, x1, nx, (x) => [x, z0]), [0, -1]);
  strip(along(z0, z1, nz, (z) => [x0, z]), [-1, 0]);
  strip(along(z0, z1, nz, (z) => [x1, z]), [1, 0]);
  const skirt = mesh(merge(sides), toon(0xffffff, { map: strataTex() }));
  const bottom = boxMM(x0, y0 - 0.5, z0, x1, y0, z1, toon(COL.soil));
  return { top, skirt, bottom, h };
}

// ---------------- trees ----------------
// list: [{ x, y, z, kind: "cypress" | "olive" | "pine", s }] -> two meshes (trunks, crowns), plus their blobs
export function trees(list, seed = 1) {
  const r = rng(seed), trunks = [], crowns = [], shadows = [];
  for (const t of list) {
    const s = t.s ?? 1;
    if (t.kind === "cypress") {
      trunks.push(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 1.2 * s, 8).translate(t.x, t.y + 0.6 * s, t.z));
      const c = new THREE.SphereGeometry(1, 14, 12);
      c.scale(0.9 * s, 4.2 * s, 0.9 * s);
      c.translate(t.x, t.y + 4.6 * s, t.z);
      crowns.push(paint(c, COL.cypress));
      shadows.push([t.x, t.y, t.z, 1.3 * s]);
    } else if (t.kind === "pine") {
      trunks.push(new THREE.CylinderGeometry(0.28 * s, 0.4 * s, 5.5 * s, 8).translate(t.x, t.y + 2.75 * s, t.z));
      const c = new THREE.SphereGeometry(1, 16, 10);
      c.scale(3.4 * s, 1.3 * s, 3.4 * s);
      c.translate(t.x, t.y + 6.2 * s, t.z);
      crowns.push(paint(c, COL.pine));
      shadows.push([t.x, t.y, t.z, 3.2 * s]);
    } else {
      const tr = new THREE.CylinderGeometry(0.22 * s, 0.38 * s, 1.6 * s, 8).translate(0, 0.8 * s, 0);
      tr.rotateZ((r() - 0.5) * 0.4);
      tr.translate(t.x, t.y, t.z);
      trunks.push(tr);
      for (let k = 0; k < 3; k++) {
        const c = new THREE.SphereGeometry(1, 12, 9);
        const rr = (1.0 + r() * 0.5) * s;
        c.scale(rr, rr * 0.78, rr);
        c.translate(t.x + (k - 1) * 0.8 * s, t.y + 2.1 * s + (k % 2) * 0.4 * s, t.z + (r() - 0.5) * 0.9 * s);
        crowns.push(paint(c, k === 1 ? COL.olive : 0x87945a));
      }
      shadows.push([t.x, t.y, t.z, 2.0 * s]);
    }
  }
  const group = new THREE.Group();
  if (trunks.length) group.add(mesh(merge(trunks), toon(COL.trunk)));
  if (crowns.length) group.add(mesh(merge(crowns), toon(0xffffff, { vertexColors: true })));
  for (const [x, y, z, rr] of shadows) {
    const b = blob(rr, rr, 0.18);
    b.position.set(x + rr * 0.3, y + 0.06, z + rr * 0.3);
    group.add(b);
  }
  return group;
}

// ---------------- people ----------------
const matCache = new Map();
const mat = (hex) => { if (!matCache.has(hex)) matCache.set(hex, toon(hex)); return matCache.get(hex); };
// A little Roman, 1.75 m: legs and arms swing about the hip and the shoulder. Origin at the feet, facing +z.
export function person({ tunic = COL.tunic1, s = 1, cape = false } = {}) {
  const g = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.13, 0.62, 0.15).translate(0, -0.31, 0);
  const legL = mesh(legGeo, mat(COL.skin)); legL.position.set(-0.09, 0.66, 0);
  const legR = mesh(legGeo, mat(COL.skin)); legR.position.set(0.09, 0.66, 0);
  const body = mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.78, 12).translate(0, 0.95, 0), mat(tunic));
  const belt = mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.07, 12).translate(0, 1.1, 0), mat(COL.woodDark));
  const armGeo = new THREE.BoxGeometry(0.1, 0.56, 0.11).translate(0, -0.26, 0);
  const armL = mesh(armGeo, mat(COL.skin)); armL.position.set(-0.27, 1.3, 0);
  const armR = mesh(armGeo, mat(COL.skin)); armR.position.set(0.27, 1.3, 0);
  const head = mesh(new THREE.SphereGeometry(0.15, 14, 10).translate(0, 1.52, 0), mat(COL.skin));
  const hair = mesh(new THREE.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.75, 1.05).translate(0, 1.55, -0.015), mat(COL.hair));
  g.add(legL, legR, body, belt, armL, armR, head, hair);
  if (cape) {
    const c = mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.7, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8).translate(0, 0.98, -0.03), toon(tunic, { side: THREE.DoubleSide }));
    g.add(c);
  }
  g.scale.setScalar(s);
  const p = { group: g, legL, legR, armL, armR, body, head };
  // walk / work poses: phase in radians
  p.walk = (ph, amt = 1) => {
    legL.rotation.x = Math.sin(ph) * 0.6 * amt;
    legR.rotation.x = -Math.sin(ph) * 0.6 * amt;
    armL.rotation.x = -Math.sin(ph) * 0.5 * amt;
    armR.rotation.x = Math.sin(ph) * 0.5 * amt;
  };
  p.carry = () => { armL.rotation.x = armR.rotation.x = -2.6; armL.rotation.z = 0.15; armR.rotation.z = -0.15; };
  p.reach = (a = 1) => { armR.rotation.x = -1.4 * a; armL.rotation.x = -1.2 * a; };
  p.cheer = (a = 1) => { armL.rotation.z = -2.5 * a; armR.rotation.z = 2.5 * a; armL.rotation.x = armR.rotation.x = 0; };
  p.rest = () => { for (const m of [legL, legR, armL, armR]) m.rotation.set(0, 0, 0); };
  return p;
}
// a small clay jug (for the thirsty city)
export function jugGeo() {
  const pts = [[0, 0], [0.09, 0.01], [0.13, 0.1], [0.12, 0.2], [0.06, 0.27], [0.05, 0.32], [0.065, 0.34]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 12);
}

// ---------------- the treadwheel crane ----------------
// A wheel men walk inside, its axle winding the rope; two poles leaning out carry the pulley. Local frame:
// the jib leans toward +x, the wheel stands behind it; origin at the middle of the base.
export function treadCrane({ height = 11, reach = 3.2, wheelR = 2.3, block = [1.6, 1.0, 1.1] } = {}) {
  const g = new THREE.Group();
  const wood = mat(COL.wood), dark = mat(COL.woodDark);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // base frame
  const base = [boxGeo(-4.2, 0, -1.5, 2.2, 0.35, -1.1), boxGeo(-4.2, 0, 1.1, 2.2, 0.35, 1.5), boxGeo(-4.2, 0, -1.5, -3.8, 0.35, 1.5), boxGeo(1.8, 0, -1.5, 2.2, 0.35, 1.5)];
  // jib: two poles from the base to the head
  const head = V(reach, height, 0);
  base.push(beam(V(0.9, 0.3, -1.3), head, 0.17), beam(V(0.9, 0.3, 1.3), head, 0.17));
  // the back stays
  base.push(beam(head, V(-4.0, 0.3, -1.3), 0.05, 5), beam(head, V(-4.0, 0.3, 1.3), 0.05, 5));
  // wheel supports
  const ax = V(-2.2, wheelR + 0.45, 0);
  for (const z of [-0.95, 0.95]) {
    base.push(beam(V(-3.4, 0.3, z), V(ax.x, ax.y, z), 0.12, 6), beam(V(-1.0, 0.3, z), V(ax.x, ax.y, z), 0.12, 6));
  }
  g.add(mesh(merge(base), wood));
  // rope from the head down to the axle
  const ropeBack = mesh(beam(head, V(ax.x, ax.y, 0), 0.05, 5), mat(COL.rope));
  g.add(ropeBack);
  // the wheel turns as a whole
  const wheel = new THREE.Group();
  wheel.position.copy(ax);
  const wg = [];
  for (const z of [-0.75, 0.75]) {
    wg.push(new THREE.TorusGeometry(wheelR, 0.11, 6, 36).translate(0, 0, z));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      wg.push(beam(V(0, 0, z), V(Math.cos(a) * wheelR, Math.sin(a) * wheelR, z), 0.07, 5));
    }
  }
  // the treads along the rim, and the axle (its drum winds the rope)
  for (let i = 0; i < 24; i++) {
    const tr = new THREE.BoxGeometry(0.07, 0.32, 1.55).translate(wheelR - 0.05, 0, 0);
    tr.rotateZ((i / 24) * Math.PI * 2);
    wg.push(tr);
  }
  wg.push(new THREE.CylinderGeometry(0.22, 0.22, 2.1, 10).rotateX(Math.PI / 2));
  wheel.add(mesh(merge(wg), dark));
  g.add(wheel);
  // the man inside walks on the bottom of the wheel
  const walker = person({ tunic: COL.tunic3 });
  walker.group.position.set(ax.x + 0.35, ax.y - wheelR + 0.05, 0);
  walker.group.rotation.y = Math.PI / 2;
  g.add(walker.group);
  // the hoisted block hangs from the head
  const hook = new THREE.Group();
  const blk = mesh(boxGeo(-block[0] / 2, -block[1], -block[2] / 2, block[0] / 2, 0, block[2] / 2), toon(COL.limeLight));
  hook.add(blk);
  hook.add(mesh(beam(V(-block[0] / 2 + 0.1, 0, 0), V(0, 0.6, 0), 0.035, 4), mat(COL.rope)));
  hook.add(mesh(beam(V(block[0] / 2 - 0.1, 0, 0), V(0, 0.6, 0), 0.035, 4), mat(COL.rope)));
  g.add(hook);
  const rope = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5).translate(0, -0.5, 0), mat(COL.rope));
  g.add(rope);
  const crane = { group: g, wheel, walker, hook, rope, head, wheelR, block: blk };
  // hang the block `drop` metres below the head, swung `swing` metres along x
  crane.hang = (drop, swing = 0) => {
    hook.position.set(head.x + swing, head.y - drop - 0.6, 0);
    rope.position.copy(head);
    rope.scale.set(1, Math.max(0.01, Math.hypot(swing, drop)), 1);
    rope.rotation.z = Math.atan2(swing, drop);
  };
  return crane;
}

// ---------------- the chorobates ----------------
// Vitruvius' levelling bench: a 20-foot (5.9 m) beam on legs, with a groove of water on top and plumb lines.
export function chorobates() {
  const g = new THREE.Group();
  const L = 5.9, top = 1.05;
  const wood = mat(COL.wood);
  const parts = {};
  parts.beam = mesh(merge([boxGeo(-L / 2, top - 0.26, -0.16, L / 2, top - 0.04, 0.16), boxGeo(-L / 2, top - 0.04, -0.16, -0.8, top, 0.16), boxGeo(0.8, top - 0.04, -0.16, L / 2, top, 0.16)]), wood);
  const legs = [];
  for (const x of [-L / 2 + 0.25, L / 2 - 0.25]) {
    for (const z of [-0.22, 0.22]) legs.push(beam(new THREE.Vector3(x, 0, z * 1.6), new THREE.Vector3(x, top - 0.26, z * 0.7), 0.06, 6));
    // the brace with its plumb mark
    legs.push(beam(new THREE.Vector3(x + Math.sign(-x) * 1.1, top - 0.26, 0.17), new THREE.Vector3(x, 0.35, 0.17), 0.05, 5));
  }
  parts.legs = mesh(merge(legs), wood);
  // the groove's water, 5 feet long
  parts.water = boxMM(-0.78, top - 0.1, -0.08, 0.78, top - 0.03, 0.08, toon(COL.water), { ink: false });
  // plumb lines and bobs
  const lines = [];
  for (const x of [-L / 2 + 0.95, L / 2 - 0.95]) {
    lines.push(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4).translate(x, top - 0.56, 0.22));
    lines.push(new THREE.ConeGeometry(0.05, 0.12, 8).rotateX(Math.PI).translate(x, top - 0.92, 0.22));
  }
  parts.plumb = mesh(merge(lines), mat(0x6b6f74));
  g.add(parts.beam, parts.legs, parts.water, parts.plumb);
  return { group: g, parts, top, L };
}

// ---------------- houses ----------------
// Walls and hipped terracotta roofs, pushed into two lists so a whole town is two meshes.
export function house(walls, roofs, x, y, z, w, d, h, rot = 0, wallHex = COL.wall1, roofHex = COL.terra) {
  const wg = new THREE.BoxGeometry(w, h + 1.5, d).translate(0, (h - 1.5) / 2, 0);
  wg.rotateY(rot).translate(x, y, z);
  walls.push(paint(wg, wallHex));
  const rg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
  rg.scale(w * 1.12, Math.min(w, d) * 0.42, d * 1.12).translate(0, h + Math.min(w, d) * 0.21, 0);
  rg.rotateY(rot).translate(x, y, z);
  roofs.push(paint(rg, roofHex));
}

// ---------------- arches ----------------
// The outline of a wall pierced by round arches: top at yt, the bottom following ground(x) (or flat at yb),
// arches = [{ cx, r, ys }] (ys: where the round part springs). Returns a THREE.Shape in the x-y plane.
export function archShape(x0, x1, yt, arches, ground, step = 1) {
  const gy = typeof ground === "function" ? ground : () => ground;
  const s = new THREE.Shape();
  s.moveTo(x0, gy(x0));
  s.lineTo(x0, yt);
  s.lineTo(x1, yt);
  // an arch whose legs would start under the ground is left closed
  const list = arches.filter((a) => gy(a.cx - a.r) < a.ys - 0.3 && gy(a.cx + a.r) < a.ys - 0.3).sort((a, b) => b.cx - a.cx);
  let x = x1;
  const bottomTo = (xe) => {
    // walk the ground from x down to xe
    const n = Math.max(1, Math.ceil((x - xe) / step));
    for (let i = 0; i <= n; i++) { const xi = lerp(x, xe, i / n); s.lineTo(xi, gy(xi)); }
    x = xe;
  };
  for (const a of list) {
    bottomTo(a.cx + a.r);
    s.lineTo(a.cx + a.r, a.ys);
    s.absarc(a.cx, a.ys, a.r, 0, Math.PI, false);
    s.lineTo(a.cx - a.r, gy(a.cx - a.r));
    x = a.cx - a.r;
  }
  bottomTo(x0);
  return s;
}
// That outline as a wall `thick` deep (centred on z = 0), with texture coordinates in metres / `tex`.
export function archWall(shape, thick, tex = 4, curve = 20) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: curve });
  g.translate(0, 0, -thick / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tex, uv.getY(i) / tex);
  return g;
}

// ---------------- channels ----------------
// A stone channel along a 3D path (points every metre or so): floor, two walls, and — each its own mesh so
// it can be shown on its own — water, a lining, and cover slabs. Each part is merged in path order, so
// geometry.setDrawRange reveals it from the start of the path.
export function channel(path, o = {}) {
  const inner = o.inner ?? 1.2, wall = o.wall ?? 0.5, floor = o.floor ?? 0.4, hgt = o.height ?? 2.0;
  const outer = inner + 2 * wall;
  const parts = { stone: [], water: [], lining: [], slabs: [], leaves: [] };
  const r = rng(o.seed ?? 5);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    parts.stone.push(segBox(a, b, null, floor, outer, -floor / 2));
    parts.stone.push(segBox(a, b, null, hgt, wall, hgt / 2 - floor, -(inner + wall) / 2));
    parts.stone.push(segBox(a, b, null, hgt, wall, hgt / 2 - floor, (inner + wall) / 2));
    parts.water.push(segBox(a, b, null, (o.waterDepth ?? 0.8), inner - 0.24, (o.waterDepth ?? 0.8) / 2));
    const lt = 0.09;
    parts.lining.push(segBox(a, b, null, lt, inner, lt / 2));
    parts.lining.push(segBox(a, b, null, hgt - floor - 0.25, lt, (hgt - floor - 0.25) / 2, -(inner - lt) / 2));
    parts.lining.push(segBox(a, b, null, hgt - floor - 0.25, lt, (hgt - floor - 0.25) / 2, (inner - lt) / 2));
    parts.slabs.push(segBox(a, b, null, 0.26, outer + 0.3, hgt - floor + 0.13, 0, -0.12));
  }
  const out = {
    path,
    stone: mesh(merge(parts.stone), o.stoneMat ?? toon(COL.lime)),
    water: mesh(merge(parts.water), toon(COL.water)),
    lining: mesh(merge(parts.lining), toon(COL.lining)),
    slabs: mesh(merge(parts.slabs), toon(COL.limeLight)),
    segs: path.length - 1,
  };
  out.stonePer = 3 * 36; out.waterPer = 36; out.liningPer = 3 * 36; out.slabsPer = 36;
  void r;
  // show the first u (0..1) of a part
  out.reveal = (m, per, u) => {
    const k = Math.round(clamp(u) * out.segs);
    m.geometry.setDrawRange(0, k * per);
    m.visible = k > 0;
  };
  return out;
}

// Resample a smooth curve through control points every `step` units.
export function smoothPath(ctrl, step = 1, closed = false) {
  const curve = new THREE.CatmullRomCurve3(ctrl, closed, "centripetal");
  const n = Math.max(2, Math.ceil(curve.getLength() / step));
  return curve.getSpacedPoints(n);
}
