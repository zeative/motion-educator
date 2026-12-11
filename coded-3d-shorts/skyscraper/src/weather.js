// Wind streaks, the swirls the wind sheds off the corners, storm clouds and lightning bolts.
// All of it is placed from the time it is given; nothing is remembered between frames.
import * as THREE from "three";
import { toon, mesh } from "./core.js";
import { merge } from "./world.js";
import { polyPath } from "./tower.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export const WIND_SPEED = 95; // metres per second of screen time (cartoon speed)

export function buildWeather(scene) {
  const R = {};
  // ---- streaks: thin white capsules blowing toward +z ----
  const streakM = toon(0xffffff, { flat: true });
  R.streaks = [];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1;
    const high = i >= 18;
    const x0 = high ? -30 + hash(i * 3.1) * 60 : side * (31 + hash(i * 1.7) * 46);
    const y = high ? 412 + hash(i * 5.3) * 28 : 150 + hash(i * 2.9) * 290;
    const len = 20 + hash(i * 7.7) * 22;
    const g = new THREE.CapsuleGeometry(0.75, len, 3, 8);
    g.rotateX(Math.PI / 2);
    const m = mesh(g, streakM);
    m.visible = false;
    scene.add(m);
    R.streaks.push({ m, x0, y, len, phase: hash(i * 9.1) });
  }
  // ---- swirls: a flat spiral, spinning, carried downstream ----
  const swirlGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const th = (i / 90) * Math.PI * 3.6;
      const r = 0.6 + (8.6 * th) / (Math.PI * 3.6);
      pts.push(new THREE.Vector3(Math.cos(th) * r, 0, Math.sin(th) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.85, 6, false);
  })();
  const swirlM = toon(0xf4fbff);
  R.swirls = [];
  for (let i = 0; i < 14; i++) {
    const m = mesh(swirlGeo, swirlM);
    m.visible = false;
    scene.add(m);
    R.swirls.push(m);
  }
  // ---- storm clouds: three dark banks that slide in over the tower ----
  const stormM = toon(0x6f7787);
  R.storm = [];
  const banks = [[-120, 560, -40, 1.25, -1], [110, 585, 10, 1.4, 1], [0, 610, -110, 1.6, -1]];
  banks.forEach(([x, y, z, s, from], b) => {
    const geos = [];
    for (let k = 0; k < 7; k++) {
      const r = (22 + hash(b * 10 + k) * 16) * s;
      const g = new THREE.SphereGeometry(r, 18, 12);
      g.scale(1.35, 0.72, 0.9);
      g.translate((k - 3) * 26 * s, (k % 2) * 9 * s - Math.abs(k - 3) * 4 * s, hash(b * 7 + k) * 30 - 15);
      geos.push(g);
    }
    const m = mesh(merge(geos), stormM);
    m.userData = { home: [x, y, z], from };
    m.visible = false;
    scene.add(m);
    R.storm.push(m);
  });
  // ---- lightning bolts: a zigzag from the cloud to the target, with one short branch ----
  const boltM = toon(0xfff6b0, { flat: true });
  R.makeBolt = (from, to, seed) => {
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const jit = i === 0 || i === n ? 0 : 1;
      pts.push([from[0] + (to[0] - from[0]) * u + jit * (hash(seed + i) - 0.5) * 34, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u + jit * (hash(seed + i * 3.3) - 0.5) * 14]);
    }
    const b0 = pts[3];
    const branch = [b0, [b0[0] + 28 * (hash(seed * 2) - 0.3), b0[1] - 40, b0[2] + 6], [b0[0] + 40 * (hash(seed * 2) - 0.3), b0[1] - 70, b0[2] + 10]];
    const g = merge([
      new THREE.TubeGeometry(polyPath(pts), 90, 1.5, 6, false),
      new THREE.TubeGeometry(polyPath(branch), 30, 0.8, 6, false),
    ]);
    const m = mesh(g, boltM);
    m.visible = false;
    scene.add(m);
    return m;
  };

  // ---- per frame ----
  R.update = ({ st, wind, swirls, storm, bend }) => {
    // wind: 0 none, 1 breeze, 2 typhoon
    R.streaks.forEach((s, i) => {
      s.m.visible = wind > 0.01;
      if (!s.m.visible) return;
      const speed = WIND_SPEED * (0.8 + 0.4 * s.phase) * (wind > 1.5 ? 1.7 : 1);
      const span = 360;
      const z = ((st * speed + s.phase * span) % span) - span / 2;
      // pushed out a little as it passes the tower
      const near = Math.exp(-Math.pow(z / 34, 2)) * clamp(1 - (Math.abs(s.x0) - 24) / 50);
      const x = s.x0 + Math.sign(s.x0 || 1) * 10 * near + bend(s.y) * 0.8 * near;
      s.m.position.set(x, s.y, z);
      s.m.rotation.y = -Math.sign(s.x0 || 1) * near * 0.35 * Math.sin(z / 20);
      const grow = clamp(wind * 1.5);
      s.m.scale.set(grow, grow, grow * (wind > 1.5 ? 1.5 : 1));
    });
    let k = 0;
    for (const w of swirls) {
      if (k >= R.swirls.length) break;
      const age = st - w.t0;
      if (age < 0 || age > w.life) continue;
      const m = R.swirls[k++];
      m.visible = true;
      const u = age / w.life;
      const travel = age * WIND_SPEED * 0.55;
      m.position.set(w.x + w.side * travel * 0.12, w.y, w.z + travel);
      m.rotation.y = w.side * age * 5.5 + w.seed;
      const s = w.size * (u < 0.2 ? smooth(u / 0.2) * 1.08 : 1 - 0.85 * smooth((u - 0.6) / 0.4));
      m.scale.set(w.side * s, s, s);
    }
    for (; k < R.swirls.length; k++) R.swirls[k].visible = false;
    R.storm.forEach((m) => {
      const [x, y, z] = m.userData.home;
      m.visible = storm > 0.001;
      const slide = 1 - smooth(storm);
      m.position.set(x + m.userData.from * 420 * slide, y + 40 * slide, z);
    });
  };
  return R;
}
