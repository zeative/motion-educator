// The hermit crab: a shell with stick legs.
// Crab-local frame: origin on the ground under the body, +z forward, +y up (the local "ground" is y = 0, so the
// same rig walks on sand, glass or bark: only the root's orientation changes).
// A pose is a plain object; setPose(p) places every part from it and nothing else, so a pose depends on time only.
import * as THREE from "three";
import { toon, mesh, blob } from "./core.js";

const Y = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();

// A unit cylinder along +y, height 1, centred: placed between two points by place().
function rod(r0, r1, mat, seg = 10) {
  return mesh(new THREE.CylinderGeometry(r1, r0, 1, seg), mat);
}
function place(m, a, b) {
  tmpA.subVectors(b, a);
  const len = tmpA.length();
  m.position.addVectors(a, b).multiplyScalar(0.5);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(Y, tmpA.divideScalar(len));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}

// ---------- the shell: a turned profile with whorls, a spiral band and a dark opening ----------
function shellBandTex(base, band) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = new THREE.Color(base).getStyle();
  g.fillRect(0, 0, 256, 512);
  g.strokeStyle = new THREE.Color(band).getStyle();
  // helical bands: drawn as slanted stripes that wrap around u
  g.lineWidth = 26;
  for (let i = -6; i < 12; i++) {
    g.beginPath();
    g.moveTo(-20, i * 64);
    g.lineTo(276, i * 64 + 110);
    g.stroke();
  }
  g.lineWidth = 6;
  g.strokeStyle = "rgba(255,255,255,0.55)";
  for (let i = -6; i < 12; i++) {
    g.beginPath();
    g.moveTo(-20, i * 64 + 26);
    g.lineTo(276, i * 64 + 136);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const SHELL_R = 2.9;      // radius of the opening's whorl at scale 1
export const SHELL_AXIS = new THREE.Vector3(0, 0.62, -1).normalize(); // spire: back and up

export function buildShell({ scale = 1, base = 0xf1dcbc, band = 0xc07a48 } = {}) {
  const R0 = SHELL_R, L = 7.6, whorls = 3.2;
  const pts = [];
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const y = (i / n) * L;
    const f = 1 - y / L;
    const w = (y / L) * whorls;
    const bulge = 0.82 + 0.18 * Math.pow(Math.sin(Math.PI * (w % 1)), 0.6);
    let r = R0 * Math.pow(f, 0.85) * bulge;
    if (i === 0) r = R0 * 0.78;
    if (i === 1) r = R0 * 0.95;
    pts.push(new THREE.Vector2(Math.max(r, 0.02), y));
  }
  pts.push(new THREE.Vector2(0, L));
  const geo = new THREE.LatheGeometry(pts, 40);
  const tex = shellBandTex(base, band);
  tex.repeat.set(1, 1);
  const shellM = toon(0xffffff, { map: tex });
  const body = mesh(geo, shellM);
  // the dark opening
  const lip = mesh(new THREE.CircleGeometry(R0 * 0.78, 32), toon(0x3a241c, { flat: true }));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.35;
  const inner = new THREE.Group();
  inner.add(body, lip);
  inner.quaternion.setFromUnitVectors(Y, SHELL_AXIS);
  // shift so the opening's centre sits at the group's origin, slightly forward of the whorl
  const g = new THREE.Group();
  g.add(inner);
  g.scale.setScalar(scale);
  g.userData.shellScale = scale;
  g.userData.material = shellM;
  return g;
}

// ---------- the crab ----------
const COL = {
  body: 0xd2552f, top: 0xe2703e, leg: 0xc9472c, leg2: 0xe57a46, tip: 0x3b2a26, claw: 0x7b4aa2, clawTip: 0xf0a95e,
  stalk: 0xe07a3e, eye: 0x161616, abdomen: 0xeaa58f, pale: 0xf3dccd,
};

