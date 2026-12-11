// Try camera framings at one time without touching the shot list:
//   node tools/frame.mjs 64.5 '[[198,47,-72],22,50,185]' '[[200,47,-75],0,58,220]' ...
// Writes out/try/NN.png (captions off, ss=1).
import fs from "node:fs";
import { openFilm, frame } from "./page.js";
const [t, ...cams] = process.argv.slice(2);
fs.mkdirSync("out/try", { recursive: true });
for (const f of fs.readdirSync("out/try")) fs.unlinkSync("out/try/" + f);
const film = await openFilm({ query: "ss=1&captions=0", quiet: true });
for (let i = 0; i < cams.length; i++) {
  const [look, yaw, pitch, dist] = JSON.parse(cams[i]);
  await film.page.evaluate((c) => { window.TRY_CAM = c; }, { look, yaw, pitch, dist });
  fs.writeFileSync(`out/try/${String(i).padStart(2, "0")}.png`, await frame(film.page, +t));
}
await film.close();
console.log(`${cams.length} framings -> out/try`);
