// Render the film: headless browsers draw every frame with window.renderOut(t), ffmpeg encodes 2-second chunks,
// then the chunks are joined and the sound (audio/mix.wav from make-audio.js) is laid under them.
//   node render.js                         -> out/hermit-crab.mp4
//   options: --workers 4  --out FILE  --query "captions=0&tags=0"  --from SEC --to SEC (a part, no sound)  --fresh
// Finished chunks are kept in out/chunks-<query>, so a stopped render picks up where it left off (--fresh starts over).
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { openFilm, frame } from "./tools/page.js";

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const query = opt("--query", "");
const workers = +opt("--workers", 4);
const FPS = 30, CHUNK = 2 * FPS;
const outFile = path.resolve(ROOT, opt("--out", "out/hermit-crab.mp4"));
const chunkDir = path.join(ROOT, "out", "chunks" + (query ? "-" + query.replace(/[^a-z0-9]+/gi, "_") : ""));
if (args.includes("--fresh")) fs.rmSync(chunkDir, { recursive: true, force: true });
fs.mkdirSync(chunkDir, { recursive: true });

function run(cmd, a) {
  const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${cmd} ${a.join(" ")}\n${r.stderr}`);
  return r.stderr;
}

// which frames
const probe = await openFilm({ query, quiet: true });
const duration = await probe.page.evaluate(() => window.FILM.duration);
await probe.close();
const total = Math.round(duration * FPS);
const f0 = Math.max(0, Math.round(+opt("--from", 0) * FPS));
const f1 = Math.min(total, args.includes("--to") ? Math.round(+opt("--to") * FPS) : total);
const partial = f0 > 0 || f1 < total;
const chunks = [];
for (let a = Math.floor(f0 / CHUNK) * CHUNK; a < f1; a += CHUNK) chunks.push({ a, b: Math.min(a + CHUNK, total), file: path.join(chunkDir, `c${String(a).padStart(5, "0")}.mp4`) });
const todo = chunks.filter((c) => !fs.existsSync(c.file));
console.log(`${duration.toFixed(2)} s = ${total} frames; ${chunks.length} chunks, ${todo.length} to draw on ${workers} workers`);

// draw and encode the chunks still missing
const t0 = Date.now();
let done = 0, errors = 0;
async function worker(id) {
  if (!todo.length) return;
  const film = await openFilm({ query, quiet: true });
  while (todo.length) {
    const c = todo.shift();
    const tmp = c.file + ".part.mp4";
    const ff = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
      "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-threads", "2", "-r", String(FPS), tmp], { stdio: ["pipe", "inherit", "inherit"] });
    const closed = new Promise((ok, no) => ff.on("close", (code) => (code === 0 ? ok() : no(new Error(`ffmpeg exited ${code} on ${c.file}`)))));
    for (let i = c.a; i < c.b; i++) {
      const png = await frame(film.page, i / FPS, "png");
      if (!ff.stdin.write(png)) await new Promise((ok) => ff.stdin.once("drain", ok));
    }
    ff.stdin.end();
    await closed;
    fs.renameSync(tmp, c.file);
    done += c.b - c.a;
    const el = (Date.now() - t0) / 1000, left = todo.reduce((s, x) => s + x.b - x.a, 0);
    console.log(`[w${id}] frames ${c.a}-${c.b - 1} done; ${done} drawn in ${el.toFixed(0)} s, ~${((left / done) * el / 60).toFixed(1)} min left`);
  }
  errors += film.errors.length;
  await film.close();
}
await Promise.all(Array.from({ length: Math.min(workers, todo.length) }, (_, i) => worker(i)));
if (errors) { console.error(`${errors} page errors: not joining`); process.exit(1); }

// join; a part is trimmed to its exact range and has no sound
const list = path.join(chunkDir, "list.txt");
fs.writeFileSync(list, chunks.map((c) => `file '${c.file}'`).join("\n") + "\n");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
if (partial) {
  const ss = (f0 - chunks[0].a) / FPS, len = (f1 - f0) / FPS;
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-ss", ss.toFixed(3), "-t", len.toFixed(3),
    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", outFile]);
} else {
  const mix = path.join(ROOT, "audio", "mix.wav");
  if (!fs.existsSync(mix)) throw new Error("audio/mix.wav is missing: run node make-audio.js first");
  // two-pass loudness: measure, then bring the mix to -14 LUFS with true peaks under -1.5 dBFS
  const m = run("ffmpeg", ["-hide_banner", "-nostats", "-i", mix, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]);
  const j = JSON.parse(m.slice(m.lastIndexOf("{"), m.lastIndexOf("}") + 1));
  const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-i", mix,
    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", `${ln},aresample=48000`, "-c:a", "aac", "-b:a", "192k",
    "-t", (total / FPS).toFixed(3), "-movflags", "+faststart", outFile]);
}
const mb = (fs.statSync(outFile).size / 1e6).toFixed(1);
console.log(`-> ${path.relative(ROOT, outFile)} (${mb} MB) in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
