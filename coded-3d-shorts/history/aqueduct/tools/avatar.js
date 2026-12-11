// The channel avatar: the Pont du Gard's three tiers of arches over the river, on parchment, from the film's
// "today" set. No captions, tags or date tablet.
//   node tools/avatar.js [--out ../avatar.png] [--cam '[[x,y,z],yaw,pitch,dist]']
//   -> an 800×800 PNG (the middle square of a frame, scaled), safe inside a circle
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { openFilm } from "./page.js";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = path.resolve(opt("--out", "../avatar.png"));
const [look, yaw, pitch, dist] = JSON.parse(opt("--cam", "[[6,24,0],-16,5,250]"));
const film = await openFilm({ query: "captions=0&tags=0" });
const b64 = await film.page.evaluate((cam) => {
  const { tl, scene, camera, core } = window.FILM;
  window.TRY_CAM = cam;
  tl.apply(101);                           // the bridge today: finished, no scaffold, water on top
  core.ctx.setTransform(1, 0, 0, 1, 0, 0);
  core.ctx.clearRect(0, 0, 1080, 1920);    // no overlay at all
  core.render(scene, camera, { ...tl.post, vignette: 0 });
  window.TRY_CAM = undefined;
  return document.getElementById("out").toDataURL("image/png").split(",")[1];
}, { look, yaw, pitch, dist });
await film.close();
const tmp = out.replace(/\.png$/, ".full.png");
fs.writeFileSync(tmp, Buffer.from(b64, "base64"));
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", tmp, "-vf", "crop=1080:1080:0:420,scale=800:800:flags=lanczos", out]);
fs.unlinkSync(tmp);
console.log(`avatar -> ${out}`);
