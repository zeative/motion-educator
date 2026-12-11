// The film: one canvas and window.renderOut(t), which draws second t as a pure function of t.
import * as THREE from "three";
import { createCore, W, H } from "./core.js";
import { COL } from "./world.js";
import { buildSpring, buildMap, buildProfile, buildBridge, buildCity } from "./sets.js";
import { buildPuffs } from "./fx.js";
import { buildTimeline } from "./timeline.js";

const params = new URLSearchParams(location.search);
const opts = {
  captions: params.get("captions") !== "0",
  tags: params.get("tags") !== "0",
  stamp: params.get("stamp") !== "0", // stamp=0 hides the date tablet (clean cover frames)
  ss: Number(params.get("ss") || 2),
};

const canvas = document.getElementById("out");
const core = createCore(canvas, { ss: opts.ss, clear: COL.sky, ink: 0x4b3526, thick: 1.5 });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 1, 3000);

// five sets, all at the origin; each shot shows one
const sets = { spring: buildSpring(), map: buildMap(), profile: buildProfile(), bridge: buildBridge(), city: buildCity() };
for (const s of Object.values(sets)) scene.add(s.group);
const puffs = buildPuffs(scene, 160);
const tl = buildTimeline({ scene, camera, sets, puffs, core, opts });

window.FILM = { duration: window.VO.total, fps: 30, tl, scene, camera, sets, core };
window.renderOut = (t) => {
  tl.apply(t);
  core.render(scene, camera, tl.post);
};

await Promise.all([document.fonts.load('900 74px "Playfair Display"'), document.fonts.load('800 58px "Cinzel"'),
  document.fonts.load('italic 700 34px "Playfair Display"')]);
window.READY = true;
