// The set: a floating block of city ground cut open at the front, its neighbours, trees and sky.
// Units are metres. The ground's top is y = 0; the cut face looks at the camera at z = FRONT.
// The block's layers show on the cut face: topsoil, soft clay, firm rock. Every prop the script adds is built here
// or in tower.js at the start and kept hidden until its cue.
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";

export const FRONT = 25;                       // the cut face of the block
export const BLOCK = { x0: -112, x1: 112, z0: -112, y0: -74 };
export const SOFT = -26;                       // soft clay from -2 down to here, firm rock below
export const PILE_DEEP = -45;                  // piles: 45 m, as deep as a 15-storey building
export const PILE_X = [-20, -12, -4, 4, 12, 20];
export const PILE_R = 1.25;

export const COL = {
  sky: 0xa9d9f2, grass: 0x8cc66d, grassSide: 0x6fa957, plot: 0xd9bb8c, top: 0x6b4a31, clay: 0xc98a52, rock: 0x8f8a9a,
  pile: 0xd8d3c8, cap: 0xb9b2a5, trunk: 0x8a5a3b, crown: 0x5fae5a, crown2: 0x4f9c55, road: 0x6e7380,
  cloud: 0xffffff, storm: 0x6f7787, electrode: 0x8a939c, glow: 0xfff07a,
};

// A box from its min and max corners.
export function boxMM(x0, y0, z0, x1, y1, z1, mat, o) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return mesh(g, mat, o);
}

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

// Texture coordinates from the position itself, so a pattern runs on across neighbouring boxes without a seam.
export function worldUV(g, su = 8, sv = 4) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ny > 0.5) uv.setXY(i, x / su, z / su);
    else if (nx > 0.5) uv.setXY(i, z / su, y / sv);
    else uv.setXY(i, x / su, y / sv);
  }
  uv.needsUpdate = true;
  return g;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Merge several geometries into one (one draw, one id).
