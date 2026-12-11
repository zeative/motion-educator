// The camel: a one-humped dromedary built from primitives, and what the X-ray finds inside it.
// Camel-local frame: origin on the ground under the middle of the body, +z forward, +y up, +x the camel's left.
// setPose(p) places every part from a plain object, so the camel at any moment depends on time only.
//
// Skin parts use toon(..., { skin: true }): under the X-ray they turn to ghost and slide back behind what is
// inside. Glow parts (glow()) exist only inside the X-ray: the sand shields, the mouth papillae, the fat in the
// hump, the oval blood cells in the neck vein and the heat in the body.
import * as THREE from "three";
import { toon, glow, mesh, blob, shared } from "./core.js";

export const CAM = {
  coat: 0xc4834a, coatFar: 0xa66d3d, muzzle: 0xe4b47e, tuft: 0x9c6236, pad: 0x8a5a34, nostril: 0x4a2e1e,
  eye: 0xfbf4e6, iris: 0x3a2618, lash: 0x3a2a1f, ear: 0xa8693c, callus: 0x8a5a36,
  xray: 0x5ce1e6, xrayHi: 0xb6fbff, fat: 0x7fe9ec, blood: 0xff6f7d, heat: 0xff8a3d, sweat: 0x7fd0ec,
};

// Walking is a pace: the two legs on one side move together. A leg is on the ground for 60% of its cycle, so
// twice a cycle all four feet are down; STOP(n) is such a moment, where the camel can stand still mid-stride.
export const GAIT = { S: 1.3, duty: 0.6, lift: 0.17 };
export const STOP = (n) => (n + 0.05) * GAIT.S;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const tA = new THREE.Vector3(), tB = new THREE.Vector3();

// a unit cylinder from y = 0 to y = 1, placed between two points
function rodGeo(r0, r1, seg = 12) {
  const g = new THREE.CylinderGeometry(r1, r0, 1, seg, 1, true);
  g.translate(0, 0.5, 0);
  return g;
}
function placeRod(m, a, b) {
  tA.subVectors(b, a);
  const len = tA.length();
  m.position.copy(a);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(Y, tA.divideScalar(len));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}
const ball = (r, mat, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7))), mat);
function ell(rx, ry, rz, mat, seg = 24) {
  const m = ball(1, mat, seg);
  m.scale.set(rx, ry, rz);
  return m;
}

// Two-bone reach: the knee for a hip at H and a foot at F, bending toward `bend`.
function knee(H, F, a, b, bend) {
  const d = tA.subVectors(F, H);
  let L = d.length();
  const u = d.clone().divideScalar(Math.max(L, 1e-6));
  L = Math.min(L, a + b - 1e-3);
  const cosA = THREE.MathUtils.clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  const w = bend.clone().addScaledVector(u, -bend.dot(u)).normalize();
  return H.clone().addScaledVector(u, a * cosA).addScaledVector(w, a * sinA);
}

// Where a foot is, given the distance walked d: z is a distance along the path, y its lift.
export function footAt(d, phi, o) {
  const S = GAIT.S, u = d / S + phi, n = Math.floor(u), f = u - n;
  const P = (n + 0.3 - phi) * S + o;
  if (f < GAIT.duty) return { z: P, y: 0, planted: true, n };
  const s = (f - GAIT.duty) / (1 - GAIT.duty);
  const e = s * s * (3 - 2 * s);
  return { z: P + S * e, y: GAIT.lift * Math.sin(Math.PI * s), planted: false, n };
}

