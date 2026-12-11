// The film: one canvas and window.renderOut(t), which draws second t as a pure function of t.
import * as THREE from "three";
import { createCore, W, H, shared, idCounts } from "./core.js";
import { buildWorld, COL } from "./world.js";
import { buildCamel } from "./camel.js";
import { buildPuffs } from "./fx.js";
import { buildTimeline } from "./timeline.js";

const params = new URLSearchParams(location.search);
const opts = {
  captions: params.get("captions") !== "0",
  tags: params.get("tags") !== "0",
  ss: Number(params.get("ss") || 2),
};

const canvas = document.getElementById("out");
const core = createCore(canvas, { ss: opts.ss, clear: COL.sky });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 3000);

const world = buildWorld(scene);
const camel = buildCamel(scene);
const puffs = buildPuffs(scene, 170);
const tl = buildTimeline({ scene, camera, world, camel, puffs, core, opts });

window.FILM = { duration: window.VO.total, fps: 30, tl, scene, camera, world, camel, core, shared, ids: idCounts() };
window.renderOut = (t) => {
  shared.uTime.value = tl.sceneTime(t);
  tl.apply(t);
  core.render(scene, camera, tl.post);
};

await document.fonts.load('800 74px "Poppins"');
window.READY = true;
