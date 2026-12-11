// The film: one canvas and window.renderOut(t), which draws second t as a pure function of t.
import * as THREE from "three";
import { createCore, W, H } from "./core.js";
import { buildRoom } from "./room.js";
import { buildCrab, buildShell } from "./crab.js";
import { buildPuffs } from "./fx.js";
import { buildTimeline } from "./timeline.js";

const params = new URLSearchParams(location.search);
const opts = {
  captions: params.get("captions") !== "0",
  tags: params.get("tags") !== "0",
  ss: Number(params.get("ss") || 2),
};

const canvas = document.getElementById("out");
const core = createCore(canvas, { ss: opts.ss });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 5, 2500);

const room = buildRoom(scene);
const crab = buildCrab();
scene.add(crab.root);
const skin = buildCrab({ skin: true });
scene.add(skin.root);
const shellA = buildShell({ scale: 0.86, base: 0xf4e4c6, band: 0xb4683c });
scene.add(shellA);
const puffs = buildPuffs(scene);
const tl = buildTimeline({ scene, camera, room, crab, skin, shellA, puffs, core, opts });

window.FILM = { duration: window.VO.total, fps: 30, tl, scene, camera, room, crab };
window.renderOut = (t) => {
  tl.apply(t);
  core.render(scene, camera, tl.post);
};

await document.fonts.load('800 74px "Poppins"');
window.READY = true;