export function merge(geoms) {
  const out = new THREE.BufferGeometry();
  let n = 0, idx = 0;
  const parts = geoms.map((g) => (g.index ? g : g));
  const total = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const totalIdx = parts.reduce((a, g) => a + (g.index ? g.index.count : g.attributes.position.count), 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  const hasCol = parts.some((g) => g.attributes.color);
  const col = hasCol ? new Float32Array(total * 3) : null;
  const index = new Uint32Array(totalIdx);
  for (const g of parts) {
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

const windowTex = (wall, glass) => canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  g.fillStyle = glass; g.fillRect(14, 14, 36, 30);
}, true);

export function buildWorld(scene) {
  const R = {};
  const B = BLOCK;

  // ---- the block: grass on top, three layers on the cut face ----
  const grassM = toon(COL.grass);
  const topM = toon(COL.top), clayM = toon(COL.clay), rockM = toon(COL.rock);
  R.grass = boxMM(B.x0, -1.6, B.z0, B.x1, 0, FRONT, grassM);
  scene.add(R.grass);
  scene.add(boxMM(B.x0, -4, B.z0, B.x1, -1.6, FRONT, topM));
  R.clay = boxMM(B.x0, SOFT, B.z0, B.x1, -4, FRONT, clayM);
  scene.add(R.clay);
  R.rock = boxMM(B.x0, B.y0, B.z0, B.x1, SOFT, FRONT, rockM);
  scene.add(R.rock);
  // little stones in the rock and pebbles in the clay, on the cut face
  {
    const r = rng(11), geos = [];
    for (let i = 0; i < 70; i++) {
      const inRock = i < 42;
      const x = B.x0 + 6 + r() * (B.x1 - B.x0 - 12);
      const y = inRock ? lerp(B.y0 + 4, SOFT - 4, r()) : lerp(SOFT + 3, -7, r());
      if (Math.abs(x) < 26 && y > PILE_DEEP - 3) continue; // keep the piles' strip clear
      const s = inRock ? 1.2 + r() * 2.2 : 0.6 + r() * 1.0;
      const g = new THREE.SphereGeometry(s, 10, 6);
      g.scale(1.4, 0.8, 0.35);
      g.translate(x, y, FRONT);
      geos.push(paint(g, inRock ? 0x7a7686 : 0xb07443));
    }
    scene.add(mesh(merge(geos), toon(0xffffff, { vertexColors: true })));
  }

  // ---- the plot: bare earth where the tower will stand ----
  R.plot = boxMM(-34, 0, -34, 34, 0.35, FRONT - 0.6, toon(COL.plot));
  scene.add(R.plot);

  // ---- a road behind, trees and neighbours ----
  scene.add(boxMM(B.x0, 0, -66, B.x1, 0.2, -54, toon(COL.road)));
  {
    const r = rng(5), trunks = [], crowns = [];
    const spots = [[-44, 14], [-56, 18], [-90, 16], [-100, -2], [44, 14], [58, 19], [92, 14], [100, -8], [-44, -42], [46, -42], [-20, -46], [22, -46], [-96, -84], [96, -90]];
    for (const [x, z] of spots) {
      const s = 0.8 + r() * 0.5;
      const t = new THREE.CylinderGeometry(0.9 * s, 1.2 * s, 7 * s, 10);
      t.translate(x, 3.5 * s, z);
      trunks.push(t);
      const c = new THREE.SphereGeometry(5.2 * s, 18, 12);
      c.translate(x, 9.5 * s, z);
      crowns.push(paint(c, r() > 0.5 ? COL.crown : COL.crown2));
      const sh = blob(6.5 * s, 6.5 * s, 0.22);
      sh.position.set(x, 0.05, z);
      scene.add(sh);
    }
    scene.add(mesh(merge(trunks), toon(COL.trunk)));
    scene.add(mesh(merge(crowns), toon(0xffffff, { vertexColors: true })));
  }
  {
    const n = [
      [-74, -30, 30, 30, 72, 0xf0c987, "#f0c987", "#7fb3cf"],
      [-76, 2, 24, 20, 34, 0xe8a07a, "#e8a07a", "#8fbfd8"],
      [72, -36, 32, 30, 96, 0xd9d1e8, "#d9d1e8", "#7aa9c9"],
      [76, 0, 24, 22, 46, 0xa6c8e0, "#a6c8e0", "#5d8fb3"],
      [-40, -88, 30, 24, 128, 0xf2e2c4, "#f2e2c4", "#7fb3cf"],
      [36, -90, 34, 24, 64, 0xe8a07a, "#e8a07a", "#8fbfd8"],
      [-92, -86, 26, 26, 52, 0xa6c8e0, "#a6c8e0", "#5d8fb3"],
      [90, -84, 26, 26, 150, 0xf0c987, "#f0c987", "#7fb3cf"],
    ];
    R.neighbours = [];
    for (const [x, z, w, d, h, , wall, glass] of n) {
      const g = worldUV(new THREE.BoxGeometry(w, h, d).translate(x, h / 2, z), 6, 4);
      const m = mesh(g, toon(0xffffff, { map: windowTex(wall, glass) }));
      scene.add(m);
      const roof = boxMM(x - w / 2 + 2, h, z - d / 2 + 2, x + w / 2 - 2, h + 2.5, z + d / 2 - 2, toon(0xd7d2c8));
      scene.add(roof);
      const sh = blob(w * 0.7, d * 0.7, 0.2);
      sh.position.set(x + 4, 0.05, z + 4);
      scene.add(sh);
      R.neighbours.push(m);
    }
  }

  // ---- sky: soft white clouds far behind ----
  {
    const geos = [];
    const r = rng(9);
    for (const [x, y, z, s] of [[-170, 330, -380, 1.2], [150, 420, -420, 1.5], [10, 520, -460, 1.1], [-250, 520, -460, 1.3], [260, 260, -400, 1.0]]) {
      for (let k = 0; k < 6; k++) {
        const g = new THREE.SphereGeometry((14 + r() * 12) * s, 16, 10);
        g.scale(1.3, 0.8, 0.8);
        g.translate(x + (k - 2.5) * 16 * s, y + (k % 2) * 7 * s - (k === 0 || k === 5 ? 6 * s : 0), z);
        geos.push(g);
      }
    }
    R.clouds = mesh(merge(geos), toon(COL.cloud, { flat: false }));
    scene.add(R.clouds);
  }

  // ---- piles (1): under the tower, on the cut face; grow down from the cap ----
  const pileM = toon(COL.pile);
  R.piles = PILE_X.map((x) => {
    const g = new THREE.CylinderGeometry(PILE_R, PILE_R, 1, 20);
    g.translate(0, -0.5, 0); // hangs from its top
    const m = mesh(g, pileM);
    m.position.set(x, -3.2, FRONT);
    m.visible = false;
    scene.add(m);
    return m;
  });
  R.pileTips = PILE_X.map((x) => {
    const g = new THREE.ConeGeometry(PILE_R, 1.8, 20);
    g.rotateX(Math.PI);
    const m = mesh(g, pileM);
    m.visible = false;
    scene.add(m);
    return m;
  });
  R.cap = boxMM(-26, -3.4, FRONT - 3, 26, -0.2, FRONT + 0.5, toon(COL.cap));
  R.cap.visible = false;
  scene.add(R.cap);

  // ---- lightning rod (2): the underground part of the path: a cable down the cut face to a copper plate ----
  {
    const pts = [[33, 0.3, FRONT - 0.2], [33, -1.5, FRONT + 0.4], [33, -18, FRONT + 0.4]].map((p) => new THREE.Vector3(...p));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), 24, 0.55, 8, false);
    R.earthCable = mesh(g, toon(0x7d858f));
    R.earthCable.visible = false;
    scene.add(R.earthCable);
    R.earthPlate = boxMM(29, -21.5, FRONT - 1, 37, -18, FRONT + 0.8, toon(0xc77b3a));
    R.earthPlate.visible = false;
    scene.add(R.earthPlate);
    R.earthPath = pts;
  }

  return R;
}

const lerp = (a, b, u) => a + (b - a) * u;
