// The set and its props, built from boxes, cylinders, tubes and turned profiles only. Units are centimetres.
// The tank's inside floor is y = 0, its front glass faces the camera at z = +16.
// Every prop the script adds is built at the start and kept hidden until its cue.
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";
import { buildShell } from "./crab.js";

export const TANK = { x0: -36, x1: 36, z0: -16, z1: 16, y0: 0, y1: 36 };
export const SAND_LOW = 2.2, SAND_DEEP = 15;
// the climbing branch's centre line, measured from the sand surface (its top stays under the lid at deep sand)
export const BRANCH_PTS = [[-31, -3, -8], [-24, 4, -9], [-14, 9.5, -10], [-2, 13, -10], [10, 15.5, -9]];

const C = {
  wall: 0xbfe3d4, wallDark: 0xa9d3c2, trim: 0xf3efe6, floor: 0xc58e5c, cabinet: 0xd9b07a, cabinetTop: 0xe6c08d,
  knob: 0x8a6440, frame: 0x26282c, glass: 0xd8f3ee, sand: 0xe9cd92, sandDeep: 0xc99a62, cavity: 0x8d6437,
  dish: 0xb7b0a3, water: 0x8fd3ec, pool: 0x6d93ad, poolWater: 0x4fb4dc, ramp: 0x9c8f7d, mat: 0x3a3d44,
  thermo: 0xf1efe9, pot: 0xc96f45, leaf: 0x5daa5a, leafDark: 0x4a9150, branch: 0x8d5b3b, bag: 0xc9a26f, skin: 0xf2c2a0,
  sleeve: 0x4c79c9,
};

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// A box from its min and max corners.
export function boxMM(x0, y0, z0, x1, y1, z1, mat, o) {
  const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, o);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return m;
}

// A cylinder standing on its base at (x, y, z).
function cyl(rTop, rBot, h, mat, seg = 32) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  g.translate(0, h / 2, 0);
  return mesh(g, mat);
}

// A turned profile (lathe) from [r, y] pairs.
function lathe(points, mat, seg = 40) {
  return mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
}

const sandTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  const r = rng(7);
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h, s = 1 + r() * 2.4;
    g.fillStyle = r() < 0.5 ? "rgba(150,110,60,0.35)" : "rgba(255,250,235,0.6)";
    g.beginPath();
    g.arc(x, y, s, 0, Math.PI * 2);
    g.fill();
  }
});

const deepTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  const r = rng(11);
  for (let i = 0; i < 1400; i++) {
    const x = r() * w, y = r() * h;
    g.strokeStyle = r() < 0.6 ? "rgba(90,55,25,0.45)" : "rgba(255,245,220,0.5)";
    g.lineWidth = 1.5 + r() * 2;
    g.beginPath();
    g.moveTo(x, y);
    const a = r() * Math.PI;
    g.lineTo(x + Math.cos(a) * (4 + r() * 10), y + Math.sin(a) * (4 + r() * 10));
    g.stroke();
  }
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = "rgba(160,120,70,0.35)";
    g.fillRect(r() * w, r() * h, 2, 2);
  }
});

function gardenTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#bfe6f6");
    sky.addColorStop(1, "#e8f7f2");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 7;
    g.strokeStyle = "#2a3a30";
    const r = rng(3);
    // clouds
    g.fillStyle = "#ffffff";
    for (const [cx, cy] of [[260, 170], [720, 120]]) {
      g.beginPath();
      for (let i = 0; i < 4; i++) g.arc(cx + i * 46 - 70, cy + (i % 2) * 10, 44 - (i % 2) * 8, 0, Math.PI * 2);
      g.fill();
    }
    // far hills
    g.fillStyle = "#a6d690";
    g.beginPath();
    g.moveTo(0, 620);
    g.bezierCurveTo(250, 520, 520, 600, 760, 540);
    g.bezierCurveTo(880, 515, 960, 540, 1024, 560);
    g.lineTo(1024, 1024);
    g.lineTo(0, 1024);
    g.fill();
    g.stroke();
    // tree
    g.fillStyle = "#8a6a4a";
    g.fillRect(650, 420, 46, 330);
    g.strokeRect(650, 420, 46, 330);
    g.fillStyle = "#6fbf6a";
    g.beginPath();
    for (const [x, y, rr] of [[673, 360, 130], [580, 420, 95], [770, 430, 100], [673, 470, 105]]) g.arc(x, y, rr, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    for (const [x, y, rr] of [[673, 360, 130], [580, 420, 95], [770, 430, 100], [673, 470, 105]]) {
      g.moveTo(x + rr, y);
      g.arc(x, y, rr, 0, Math.PI * 2);
    }
    g.stroke();
    // fence
    g.fillStyle = "#fbf7ee";
    for (let x = -10; x < w; x += 70) {
      g.beginPath();
      g.moveTo(x, 900);
      g.lineTo(x, 700);
      g.lineTo(x + 24, 676);
      g.lineTo(x + 48, 700);
      g.lineTo(x + 48, 900);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.fillRect(0, 740, w, 28);
    g.strokeRect(-5, 740, w + 10, 28);
    // bushes
    g.fillStyle = "#58a85a";
    for (let x = -40; x < w + 80; x += 150) {
      const rr = 90 + r() * 40;
      g.beginPath();
      g.arc(x, 930, rr, Math.PI, 0);
      g.fill();
      g.stroke();
    }
    g.fillStyle = "#4b9a52";
    g.fillRect(0, 930, w, 100);
  });
}

function pictureTex() {
  return canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = "#f7d99a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4a259";
    g.beginPath();
    g.arc(w * 0.62, h * 0.44, 78, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3c8fbf";
    g.fillRect(0, h * 0.52, w, h);
    g.fillStyle = "#62b3d9";
    for (let y = h * 0.56; y < h; y += 46) {
      g.fillRect(w * 0.1 + (y % 90), y, w * 0.35, 8);
      g.fillRect(w * 0.55 - (y % 70), y + 20, w * 0.3, 8);
    }
    g.fillStyle = "#e9c98e";
    g.beginPath();
    g.ellipse(w * 0.25, h * 0.86, 170, 60, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2a2a2a";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(w * 0.24, h * 0.84);
    g.quadraticCurveTo(w * 0.28, h * 0.6, w * 0.2, h * 0.45);
    g.stroke();
    g.fillStyle = "#3f9a5a";
    for (const a of [-2.6, -1.9, -1.2, -0.5]) {
      g.beginPath();
      g.ellipse(w * 0.2 + Math.cos(a) * 45, h * 0.45 + Math.sin(a) * 22, 55, 14, a, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function matTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#ff8a3d";
    g.lineWidth = 10;
    g.beginPath();
    for (let row = 0; row < 4; row++) {
      const y = 40 + row * 58;
      g.moveTo(30, y);
      for (let x = 30; x <= w - 30; x += 28) g.lineTo(x, y + ((x / 28) % 2 ? 18 : 0));
    }
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(w - 120, h - 60, 100, 40);
  });
}

function barkTex() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = "rgba(70,40,20,0.35)";
      g.lineWidth = 3 + r() * 4;
      const x = r() * w;
      g.beginPath();
      g.moveTo(x, r() * h);
      g.lineTo(x + (r() - 0.5) * 20, r() * h);
      g.stroke();
    }
  });
}

function bagTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6a9c4f";
    g.fillRect(30, 70, w - 60, 110);
    g.fillStyle = "#ffffff";
    g.font = "bold 44px sans-serif";
    g.textAlign = "center";
    g.fillText("COCO", w / 2, 120);
    g.font = "bold 30px sans-serif";
    g.fillText("+ SAND", w / 2, 160);
  });
}

