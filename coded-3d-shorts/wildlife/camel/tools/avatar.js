// The channel avatar: the camel in a warm sky, its hump scanned open to show the fat inside.
//   node tools/avatar.js [--out ../avatar.png]  ->  an 800×800 PNG (the middle square of a frame, scaled)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { openFilm } from "./page.js";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = path.resolve(opt("--out", "../avatar.png"));
const film = await openFilm({ query: "captions=0&tags=0" });
const b64 = await film.page.evaluate(() => {
  const { tl, camera, camel, world, core, shared } = window.FILM;
  tl.apply(0.0);
  const X = 0, heading = -Math.PI / 2;
  camel.setPose({
    t: 3.0, x: X, y: 0, z: 0, heading, dist: 0, walk: 0,
    head: { pos: [0, 2.24, 1.36], pitch: -0.02, yaw: 0.22, roll: 0.02 },
    blink: 0, droop: 0.22, nostril: 0, earsBack: 0, wipe: 0, chew: 0, jawOpen: 0,
    fat: 1, sag: 0, heat: 0, heatPulse: 1, sweat: 0, flow: 0, swell: 0, squeeze: 0, gulp: -1, thorn: -1,
    show: { fuel: 1 },
  });
  // the hump and the back half are scanned: the camel faces −x, so the plane keeps x > −0.5 (behind the neck)
  shared.uXray.value = 1;
  shared.uScan.value.set(-1, 0, 0, 0.5);
  shared.uScanBand.value = 0;
  const look = new camera.position.constructor(X - 0.55, 1.5, 0);
  const yaw = -24 * Math.PI / 180, pitch = -2 * Math.PI / 180, dist = 8.9;
  camera.position.set(look.x + Math.cos(pitch) * Math.sin(yaw) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(pitch) * Math.cos(yaw) * dist);
  camera.lookAt(look);
  camera.near = 0.2; camera.far = 2000;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const dir = new camera.position.constructor(0.42, 0.2, -1).normalize();
  world.sun.position.copy(camera.position).addScaledVector(dir, 1200);
  world.sun.lookAt(camera.position);
  world.sun.visible = true;
  for (const p of world.prints) p.visible = false;
  core.ctx.setTransform(1, 0, 0, 1, 0, 0);
  core.ctx.clearRect(0, 0, 1080, 1920);
  core.render(window.FILM.scene, camera, { tintMul: [1, 1, 1], tintAdd: [0, 0, 0], tintAmt: 0, shimmer: 0, fogAmt: 0, washY: -1 });
  return document.getElementById("out").toDataURL("image/png").split(",")[1];
});
await film.close();
const tmp = out.replace(/\.png$/, ".full.png");
fs.writeFileSync(tmp, Buffer.from(b64, "base64"));
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", tmp, "-vf", "crop=1080:1080:0:420,scale=800:800:flags=lanczos", out]);
fs.unlinkSync(tmp);
console.log(`avatar -> ${out}`);