export function buildCrab({ skin = false } = {}) {
  const root = new THREE.Group();     // placed in the world
  const bodyG = new THREE.Group();    // moves back into the shell when retracting
  root.add(bodyG);
  const mats = [];
  const M = (c) => {
    const m = toon(skin ? COL.pale : c);
    m.userData.orig = new THREE.Color(skin ? COL.pale : c);
    mats.push(m);
    return m;
  };
  const bodyM = M(COL.body), topM = M(COL.top), legM = M(COL.leg), leg2M = M(COL.leg2), tipM = M(COL.tip);
  const clawM = M(COL.claw), clawTipM = M(COL.clawTip), stalkM = M(COL.stalk), eyeM = M(COL.eye), abdM = M(COL.abdomen);

  // cephalothorax
  const ceph = mesh(new THREE.SphereGeometry(1, 24, 16), bodyM);
  ceph.scale.set(1.55, 1.05, 1.9);
  ceph.position.set(0, 2.5, 1.2);
  bodyG.add(ceph);
  const shield = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), topM);
  shield.scale.set(1.35, 0.75, 1.45);
  shield.position.set(0, 2.85, 1.75);
  bodyG.add(shield);
  // soft abdomen, curling back into the shell (seen only when it is out of the shell)
  const abdCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.5, 0.2), new THREE.Vector3(0, 2.9, -1.8), new THREE.Vector3(-0.3, 4.2, -3.4),
    new THREE.Vector3(-0.8, 5.4, -3.6), new THREE.Vector3(-0.9, 5.9, -2.6),
  ]);
  const abdGeo = new THREE.TubeGeometry(abdCurve, 24, 1, 14);
  {
    // taper the tube toward the tip
    const p = abdGeo.attributes.position;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const seg = Math.floor(i / 15);
      const u = seg / 24;
      const c = abdCurve.getPoint(u);
      tmp.set(p.getX(i), p.getY(i), p.getZ(i)).sub(c);
      tmp.multiplyScalar(1.35 * (1 - u) + 0.35 * u);
      p.setXYZ(i, c.x + tmp.x, c.y + tmp.y, c.z + tmp.z);
    }
    abdGeo.computeVertexNormals();
  }
  const abdomen = mesh(abdGeo, abdM);
  bodyG.add(abdomen);

  // eyestalks and eyes
  const stalks = [];
  for (const s of [1, -1]) {
    const st = new THREE.Group();
    st.position.set(0.55 * s, 3.2, 2.7);
    const g = new THREE.CylinderGeometry(0.22, 0.28, 1.9, 10);
    g.translate(0, 0.95, 0);
    st.add(mesh(g, stalkM));
    const eye = mesh(new THREE.SphereGeometry(0.44, 16, 12), eyeM);
    eye.scale.set(0.9, 1.25, 0.9);
    eye.position.y = 2.05;
    st.add(eye);
    const hl = mesh(new THREE.SphereGeometry(0.12, 8, 6), toon(0xffffff, { flat: true }), { ink: false });
    hl.position.set(0.12 * s, 2.25, 0.3);
    st.add(hl);
    st.rotation.set(0.45, 0, -0.22 * s);
    bodyG.add(st);
    stalks.push(st);
  }
  // antennae: thin tubes, drawn mostly by their ink line
  const antennae = [];
  for (const s of [1, -1]) {
    const a = new THREE.Group();
    a.position.set(0.3 * s, 2.9, 3.0);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.6 * s, 1.4, 1.6), new THREE.Vector3(1.6 * s, 2.0, 3.6), new THREE.Vector3(2.8 * s, 1.6, 5.2),
    ]);
    a.add(mesh(new THREE.TubeGeometry(curve, 20, 0.09, 6), M(COL.leg2)));
    bodyG.add(a);
    antennae.push({ g: a, s });
  }

  // claws: s = +1 is the crab's left (the big purple one)
  const claws = [];
  for (const s of [1, -1]) {
    const big = s === 1;
    const k = big ? 1 : 0.68;
    const arm = rod(0.45 * k, 0.38 * k, clawM);
    const fore = rod(0.42 * k, 0.48 * k, clawM);
    const elbow = mesh(new THREE.SphereGeometry(0.46 * k, 12, 10), clawM);
    const hand = new THREE.Group();
    const palm = mesh(new THREE.SphereGeometry(1, 18, 14), clawM);
    palm.scale.set(1.15 * k, 0.95 * k, 1.55 * k);
    hand.add(palm);
    const fixed = mesh(new THREE.ConeGeometry(0.55 * k, 2.0 * k, 10), clawTipM);
    fixed.rotation.x = Math.PI / 2;
    fixed.position.set(0.1 * s * k, -0.25 * k, 2.0 * k);
    hand.add(fixed);
    const dact = new THREE.Group();
    dact.position.set(-0.2 * s * k, 0.35 * k, 0.9 * k);
    const dm = mesh(new THREE.ConeGeometry(0.45 * k, 2.0 * k, 10), clawTipM);
    dm.rotation.x = Math.PI / 2;
    dm.position.z = 1.0 * k;
    dact.add(dm);
    hand.add(dact);
    bodyG.add(arm, fore, elbow, hand);
    claws.push({ s, k, arm, fore, elbow, hand, dact });
  }

  // walking legs: two per side, each a femur and a tibia with a dark tip
  const legs = [];
  const LEGDEF = [
    { s: 1, hip: [1.25, 2.3, 1.9], foot: [4.3, 0, 3.9], phase: 0.0 },
    { s: -1, hip: [-1.25, 2.3, 1.9], foot: [-4.3, 0, 3.9], phase: 0.5 },
    { s: 1, hip: [1.4, 2.2, 0.9], foot: [4.7, 0, 0.6], phase: 0.5 },
    { s: -1, hip: [-1.4, 2.2, 0.9], foot: [-4.7, 0, 0.6], phase: 0.0 },
  ];
  for (const d of LEGDEF) {
    const fem = rod(0.42, 0.36, legM);
    const tib = rod(0.34, 0.2, leg2M);
    const knee = mesh(new THREE.SphereGeometry(0.4, 10, 8), legM);
    const tip = mesh(new THREE.ConeGeometry(0.2, 0.9, 8), tipM);
    bodyG.add(fem, tib, knee);
    root.add(tip);
    root.attach(fem);
    root.attach(tib);
    root.attach(knee);
    legs.push({ ...d, fem, tib, knee, tip, a: 3.1, b: 3.6 });
  }

  // where a worn shell sits (its opening's centre)
  const mount = new THREE.Group();
  mount.position.set(0, 2.75, 0.15);
  bodyG.add(mount);

  const shadow = blob(4.2, 4.6, 0.32);
  shadow.position.y = 0.12;
  root.add(shadow);

  const footTarget = new THREE.Vector3(), hip = new THREE.Vector3(), kneeP = new THREE.Vector3(), pole = new THREE.Vector3();
  const footEnd = new THREE.Vector3();

  function solve(L, H, F, side, upHint = 1) {
    tmpA.subVectors(F, H);
    let d = tmpA.length();
    const maxd = (L.a + L.b) * 0.995;
    if (d > maxd) {
      tmpA.multiplyScalar(maxd / d);
      F = tmpB.copy(H).add(tmpA);
      d = maxd;
    }
    const dir = tmpA.clone().normalize();
    const along = (L.a * L.a - L.b * L.b + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L.a * L.a - along * along));
    pole.set(side * 0.55, upHint, 0.15);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    kneeP.copy(H).addScaledVector(dir, along).addScaledVector(pole, h);
    place(L.fem, H, kneeP);
    place(L.tib, kneeP, F);
    L.knee.position.copy(kneeP);
    // the dark tip continues the tibia a little
    tmpC.subVectors(F, kneeP).normalize();
    footEnd.copy(F).addScaledVector(tmpC, 0.35);
    L.tip.position.copy(footEnd);
    L.tip.quaternion.setFromUnitVectors(Y, tmpC);
    L.tip.rotateX(Math.PI);
  }

  const crab = {
    root, mount, mats, legs, claws, shadow, abdomen,
    // p: { out, walk, size, claw, reach, pinch, legsUp, dig, pale, t, lean }
    setPose(p) {
      const out = p.out ?? 1;
      const size = p.size ?? 1;
      const t = p.t ?? 0;
      root.scale.setScalar(size);
      // body retracts back into the shell
      const r = 1 - out;
      bodyG.position.set(0, 0.5 * r, -2.4 * r);
      ceph.visible = true;
      // colours: pale when soft after a molt
      const pale = p.pale ?? 0;
      const paleC = new THREE.Color(COL.pale);
      for (const m of mats) m.uniforms.uColor.value.copy(m.userData.orig).lerp(paleC, pale);
      abdomen.visible = !!p.showAbdomen || skin;
      shadow.visible = p.shadow !== false;
      shadow.material.opacity = 0.32 * (p.shadowAmt ?? 1);
      // eyestalks and antennae: a small idle sway that depends on t only
      stalks.forEach((st, i) => {
        st.rotation.set(0.45 + 0.08 * Math.sin(t * 2.1 + i) - 0.5 * r, 0.1 * Math.sin(t * 1.3 + i * 2), (i ? 0.22 : -0.22) + 0.05 * Math.sin(t * 1.7));
        st.scale.setScalar(1 - 0.5 * r);
      });
      antennae.forEach(({ g, s }, i) => {
        g.rotation.set(-0.2 + 0.18 * Math.sin(t * 3.1 + i * 1.7), 0.25 * Math.sin(t * 2.3 + i), 0.1 * s * Math.sin(t * 1.9));
        g.scale.setScalar(1 - 0.6 * r);
      });
      // claws: folded in front of the body; reach pushes them forward, claw raises the big one
      const reach = p.reach ?? 0;
      const raise = p.claw ?? 0;
      const pinch = p.pinch ?? 0;
      for (const c of claws) {
        const sh = new THREE.Vector3(0.95 * c.s, 2.35, 2.35);
        const big = c.s === 1;
        const wrist = new THREE.Vector3(
          (big ? 1.05 : 0.95) * c.s,
          (big ? 1.35 : 1.5) + raise * (big ? 2.2 : 0.6) + reach * 0.9 + 0.12 * Math.sin(t * 2 + c.s),
          (big ? 3.4 : 3.2) + reach * 2.6 + raise * 0.8,
        );
        // retracted: the big claw closes the opening, the small one tucks behind it
        if (r > 0) {
          const closed = new THREE.Vector3(big ? 0.2 : -0.4, big ? 2.8 : 2.6, big ? 0.9 : 0.5);
          wrist.lerp(closed, r);
        }
        const elbow = new THREE.Vector3().addVectors(sh, wrist).multiplyScalar(0.5);
        elbow.x += 1.1 * c.s * (1 - 0.6 * r);
        elbow.y += 0.4;
        place(c.arm, sh, elbow);
        place(c.fore, elbow, wrist);
        c.elbow.position.copy(elbow);
        c.hand.position.copy(wrist).add(new THREE.Vector3(0, 0, 0.9 * c.k));
        c.hand.rotation.set(-0.25 - raise * 0.6 + 0.9 * r * (big ? 1 : 0), 0.15 * c.s, big ? -0.25 * r : 0);
        c.dact.rotation.x = -0.15 - 0.5 * pinch * (0.5 + 0.5 * Math.sin(t * 14 + c.s));
      }
      // legs
      const walk = p.walk ?? 0;
      const stride = 2.6;
      const legsUp = p.legsUp ?? 0;
      const dig = p.dig ?? 0;
      bodyG.updateMatrix();
      legs.forEach((L, i) => {
        hip.set(...L.hip).applyMatrix4(bodyG.matrix);
        const ph = (((walk / stride + L.phase) % 1) + 1) % 1;
        let dz, lift;
        if (ph < 0.6) { dz = stride * (0.5 - ph / 0.6); lift = 0; }
        else { const q = (ph - 0.6) / 0.4; dz = stride * (-0.5 + q); lift = Math.sin(Math.PI * q) * 1.3; }
        footTarget.set(L.foot[0], lift, L.foot[2] + dz);
        if (i < 2 && dig > 0) {
          // front legs scoop sand: forward, down, back
          const q = (t * 3.2 + (L.s > 0 ? 0 : 0.5)) % 1;
          footTarget.set(L.foot[0] * 0.75, -0.4 - 0.8 * Math.sin(Math.PI * q), L.foot[2] + 1.5 - 3.2 * q).lerp(footTarget, 1 - dig);
        }
        if (legsUp > 0) {
          const w = Math.sin(t * 22 + i * 1.9);
          const air = new THREE.Vector3(L.foot[0] * 0.85, -2.2 + 0.7 * w, L.foot[2] * 0.8 + 0.6 * Math.cos(t * 19 + i));
          footTarget.lerp(air, legsUp);
        }
        if (r > 0) {
          const tuck = new THREE.Vector3(L.s * 1.6, 2.3, 0.7 + (i < 2 ? 0.4 : 0));
          footTarget.lerp(tuck, Math.min(1, r * 1.15));
        }
        solve(L, hip, footTarget, L.s, legsUp > 0.5 ? -1 : 1);
        const vis = r < 0.92;
        L.fem.visible = L.tib.visible = L.knee.visible = L.tip.visible = vis;
      });
    },
  };
  crab.setPose({});
  return crab;
}