export function buildRoom(scene) {
  const R = {};
  const add = (o, parent = scene) => (parent.add(o), o);

  // ---- room corner ----
  const wallM = toon(C.wall);
  const wallL = toon(C.wallDark);
  const trimM = toon(C.trim);
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(90,50,20,0.35)";
    g.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);
  add(boxMM(-300, -84, -34, 300, -80, 200, toon(C.floor, { map: floorTex })));
  // back wall with a window opening (x -58..-20, y 40..98)
  const WX0 = -58, WX1 = -20, WY0 = 40, WY1 = 98;
  add(boxMM(-64, -80, -36, 300, WY0, -34, wallM));
  add(boxMM(-64, WY1, -36, 300, 260, -34, wallM));
  add(boxMM(-64, WY0, -36, WX0, WY1, -34, wallM));
  add(boxMM(WX1, WY0, -36, 300, WY1, -34, wallM));
  add(boxMM(-66, -80, -36, -64, 260, 200, wallL)); // left wall
  add(boxMM(-64, -80, -34, 300, -72, -33, trimM)); // skirting
  add(boxMM(-64, -80, -34, -63, -72, 200, trimM));
  // window: frame, mullions, sill, the garden behind it
  const winM = toon(0xf6f3ea);
  add(boxMM(WX0 - 2.5, WY0 - 2.5, -35, WX1 + 2.5, WY0, -33, winM));
  add(boxMM(WX0 - 2.5, WY1, -35, WX1 + 2.5, WY1 + 2.5, -33, winM));
  add(boxMM(WX0 - 2.5, WY0, -35, WX0, WY1, -33, winM));
  add(boxMM(WX1, WY0, -35, WX1 + 2.5, WY1, -33, winM));
  add(boxMM((WX0 + WX1) / 2 - 1, WY0, -35.5, (WX0 + WX1) / 2 + 1, WY1, -34.5, winM));
  add(boxMM(WX0, (WY0 + WY1) / 2 - 1, -35.5, WX1, (WY0 + WY1) / 2 + 1, -34.5, winM));
  add(boxMM(WX0 - 5, WY0 - 4, -35, WX1 + 5, WY0 - 1.5, -28, winM)); // sill
  const garden = mesh(new THREE.PlaneGeometry(260, 220), toon(0xffffff, { map: gardenTex(), flat: true }), { ink: false });
  garden.position.set(-40, 70, -110);
  add(garden);
  // picture on the wall
  const picFrame = boxMM(16, 46, -34, 46, 82, -32.6, toon(0x3b3f47));
  add(picFrame);
  const pic = mesh(new THREE.PlaneGeometry(26, 32), toon(0xffffff, { map: pictureTex(), flat: true }), { ink: false });
  pic.position.set(31, 64, -32.5);
  add(pic);

  // ---- cabinet ----
  const cabM = toon(C.cabinet);
  add(boxMM(-56, -5, -31, 52, -2, 20.5, toon(C.cabinetTop)));
  add(boxMM(-55, -80, -31, 51, -5, 18, cabM));
  const doorM = toon(0xe0ba86);
  add(boxMM(-53, -74, 18, -3, -8, 19, doorM));
  add(boxMM(-1, -74, 18, 49, -8, 19, toon(0xe0ba86)));
  const knobM = toon(C.knob);
  for (const x of [-6.5, 2.5]) {
    const k = mesh(new THREE.SphereGeometry(1.1, 16, 12), knobM);
    k.position.set(x, -40, 19.8);
    add(k);
  }
  add(boxMM(-55, -80, 16, 51, -76, 18.5, toon(0xb98f5c))); // plinth

  // plant on the cabinet, right of the tank
  const plant = new THREE.Group();
  plant.add(lathe([[0, 0], [3.4, 0], [4.4, 8], [4.9, 8.6], [4.9, 9.6], [0, 9.6]], toon(C.pot)));
  const soil = cyl(4.3, 4.3, 0.4, toon(0x6b4a2e));
  soil.position.y = 9.2;
  plant.add(soil);
  const leafM = toon(C.leaf), leafM2 = toon(C.leafDark);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const g = new THREE.ConeGeometry(1.1, 16 + (i % 3) * 3, 6);
    g.translate(0, 8, 0);
    const l = mesh(g, i % 2 ? leafM : leafM2);
    l.position.y = 9.4;
    l.rotation.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    plant.add(l);
  }
  plant.position.set(44.5, -2, 4);
  const plantBlob = blob(6, 6, 0.25);
  plantBlob.position.set(44.5, -1.7, 4);
  add(plantBlob);
  add(plant);

  // ---- the tank ----
  const T = TANK;
  const frameM = toon(C.frame);
  const tank = new THREE.Group();
  add(tank);
  // bottom rim and top rim
  tank.add(boxMM(T.x0, -2, T.z0, T.x1, 1, T.z1, frameM));
  tank.add(boxMM(T.x0 - 0.3, T.y1 - 1.6, T.z1 - 1, T.x1 + 0.3, T.y1, T.z1 + 0.3, frameM));
  tank.add(boxMM(T.x0 - 0.3, T.y1 - 1.6, T.z0 - 0.3, T.x1 + 0.3, T.y1, T.z0 + 1, frameM));
  tank.add(boxMM(T.x0 - 0.3, T.y1 - 1.6, T.z0, T.x0 + 1, T.y1, T.z1, frameM));
  tank.add(boxMM(T.x1 - 1, T.y1 - 1.6, T.z0, T.x1 + 0.3, T.y1, T.z1, frameM));
  for (const [x, z] of [[T.x0, T.z0], [T.x1, T.z0], [T.x0, T.z1], [T.x1, T.z1]]) {
    tank.add(boxMM(x - 0.45, 0, z - 0.45, x + 0.45, T.y1, z + 0.45, frameM));
  }
  const tankBlob = blob(44, 22, 0.3);
  tankBlob.position.set(0, -1.85, 0);
  add(tankBlob);
  // glass panes: a faint tint and, on the front, two slanted streaks
  const glassM = toon(C.glass, { opacity: 0.13, flat: true, side: THREE.DoubleSide });
  const panes = [
    [new THREE.PlaneGeometry(T.x1 - T.x0, T.y1), [0, T.y1 / 2, T.z1], 0],
    [new THREE.PlaneGeometry(T.x1 - T.x0, T.y1), [0, T.y1 / 2, T.z0], 0],
    [new THREE.PlaneGeometry(T.z1 - T.z0, T.y1), [T.x0, T.y1 / 2, 0], Math.PI / 2],
    [new THREE.PlaneGeometry(T.z1 - T.z0, T.y1), [T.x1, T.y1 / 2, 0], Math.PI / 2],
  ];
  for (const [g, p, ry] of panes) {
    const m = mesh(g, glassM, { ink: false });
    m.position.set(...p);
    m.rotation.y = ry;
    m.renderOrder = 5;
    tank.add(m);
  }
  const streakM = toon(0xffffff, { opacity: 0.42, flat: true, depthWrite: false });
  R.streaks = [];
  for (const [x, w] of [[-18, 3.2], [-12, 1.4]]) {
    const s = mesh(new THREE.PlaneGeometry(w, 30), streakM, { ink: false });
    s.position.set(x, 19, T.z1 + 0.15);
    s.rotation.z = -0.55;
    s.renderOrder = 6;
    tank.add(s);
    R.streaks.push(s);
  }
  R.glassM = glassM;

  // ---- substrate: a level that can rise, and a front face that can open onto a burrow ----
  const sTex = sandTex();
  sTex.wrapS = sTex.wrapT = THREE.RepeatWrapping;
  sTex.repeat.set(3, 1.5);
  const sandTop = toon(C.sand, { map: sTex });
  const dTex = deepTex();
  dTex.wrapS = dTex.wrapT = THREE.RepeatWrapping;
  const sandSide = toon(0xdcb67a, { map: dTex });
  const sub = new THREE.Group();
  const top = mesh(new THREE.PlaneGeometry(T.x1 - T.x0 - 0.2, T.z1 - T.z0 - 0.2), sandTop);
  top.rotation.x = -Math.PI / 2;
  sub.add(top);
  const sideGeo = new THREE.BoxGeometry(T.x1 - T.x0 - 0.2, 1, T.z1 - T.z0 - 0.4);
  sideGeo.translate(0, -0.5, -0.1);
  // keep only the side and back faces: the top plane and the front shape own the
  // other two, and coplanar duplicates z-fight (ink stairs) or cover the burrow hole
  {
    const idx = Array.from(sideGeo.index.array);
    const keep = [];
    for (let f = 0; f < 6; f++) if (f !== 2 && f !== 3 && f !== 4) keep.push(...idx.slice(f * 6, f * 6 + 6));
    sideGeo.setIndex(keep);
    sideGeo.clearGroups();
  }
  const body = mesh(sideGeo, sandSide);
  sub.add(body);
  add(sub);
  const front = mesh(new THREE.BufferGeometry(), sandSide);
  add(front);
  const cavityM = toon(C.cavity, { side: THREE.BackSide });
  const cavity = mesh(new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), cavityM);
  cavity.rotation.x = -Math.PI / 2; // the open half faces the glass
  add(cavity);
  let frontKey = "";
  R.sand = { level: SAND_LOW, top, body, front, cavity, sandTop, sandSide };
  R.setSand = (level, hole = null) => {
    level = Math.max(0.4, level);
    R.sand.level = level;
    top.position.set(0, level, 0);
    body.scale.set(1, level - 0.4, 1);
    body.position.set(0, level, 0);
    dTex.repeat.set(3, level / 12);
    const key = `${level.toFixed(2)}|${hole ? hole.map((v) => v.toFixed(2)).join(",") : ""}`;
    if (key !== frontKey) {
      frontKey = key;
      const sh = new THREE.Shape();
      sh.moveTo(T.x0 + 0.1, 0.2);
      sh.lineTo(T.x1 - 0.1, 0.2);
      sh.lineTo(T.x1 - 0.1, level);
      sh.lineTo(T.x0 + 0.1, level);
      sh.closePath();
      if (hole && hole[2] > 0.05) {
        const [hx, hy, rx, ry] = hole;
        const p = new THREE.Path();
        p.absellipse(hx, hy, rx, ry, 0, Math.PI * 2, true);
        sh.holes.push(p);
      }
      front.geometry.dispose();
      const g = new THREE.ShapeGeometry(sh, 48);
      const pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - T.x0) / 24, pos.getY(i) / 12);
      front.geometry = g;
    }
    front.position.set(0, 0, T.z1 - 0.3);
    if (hole && hole[2] > 0.05) {
      cavity.visible = true;
      cavity.position.set(hole[0], hole[1], T.z1 - 0.3);
      cavity.scale.set(hole[2], hole[3], Math.min(hole[2], 9));
    } else cavity.visible = false;
  };
  R.setSand(SAND_LOW);

  // ---- bare setup: a small water dish ----
  const dish = new THREE.Group();
  dish.add(lathe([[0, 0], [4.6, 0], [5.4, 1.9], [4.9, 2.1], [4.2, 0.6], [0, 0.6]], toon(C.dish)));
  const dw = cyl(4.5, 4.5, 0.2, toon(C.water, { flat: false }));
  dw.position.y = 1.4;
  dish.add(dw);
  dish.userData.base = [-6, 0, 8];
  R.dish = dish;
  add(dish);

  // ---- 1. glass lid ----
  const lid = new THREE.Group();
  const lidGlass = mesh(new THREE.BoxGeometry(T.x1 - T.x0, 0.5, T.z1 - T.z0), toon(C.glass, { opacity: 0.22, flat: true }), { ink: false });
  lid.add(lidGlass);
  lid.add(boxMM(T.x0, -0.4, T.z1 - 1.4, T.x1, 0.6, T.z1, frameM));
  lid.add(boxMM(T.x0, -0.4, T.z0, T.x1, 0.6, T.z0 + 1.4, frameM));
  lid.add(boxMM(T.x0, -0.4, T.z0, T.x0 + 1.4, 0.6, T.z1, frameM));
  lid.add(boxMM(T.x1 - 1.4, -0.4, T.z0, T.x1, 0.6, T.z1, frameM));
  lid.add(boxMM(-4, 0.5, T.z1 - 3.2, 4, 1.6, T.z1 - 1.6, toon(0x4b4f57)));
  const lidStreak = mesh(new THREE.PlaneGeometry(2.2, 22), streakM, { ink: false });
  lidStreak.rotation.set(-Math.PI / 2, 0, 0.8);
  lidStreak.position.set(-10, 0.32, 0);
  lid.add(lidStreak);
  lid.userData.base = [0, T.y1 + 0.3, 0];
  R.lid = lid;
  add(lid);

  // ---- 2. heat mat (outside the back glass, above the deep substrate line) and thermostat ----
  const mat = new THREE.Group();
  const mt = matTex();
  mat.add(boxMM(-12, -6.5, -0.25, 12, 6.5, 0.25, toon(C.mat, { map: mt })));
  mat.userData.base = [20, 24, T.z0 - 0.75];
  R.mat = mat;
  add(mat);
  const cordM = toon(0x2b2d31);
  const cord = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(8, 19, T.z0 - 0.9), new THREE.Vector3(-2, 10, T.z0 - 2.5), new THREE.Vector3(-30, 1, T.z0 - 3),
    new THREE.Vector3(-42, -1.5, -6), new THREE.Vector3(-45, -1.5, 4),
  ]), 40, 0.35, 8), cordM);
  R.cord = cord;
  add(cord);
  const thermo = new THREE.Group();
  thermo.add(boxMM(-4, 0, -2.5, 4, 7, 2.5, toon(C.thermo)));
  const scr = mesh(new THREE.PlaneGeometry(5.2, 2.6), toon(0x1f2d3a, { flat: true }));
  scr.position.set(0, 4.6, 2.55);
  thermo.add(scr);
  const scrTxt = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = "#1f2d3a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7dff9a";
    g.font = "bold 84px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("80°F", w / 2, h / 2 + 4);
  });
  scr.material.uniforms.uMap.value = scrTxt;
  scr.material.uniforms.uUseMap.value = 1;
  const knob = cyl(0.9, 0.9, 0.8, toon(0xff7a3d), 16);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0, 1.8, 2.5);
  thermo.add(knob);
  thermo.userData.base = [-46, -2, 6];
  thermo.rotation.y = 0.35;
  R.thermo = thermo;
  add(thermo);

  // ---- 3. deep salt water pool with a ramp ----
  const pool = new THREE.Group();
  pool.add(lathe([[0, 0], [7.6, 0], [8.8, 4.6], [8.1, 4.9], [7.0, 0.7], [0, 0.7]], toon(C.pool), 48));
  const pw = cyl(7.8, 7.8, 0.2, toon(C.poolWater));
  pw.position.y = 3.6;
  pool.add(pw);
  const ramp = boxMM(-1.6, -0.2, -2.2, 1.6, 0.6, 7.6, toon(C.ramp));
  ramp.position.set(4.8, 2.5, 0.2);
  ramp.rotation.set(0, Math.PI / 2, 0);
  const rampPivot = new THREE.Group();
  rampPivot.add(ramp);
  ramp.rotation.x = 0;
  ramp.rotation.z = 0;
  pool.add(rampPivot);
  // ramp as a slanted plank from the floor of the pool over the rim
  ramp.position.set(0, 0, 0);
  rampPivot.position.set(5.4, 2.3, 0);
  rampPivot.rotation.set(0, 0, 0.5);
  ramp.geometry = new THREE.BoxGeometry(10, 0.8, 3.4);
  for (let i = 0; i < 4; i++) {
    const p = mesh(new THREE.SphereGeometry(1, 12, 8), toon(i % 2 ? 0xa59a8b : 0x8f8678));
    p.scale.set(1.3, 0.7, 1.1);
    p.position.set(-3 + i * 1.7, 1.1, -3 + (i % 2) * 5);
    pool.add(p);
  }
  pool.userData.base = [-20, 0, -4];
  R.pool = pool;
  R.poolWater = pw;
  add(pool);

  // ---- 4. spare shells, one size up ----
  R.spares = [];
  const spareDefs = [
    { pos: [13, 0, 8], yaw: 2.4, scale: 1.18, col: [0xf3e3c8, 0xd08a5b] },
    { pos: [22, 0, 3], yaw: 0.9, scale: 1.28, col: [0xf6efe2, 0xb98a6a] },
    { pos: [28, 0, 10], yaw: -1.2, scale: 1.1, col: [0xe8d7f0, 0x9c7bb0] },
  ];
  for (const d of spareDefs) {
    const s = buildShell({ scale: d.scale, base: d.col[0], band: d.col[1] });
    s.userData.base = d.pos;
    s.userData.yaw = d.yaw;
    add(s);
    R.spares.push(s);
  }

  // ---- 5. the bag that pours the substrate ----
  const bag = new THREE.Group();
  const bagBody = boxMM(-6, -9, -3, 6, 9, 3, toon(C.bag, { map: bagTex() }));
  bag.add(bagBody);
  bag.add(boxMM(-6, 9, -3, 6, 10.5, 3, toon(0xb38d5c)));
  bag.userData.base = [0, 58, 2];
  R.bag = bag;
  add(bag);
  const streamM = toon(0xc99a62);
  const stream = mesh(new THREE.CylinderGeometry(1.2, 1.6, 1, 12, 1, true), streamM);
  R.stream = stream;
  add(stream);

  // ---- 6. climbing branch ----
  const bTex = barkTex();
  bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping;
  bTex.repeat.set(1, 4);
  const branchM = toon(C.branch, { map: bTex });
  const branch = new THREE.Group();
  const mainCurve = new THREE.CatmullRomCurve3(BRANCH_PTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  branch.add(mesh(new THREE.TubeGeometry(mainCurve, 60, 1.6, 12), branchM));
  const forkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-14, 9.5, -10), new THREE.Vector3(-12, 13, -8), new THREE.Vector3(-13, 16, -6),
  ]);
  branch.add(mesh(new THREE.TubeGeometry(forkCurve, 20, 1.0, 10), branchM));
  const twig = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2, 13, -10), new THREE.Vector3(2, 15.5, -12), new THREE.Vector3(1, 17, -13),
  ]);
  branch.add(mesh(new THREE.TubeGeometry(twig, 16, 0.7, 8), branchM));
  for (const [p, r] of [[mainCurve.getPoint(0), 1.6], [mainCurve.getPoint(1), 1.6], [forkCurve.getPoint(1), 1.0], [twig.getPoint(1), 0.7]]) {
    const cap = mesh(new THREE.SphereGeometry(r, 12, 8), branchM);
    cap.position.copy(p);
    branch.add(cap);
  }
  branch.userData.base = [0, 0, 0];
  branch.userData.curve = mainCurve;
  R.branch = branch;
  add(branch);

  // ---- the hand (the viewer's first instinct) ----
  const hand = new THREE.Group();
  const skinM = toon(C.skin);
  const palm = mesh(new THREE.SphereGeometry(1, 20, 14), skinM);
  palm.scale.set(4.2, 1.8, 4.8);
  hand.add(palm);
  R.fingers = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    const g = new THREE.CapsuleGeometry(0.85, 4.2, 6, 10);
    g.translate(0, -2.6, 0);
    f.add(mesh(g, skinM));
    f.position.set(-3 + i * 2, -0.6, 3.8 - Math.abs(i - 1.5) * 0.5);
    f.rotation.x = 1.25;
    hand.add(f);
    R.fingers.push(f);
  }
  const th = new THREE.Group();
  const tg = new THREE.CapsuleGeometry(1.0, 3.4, 6, 10);
  tg.translate(0, -2.2, 0);
  th.add(mesh(tg, skinM));
  th.position.set(4.2, -0.4, 0.8);
  th.rotation.set(0.6, 0, 0.9);
  hand.add(th);
  const sleeve = mesh(new THREE.CylinderGeometry(3.6, 3.8, 40, 20), toon(C.sleeve));
  sleeve.position.set(0, 1.2, -22);
  sleeve.rotation.x = Math.PI / 2;
  hand.add(sleeve);
  const cuff = mesh(new THREE.CylinderGeometry(3.9, 3.9, 2.2, 20), toon(0xf3efe6));
  cuff.position.set(0, 1.2, -3.2);
  cuff.rotation.x = Math.PI / 2;
  hand.add(cuff);
  R.hand = hand;
  add(hand);

  return R;
}
