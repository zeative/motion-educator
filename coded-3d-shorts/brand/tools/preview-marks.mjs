// Preview the three marks at 800 px and as small circles (96 / 48 px), side by side.
import path from "node:path";
import { MARK, svgDoc, render, done } from "./lib.mjs";

const out = process.argv[2] || "/tmp/marks.png";
const chans = ["engineering", "wildlife", "history"];
const big = chans.map((c, i) => `<div style="position:absolute;left:${20 + i * 420}px;top:20px;width:400px;height:400px">${svgDoc(MARK[c](), 800, 800).replace('width="800" height="800"', 'width="400" height="400"')}</div>`).join("");
const small = chans.map((c, i) => [96, 48].map((s, j) => `<div style="position:absolute;left:${120 + i * 420 + j * 130}px;top:${450 + (96 - s) / 2}px;width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${svgDoc(MARK[c](), 800, 800).replace('width="800" height="800"', `width="${s}" height="${s}"`)}</div>`).join("")).join("");
await render({ body: `<div style="position:absolute;inset:0;background:#2a2a2e"></div>${big}${small}`, width: 1280, height: 580, out });
await done();
console.log(out);