// A tube along a list of points whose rings are rebuilt every frame (the neck, the gullet, the vein).
function liveTube(nL, nR, mat, { a0 = 0, a1 = Math.PI * 2 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((nL + 1) * (nR + 1) * 3);
  const uv = new Float32Array((nL + 1) * (nR + 1) * 2);
  const idx = [];
  for (let i = 0; i < nL; i++) for (let j = 0; j < nR; j++) {
    const a = i * (nR + 1) + j, b = a + nR + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geo.setIndex(idx);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const m = mesh(geo, mat);
  const C = V(0, 0, 0), T = V(0, 0, 0), Bn = V(0, 0, 0), Nn = V(0, 0, 0), side = V(1, 0, 0);
  // pts: Vector3 list (nL + 1), r(i) radius, off(i) -> [along side, along normal]
  m.userData.set = (pts, r, off = () => [0, 0]) => {
    for (let i = 0; i <= nL; i++) {
      C.copy(pts[i]);
      T.subVectors(pts[Math.min(nL, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      Bn.copy(side).addScaledVector(T, -side.dot(T)).normalize();
      Nn.crossVectors(Bn, T).normalize();
      const [os, on] = off(i);
      C.addScaledVector(Bn, os).addScaledVector(Nn, on);
      const ri = r(i);
      for (let j = 0; j <= nR; j++) {
        const a = a0 + (a1 - a0) * (j / nR);
        const k = (i * (nR + 1) + j) * 3;
        pos[k] = C.x + ri * (Math.cos(a) * Bn.x + Math.sin(a) * Nn.x);
        pos[k + 1] = C.y + ri * (Math.cos(a) * Bn.y + Math.sin(a) * Nn.y);
        pos[k + 2] = C.z + ri * (Math.cos(a) * Bn.z + Math.sin(a) * Nn.z);
        uv[(i * (nR + 1) + j) * 2] = j / nR;
        uv[(i * (nR + 1) + j) * 2 + 1] = i / nL;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return m;
}
const bez = (p0, p1, p2, p3, u) => {
  const v = 1 - u;
  return V(0, 0, 0).addScaledVector(p0, v * v * v).addScaledVector(p1, 3 * v * v * u).addScaledVector(p2, 3 * v * u * u).addScaledVector(p3, u * u * u);
};

// where the neck leaves the chest (body space) and where it enters the head (head space)
const NECK_BASE = V(0, 1.6, 0.62);
const NECK_HEAD = V(0, -0.07, -0.07);
const NECK_IN = V(0, 0.72, 0.69).normalize();   // the neck runs up and forward into the head
export const HEAD_REST = { pos: [0, 2.16, 1.42], pitch: 0.12, yaw: 0, roll: 0 };
const NL = 22;

export function buildCamel(scene) {
  const S = { skin: true };
  const coat = toon(CAM.coat, S), coatFar = toon(CAM.coatFar, S), muzzleM = toon(CAM.muzzle, S), tuftM = toon(CAM.tuft, S);
  const padM = toon(CAM.pad, S), nostrilM = toon(CAM.nostril, S), eyeM = toon(CAM.eye, S), irisM = toon(CAM.iris, S);
  const lashM = toon(CAM.lash, S), earM = toon(CAM.ear, S), callusM = toon(CAM.callus, S);
  const hiM = toon(0xffffff, { flat: true, skin: true });
  const gx = glow(CAM.xray), gxHi = glow(CAM.xrayHi), gFat = glow(CAM.fat), gBlood = glow(CAM.blood), gHeat = glow(CAM.heat);
  const gThroat = glow(0x2fb6c4), gVein = glow(0x37c3cf), gThorn = glow(0xfff1c9);
  const sweatM = toon(CAM.sweat);

  const root = new THREE.Group();
  scene.add(root);
  const shadow = blob(1.25, 1.7, 0.26);
  shadow.position.y = 0.02;
  root.add(shadow);

  // ---- body: torso, chest, rump, belly, the hump, the tail ----
  const body = new THREE.Group();
  root.add(body);
  const torso = ell(0.37, 0.42, 0.86, coat, 32);
  torso.position.set(0, 1.47, 0);
  const chest = ell(0.34, 0.39, 0.42, coat);
  chest.position.set(0, 1.45, 0.5);
  const rump = ell(0.35, 0.41, 0.4, coat);
  rump.position.set(0, 1.5, -0.55);
  const withers = ell(0.2, 0.2, 0.3, coat);
  withers.position.set(0, 1.74, 0.42);
  body.add(torso, chest, rump, withers);

  const humpG = new THREE.Group();
  humpG.position.set(0, 1.72, -0.04);
  body.add(humpG);
  const hump = ell(0.3, 0.44, 0.45, coat, 32);
  hump.position.y = 0.05;
  humpG.add(hump);
  // fat lobes, packed in the hump
  const fat = new THREE.Group();
  humpG.add(fat);
  [[0, 0.2, 0, 0.17], [0.09, 0.06, 0.18, 0.13], [-0.09, 0.06, 0.18, 0.12], [0.09, 0.05, -0.18, 0.13], [-0.08, 0.07, -0.17, 0.12],
   [0, 0.33, 0.1, 0.11], [0, 0.31, -0.11, 0.11], [0.12, -0.04, 0, 0.12], [-0.12, -0.03, 0.01, 0.11]].forEach(([x, y, z, r]) => {
    const m = ball(r, gFat, 16);
    m.position.set(x, y, z);
    m.userData.p = [x, y, z];
    fat.add(m);
  });

  const tail = mesh(rodGeo(0.032, 0.022, 8), coat);
  const tailTuft = ell(0.045, 0.09, 0.04, tuftM, 12);
  root.add(tail, tailTuft);

  // the heat inside the body
  const heat = ell(0.26, 0.28, 0.66, gHeat, 28);
  heat.position.set(0, 1.47, -0.02);
  body.add(heat);

  // sweat (the instinct): drops that run down the flank
  const sweat = [];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const d = ball(0.03, sweatM, 10);
    const tip = mesh(new THREE.ConeGeometry(0.021, 0.04, 8), sweatM);
    tip.position.y = 0.035;
    g.add(d, tip);
    g.userData = { a: 0.35 + 0.9 * ((i * 0.618) % 1), z: -0.6 + 1.2 * ((i * 0.377) % 1), ph: (i * 0.29) % 1 };
    g.visible = false;
    body.add(g);
    sweat.push(g);
  }

  // ---- legs ----
  const legs = [];
  const LEG = [
    { id: "FL", hip: V(0.2, 1.3, 0.56), side: 1, front: true },
    { id: "FR", hip: V(-0.2, 1.3, 0.56), side: -1, front: true },
    { id: "HL", hip: V(0.2, 1.32, -0.6), side: 1, front: false },
    { id: "HR", hip: V(-0.2, 1.32, -0.6), side: -1, front: false },
  ];
  for (const L of LEG) {
    const m = L.side > 0 ? coat : coatFar;
    const top = L.front ? ell(0.13, 0.26, 0.16, m) : ell(0.15, 0.3, 0.22, m);
    const upper = mesh(L.front ? rodGeo(0.085, 0.056) : rodGeo(0.12, 0.058), m);
    const lower = mesh(rodGeo(0.05, 0.042), m);
    const kneeB = ball(L.front ? 0.06 : 0.055, m, 14);
    const callus = ell(0.045, 0.05, 0.02, callusM, 12);
    const ankle = ball(0.048, m, 12);
    const pad = ell(0.095, 0.045, 0.12, padM, 18);
    const toes = [ball(0.042, padM, 10), ball(0.042, padM, 10)];
    root.add(top, upper, lower, kneeB, callus, ankle, pad, ...toes);
    legs.push({ ...L, top, upper, lower, kneeB, callus, ankle, pad, toes, a: L.front ? 0.66 : 0.66, b: 0.62 });
  }

  // ---- neck: skin, gullet and the vein, all rebuilt along one curve ----
  const neck = liveTube(NL, 18, coat);
  const throat = liveTube(NL, 10, gThroat);
  const vein = liveTube(NL, 12, gVein, { a0: Math.PI * 0.5, a1: Math.PI * 1.5 });   // a half-pipe, open toward +x
  root.add(neck, throat, vein);
  const cells = [];
  for (let i = 0; i < 16; i++) {
    const c = ell(0.026, 0.012, 0.018, gBlood, 14);
    root.add(c);
    cells.push(c);
  }
  // the swallowed thorn is drawn over the gullet it slides down, or the glowing tube would hide it
  const thorn = mesh(new THREE.ConeGeometry(0.026, 0.2, 8), gThorn);
  gThorn.depthTest = false;
  thorn.renderOrder = 10;
  root.add(thorn);

  // ---- head ----
  const head = new THREE.Group();
  root.add(head);
  const skull = ell(0.13, 0.135, 0.165, coat, 28);
  skull.position.set(0, 0.02, 0);
  const cheek = ell(0.12, 0.11, 0.14, coat);
  cheek.position.set(0, -0.04, 0.08);
  const muzzle = ell(0.1, 0.1, 0.2, muzzleM, 28);
  muzzle.position.set(0, -0.045, 0.2);
  const lipU = [ball(0.053, muzzleM, 16), ball(0.053, muzzleM, 16)];
  lipU[0].position.set(0.037, -0.088, 0.335);
  lipU[1].position.set(-0.037, -0.088, 0.335);
  const tuft = new THREE.Group();
  [[0, 0.15, 0.02, 0.05], [0.04, 0.14, -0.03, 0.042], [-0.04, 0.14, -0.03, 0.042], [0, 0.135, 0.07, 0.038]].forEach(([x, y, z, r]) => {
    const b = ball(r, tuftM, 12);
    b.position.set(x, y, z);
    tuft.add(b);
  });
  head.add(skull, cheek, muzzle, ...lipU, tuft);
  // jaw: hinged under the cheek, it chews side to side
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.085, 0.04);
  const jawM = ell(0.078, 0.045, 0.17, muzzleM, 20);
  jawM.position.set(0, -0.02, 0.15);
  const lipL = ell(0.05, 0.035, 0.05, muzzleM, 14);
  lipL.position.set(0, -0.02, 0.29);
  jaw.add(jawM, lipL);
  head.add(jaw);
  // ears
  const ears = [1, -1].map((s) => {
    const e = mesh(new THREE.ConeGeometry(0.036, 0.1, 10), earM);
    e.position.set(0.085 * s, 0.13, -0.08);
    e.rotation.set(-0.5, 0, -0.75 * s);
    head.add(e);
    return e;
  });
  // nostrils: slits on top of the muzzle, and the muscle flaps that close them (glow)
  const nostrils = [1, -1].map((s) => {
    const n = ell(0.011, 0.03, 0.022, nostrilM, 12);
    n.position.set(0.042 * s, -0.005, 0.36);
    n.rotation.set(-0.5, 0.35 * s, 0.55 * s);
    head.add(n);
    const flaps = [-1, 1].map((k) => {
      const f = ell(0.012, 0.034, 0.024, gx, 12);
      f.rotation.copy(n.rotation);
      f.userData = { s, k };
      head.add(f);
      return f;
    });
    return { n, flaps, base: n.position.clone() };
  });
  // eyes: high on the sides, a sleepy upper lid, long lashes
  const eyes = [1, -1].map((s) => {
    const frame = new THREE.Group();
    frame.position.set(0.112 * s, 0.05, 0.05);
    const gaze = V(1 * s, 0.12, 0.62).normalize();
    frame.lookAt(frame.position.clone().add(gaze));   // a group's lookAt points its +z at the target
    head.add(frame);
    const white = ball(0.048, eyeM, 20);
    const iris = ell(0.034, 0.036, 0.016, irisM, 16);
    iris.position.z = 0.04;
    const hl = ball(0.009, hiM, 8);
    hl.position.set(0.008 * s, 0.014, 0.056);
    frame.add(white, iris, hl);
    const lidPivot = new THREE.Group();
    frame.add(lidPivot);
    const lid = mesh(new THREE.SphereGeometry(0.054, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), coat);
    lidPivot.add(lid);
    const lashes = [];
    const glowLashes = [];
    for (let i = 0; i < 9; i++) {
      const psi = -1.05 + (2.1 * i) / 8;
      for (const row of [0, 1]) {
        const isGlow = true;
        const r0 = 0.054 + row * 0.004;
        const base = V(Math.sin(psi) * r0, -0.004 - row * 0.008, Math.cos(psi) * r0);
        const dir = V(Math.sin(psi), 0.55 + row * 0.25, Math.cos(psi)).normalize();
        const len = 0.062 - Math.abs(psi) * 0.018 - row * 0.012;
        if (row === 0) {
          const l = mesh(rodGeo(0.0055, 0.0018, 5), lashM);
          placeRod(l, base, base.clone().addScaledVector(dir, len));
          lidPivot.add(l);
          lashes.push(l);
        }
        if (isGlow) {
          const gl = mesh(rodGeo(0.0065, 0.0025, 5), row ? gxHi : gx);
          placeRod(gl, base, base.clone().addScaledVector(dir, len));
          lidPivot.add(gl);
          glowLashes.push(gl);
        }
      }
    }
    // the third eyelid: a clear sheet that wipes across the eye from the inner corner (toward the muzzle)
    const inner = Math.sign(V(1, 0, 0).applyQuaternion(frame.quaternion).z) || 1;
    const third = new THREE.Group();
    third.position.x = 0.04 * inner;
    frame.add(third);
    const capGeo = new THREE.SphereGeometry(0.0515, 20, 8, 0, Math.PI * 2, 0, 0.95);
    capGeo.rotateX(Math.PI / 2);
    const cap = mesh(capGeo, gxHi);
    cap.position.x = -0.04 * inner;
    third.add(cap);
    return { s, frame, lidPivot, lid, lashes, glowLashes, third, white, iris };
  });
  // inside the mouth: rows of cone-shaped papillae pointing back toward the throat, and leathery lips
  const papillae = new THREE.Group();
  head.add(papillae);
  for (const s of [1, -1]) for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const c = mesh(new THREE.ConeGeometry(0.0115, 0.042, 8), gx);
    const z = 0.31 - i * 0.045, y = -0.055 - row * 0.042, x = s * (0.058 - row * 0.008 - i * 0.002);
    c.position.set(x, y, z);
    // tip points back (−z) and a little inward
    c.quaternion.setFromUnitVectors(Y, V(-s * 0.35, row ? 0.15 : -0.1, -1).normalize());
    papillae.add(c);
  }
  const lipsGlow = new THREE.Group();
  head.add(lipsGlow);
  const gLip = glow(0x7fd8de);
  [[0.037, -0.088, 0.338, 0.05], [-0.037, -0.088, 0.338, 0.05]].forEach(([x, y, z, r]) => {
    const b = ball(r, gLip, 16);
    b.position.set(x, y, z);
    lipsGlow.add(b);
  });
  const lipLGlow = ell(0.048, 0.033, 0.048, gLip, 14);
  jaw.add(lipLGlow);
  lipLGlow.position.copy(lipL.position);
  const mouthThroat = mesh(rodGeo(0.034, 0.03, 10), gThroat);
  head.add(mouthThroat);
  placeRod(mouthThroat, V(0, -0.075, 0.3), NECK_HEAD.clone().add(V(0, 0.0, 0.02)));

  // ---- groups of glow structures, switched on loop by loop ----
  const X = {
    shields: [...nostrils.flatMap((n) => n.flaps), ...eyes.flatMap((e) => [...e.glowLashes, e.third])],
    spikes: [papillae, lipsGlow, lipLGlow, mouthThroat, throat, thorn],
    fuel: [fat],
    blood: [vein, ...cells],
    heat: [heat],
  };

  // ---- the pose ----
  const tmp = new THREE.Matrix4();
  const neckPts = Array.from({ length: NL + 1 }, () => V(0, 0, 0));
  const P = {};

  function setPose(p) {
    Object.assign(P, p);
    const d = p.dist ?? 0;
    const walk = p.walk ?? 0;
    root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    root.rotation.set(0, p.heading ?? 0, 0);
    shared.uFloor.value = p.y ?? 0;

    // body rock: a pacing camel rolls toward the side whose feet are down
    const ph = (d / GAIT.S) * Math.PI * 2;
    body.position.set(0, -0.03 * walk * (0.5 - 0.5 * Math.cos(2 * ph)) + (p.bodyDrop ?? 0), 0);
    body.rotation.set(0, 0, 0.045 * walk * Math.sin(ph - 0.4));
    body.updateMatrix();
    const B = body.matrix;

    // hump: sags and flops as the fat is burned
    const sag = p.sag ?? 0;
    hump.scale.set(0.3 * (1 + 0.12 * sag), 0.44 * (1 - 0.5 * sag), 0.45 * (1 + 0.05 * sag));
    hump.position.y = 0.05 - 0.17 * sag;
    humpG.rotation.set(0, 0, 0.32 * sag);
    const fatAmt = p.fat ?? 1;
    fat.children.forEach((m, i) => {
      const [x, y, z] = m.userData.p;
      m.position.set(x, y * (1 - 0.5 * sag) - 0.12 * sag, z);
      m.scale.setScalar(Math.max(1e-3, fatAmt * (1 - 0.25 * sag) * (1 + 0.04 * Math.sin((p.t ?? 0) * 3 + i))));
    });

    // heat: from cool amber to hot orange
    const hk = p.heat ?? 0;
    gHeat.uniforms.uColor.value.setHex(0xffc66b).lerp(new THREE.Color(0xff5a1f), hk);
    gHeat.uniforms.uLift.value = 0.08 * hk + 0.04 * Math.sin((p.t ?? 0) * 6) * (p.heatPulse ?? 0);
    heat.scale.set(0.26 * (0.55 + 0.45 * hk), 0.28 * (0.55 + 0.45 * hk), 0.66 * (0.6 + 0.4 * hk));

    // sweat
    const sw = p.sweat ?? 0;
    sweat.forEach((g, i) => {
      const { a, z, ph: q } = g.userData;
      const u = ((p.t ?? 0) * 0.55 + q) % 1;
      const k = sw * Math.min(1, u * 5) * Math.min(1, (1 - u) * 4);
      g.visible = k > 0.02;
      const ang = a;   // angle round the flank, from the top
      const yy = 1.47 + 0.42 * Math.cos(ang) - 0.25 * u;
      const xx = 0.37 * Math.sin(ang) + 0.012;
      g.position.set(xx, yy, z);
      g.scale.setScalar(Math.max(1e-3, k));
    });

    // tail
    const tb = V(0, 1.62, -0.88).applyMatrix4(B);
    const sw2 = Math.sin((p.t ?? 0) * 2.1) * 0.12 + Math.sin(ph) * 0.05 * walk;
    const te = tb.clone().add(V(sw2 * 0.4, -0.5, -0.1));
    placeRod(tail, tb, te);
    tailTuft.position.copy(te);
    tailTuft.rotation.set(0, 0, sw2);

    // legs
    for (const L of legs) {
      const phi = L.side > 0 ? 0 : 0.5;
      const f = footAt(d, phi, L.hip.z);
      const F = V(L.hip.x * 1.02, 0.07 + f.y, f.z - d);
      const H = L.hip.clone().applyMatrix4(B);
      const bend = L.front ? V(0, 0, 1) : V(0, -0.1, -1);
      const K = knee(H, F, L.a, L.b, bend);
      L.top.position.copy(H).add(V(0, 0.1, 0));
      placeRod(L.upper, H, K);
      placeRod(L.lower, K, F);
      L.kneeB.position.copy(K);
      const fwd = V(0, 0, 1);
      L.callus.position.copy(K).addScaledVector(L.front ? fwd : fwd.clone().negate(), 0.045);
      L.ankle.position.copy(F);
      // the pad stays flat on the ground and tips up a little as the foot lifts
      const tilt = f.planted ? 0 : -0.5 * (f.y / GAIT.lift);
      L.pad.position.set(F.x, F.y - 0.032, F.z + 0.035);
      L.pad.rotation.set(tilt, 0, 0);
      L.toes.forEach((t, i) => t.position.set(F.x + (i ? -0.035 : 0.035), F.y - 0.035, F.z + 0.12 + tilt * 0.05));
    }

    // head
    const hp = p.head ?? HEAD_REST;
    head.position.set(...hp.pos);
    head.position.y += body.position.y + 0.02 * walk * Math.sin(2 * ph + 1.2);
    head.position.z += 0.03 * walk * Math.sin(2 * ph);
    head.rotation.set(hp.pitch ?? 0, hp.yaw ?? 0, hp.roll ?? 0, "YXZ");
    head.updateMatrix();

    // neck curve: chest → down and forward → up into the back of the head
    const p0 = NECK_BASE.clone().applyMatrix4(B);
    const p3 = NECK_HEAD.clone().applyMatrix4(head.matrix);
    const inDir = NECK_IN.clone().applyQuaternion(head.quaternion);
    const reach = p3.distanceTo(p0);
    const p1 = p0.clone().add(V(0, -0.22, 0.42).multiplyScalar(Math.min(1.25, reach / 1.0)));
    const p2 = p3.clone().addScaledVector(inDir, -0.42 * Math.min(1.3, reach / 1.0));
    for (let i = 0; i <= NL; i++) neckPts[i].copy(bez(p0, p1, p2, p3, i / NL));
    const gulp = p.gulp ?? -1;   // 0..1: a swallow bulge travels down the neck
    neck.userData.set(neckPts, (i) => {
      const u = i / NL;
      let r = THREE.MathUtils.lerp(0.21, 0.092, Math.pow(u, 0.65));
      if (gulp >= 0) r += 0.035 * Math.exp(-Math.pow((u - (1 - gulp)) / 0.07, 2));
      return r;
    });
    throat.userData.set(neckPts, (i) => 0.032 + 0.01 * (gulp >= 0 ? Math.exp(-Math.pow((i / NL - (1 - gulp)) / 0.07, 2)) : 0), (i) => [0, 0.03 * (1 - i / NL)]);
    const veinR = 0.05;
    vein.userData.set(neckPts, () => veinR, (i) => [THREE.MathUtils.lerp(0.11, 0.035, i / NL), -0.02]);

    // blood cells drift up the vein; they swell (and stay whole) when the water arrives
    const flow = p.flow ?? 0, swell = p.swell ?? 0, squeeze = p.squeeze ?? 0;
    cells.forEach((c, i) => {
      const u = ((i / cells.length + flow) % 1 + 1) % 1;
      const fi = u * NL, i0 = Math.min(NL - 1, Math.floor(fi)), k = fi - i0;
      const C = neckPts[i0].clone().lerp(neckPts[i0 + 1], k);
      const T = neckPts[i0 + 1].clone().sub(neckPts[i0]).normalize();
      const side = V(1, 0, 0).addScaledVector(T, -T.x).normalize();
      const N = new THREE.Vector3().crossVectors(side, T);
      const wob = Math.sin(i * 2.3) * 0.016;
      C.addScaledVector(side, THREE.MathUtils.lerp(0.11, 0.035, u) - 0.012).addScaledVector(N, -0.02 + wob);
      c.position.copy(C);
      c.quaternion.setFromUnitVectors(V(0, 0, 1), T);
      c.rotateZ(i * 1.1);
      const sc = 1 + swell * 1.0;
      c.scale.set(0.026 * sc * (1 - 0.25 * squeeze), 0.012 * sc * (1 + 0.3 * swell), 0.018 * sc * (1 + 0.3 * squeeze));
    });

    // a thorn rides down the gullet: mouth → back of the head → down the neck
    const th = p.thorn ?? -1;
    thorn.visible = th >= 0 && th <= 1;
    if (thorn.visible) {
      const mouthA = V(0, -0.07, 0.3).applyMatrix4(head.matrix), mouthB = NECK_HEAD.clone().applyMatrix4(head.matrix);
      let pos, dir;
      if (th < 0.25) {
        const u = th / 0.25;
        pos = mouthA.clone().lerp(mouthB, u);
        dir = mouthB.clone().sub(mouthA).normalize();
      } else {
        const u = 1 - (th - 0.25) / 0.75;   // neckPts run chest → head
        const fi = u * NL, i0 = Math.min(NL - 1, Math.floor(fi));
        pos = neckPts[i0].clone().lerp(neckPts[i0 + 1], fi - i0);
        dir = neckPts[i0].clone().sub(neckPts[i0 + 1]).normalize();
      }
      thorn.position.copy(pos);
      thorn.quaternion.setFromUnitVectors(Y, dir);
    }

    // jaw and lips: chewing grinds side to side
    const chew = p.chew ?? 0, ct = (p.t ?? 0) * 2 * Math.PI * 1.6;
    jaw.rotation.set(0.05 + chew * (0.1 + 0.08 * Math.sin(ct)) + (p.jawOpen ?? 0), chew * 0.1 * Math.sin(ct + 1.2), 0);
    jaw.position.x = chew * 0.012 * Math.sin(ct + 1.2);
    lipU.forEach((l, i) => (l.position.y = -0.088 + chew * 0.006 * Math.sin(ct + i * 2)));

    // nostrils close to slits
    const nc = p.nostril ?? 0;
    nostrils.forEach(({ n, flaps, base }) => {
      n.scale.set(0.011 * (1 - 0.85 * nc), 0.03 * (1 - 0.25 * nc), 0.022);
      flaps.forEach((f) => {
        const { s, k } = f.userData;
        const off = V(k * (0.02 - 0.009 * nc), 0, 0).applyEuler(n.rotation);
        f.position.copy(base).add(off).add(V(0, -0.004, -0.008));
        f.scale.set(0.012 * (1 + 0.5 * nc), 0.034, 0.024);
      });
    });

    // eyes: blink, the lid droops, the third eyelid wipes
    const blink = p.blink ?? 0;     // 0 open, 1 shut
    const droop = p.droop ?? 0.32;
    eyes.forEach((e) => {
      e.lidPivot.rotation.x = THREE.MathUtils.lerp(-droop, 1.45, blink);
      const w = p.wipe ?? 0;        // 0..1 sheet across
      e.third.visible = w > 0.01;
      e.third.scale.set(Math.max(1e-3, w), 1, 1);
    });
    ears.forEach((e, i) => (e.rotation.x = -0.5 + (p.earsBack ?? 0) * 0.7 + 0.06 * Math.sin((p.t ?? 0) * 1.3 + i)));

    // which structures exist this moment
    const show = p.show ?? {};
    for (const k of Object.keys(X)) X[k].forEach((o) => { if (o !== thorn) o.visible = !!show[k]; });
    if (!show.spikes) thorn.visible = false;
    root.updateMatrixWorld(true);
  }

  // a point in camel space → world (after setPose)
  const toWorld = (x, y, z) => V(x, y, z).applyMatrix4(root.matrixWorld);
  const headWorld = (x, y, z) => V(x, y, z).applyMatrix4(head.matrixWorld);
  const eyeWorld = (s = 1) => eyes.find((e) => e.s === s).frame.getWorldPosition(V(0, 0, 0));
  const neckWorld = (u) => {
    const fi = u * NL, i0 = Math.min(NL - 1, Math.floor(fi));
    return neckPts[i0].clone().lerp(neckPts[i0 + 1], fi - i0).applyMatrix4(root.matrixWorld);
  };
  const humpWorld = () => V(0, 0.25, 0).applyMatrix4(hump.matrixWorld.clone().multiply(tmp.makeScale(1 / hump.scale.x, 1 / hump.scale.y, 1 / hump.scale.z)));

  return { root, body, head, hump, humpG, legs, setPose, toWorld, headWorld, eyeWorld, neckWorld, humpWorld, X, P, coat, eyes };
}
