// The film: one canvas and window.renderOut(t), which draws second t as a pure function of t.
import * as THREE from "three";
import { createCore, W, H } from "./core.js";
import { buildWorld, COL } from "./world.js";
import { buildTower } from "./tower.js";
import { buildWeather } from "./weather.js";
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
const camera = new THREE.PerspectiveCamera(40, W / H, 1, 3000);

const world = buildWorld(scene);
const tower = buildTower(scene);
const weather = buildWeather(scene);
const puffs = buildPuffs(scene, 150);
const tl = buildTimeline({ scene, camera, world, tower, weather, puffs, core, opts });

window.FILM = { duration: window.VO.total, fps: 30, tl, scene, camera, world, tower };
window.renderOut = (t) => {
  tl.apply(t);
  core.render(scene, camera, tl.post);
};

await document.fonts.load('800 74px "Poppins"');
window.READY = true;
