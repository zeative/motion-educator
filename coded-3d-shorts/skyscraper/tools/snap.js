// Save stills for a list of times and print any page error.
//   node tools/snap.js 1.5,4.2,30            stills at those seconds
//   node tools/snap.js --mid                 the middle of every shot
//   node tools/snap.js --from 88 --to 92 --every 0.15   a fast action, frame by frame
//   options: --out DIR (default out/stills), --query "captions=0&ss=1", --prefix NAME
import fs from "node:fs";
import path from "node:path";
import { openFilm, frame } from "./page.js";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out = opt("--out", "out/stills");
const prefix = opt("--prefix", "");
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (f.endsWith(".png") && (!prefix || f.startsWith(prefix))) fs.unlinkSync(path.join(out, f));

const film = await openFilm({ query: opt("--query", "") });
let times = [];
if (args.includes("--mid")) {
  times = await film.page.evaluate(() => window.FILM.tl.SHOTS.filter((s) => s.t1 <= window.FILM.duration + 0.01 && s.t1 > s.t0).map((s) => +((s.t0 + s.t1) / 2).toFixed(2)));
  const extra = await film.page.evaluate(() => [0, window.FILM.duration - 1 / 30]);
  times = [extra[0], ...times, +extra[1].toFixed(3)];
} else if (args.includes("--every")) {
  const a = +opt("--from", 0), b = +opt("--to", 1), s = +opt("--every", 0.15);
  for (let t = a; t <= b + 1e-6; t += s) times.push(+t.toFixed(3));
} else {
  times = (args.find((a) => /^[\d.,]+$/.test(a)) ?? "0").split(",").map(Number);
}
const t0 = Date.now();
for (const t of times) {
  const png = await frame(film.page, t);
  fs.writeFileSync(path.join(out, `${prefix}${t.toFixed(3).padStart(8, "0")}.png`), png);
}
console.log(`${times.length} stills in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${out}${film.errors.length ? `, ${film.errors.length} page errors` : ""}`);
await film.close();
if (film.errors.length) process.exit(1);
